import React, { useState } from 'react';
import { fitProfile, grades } from './matching.js';
import { MatchReasons } from './Tables.jsx';
import { matches } from '../workflow.js';
import { criteria } from './IntakePanel.jsx';
import { Popup } from './FilePreview.jsx';
import { date } from '../model.js';

export function profiles(d, v) {
  const j = criteria({ ...v, matchingVersion: 2 });
  if (!j.skills.length) return [];
  const qualified = new Set(matches(d.db, j).map((p) => p.id));
  const pool = new Set(d.talentMatches(j).map((c) => c.id));
  function build(p, internal) {
    const free = internal
      ? qualified.has(p.id) && (!p.free || p.free > v.due)
        ? v.due
        : p.free
      : p.available;
    const fit = fitProfile(internal ? { ...p, free } : p, j);
    const ready = internal ? qualified.has(p.id) : pool.has(p.id);
    return {
      p,
      internal,
      fit,
      free,
      ready,
      key: (internal ? 'i' : 't') + p.id,
      field: internal ? 'hmInternal' : 'hmTalent',
    };
  }
  return [
    ...d.people
      .filter((p) => qualified.has(p.id) || (p.free && !p.over && p.free <= v.due))
      .map((p) => build(p, true)),
    ...d.poolProfiles.map((p) => build(p, false)),
  ]
    .filter(({ p }) =>
      j.skills.some((s) => p.skills.some((k) => k.toLowerCase() === s.toLowerCase())),
    )
    .sort(
      (a, b) =>
        b.fit.score - a.fit.score ||
        Number(b.ready) - Number(a.ready) ||
        a.p.name.localeCompare(b.p.name),
    );
}
export function Shortlist({ d, v, patch, t, l, rows, used }) {
  const [tab, filter] = useState('all'),
    [person, inspect] = useState('');
  const chosen = (r) => v[r.field].includes(r.p.id);
  const tabs = [
    ['all', t('Tất cả', 'All'), rows],
    ['staff', t('Nội bộ', 'Internal'), rows.filter((r) => r.internal)],
    ['pool', 'Talent Pool', rows.filter((r) => !r.internal)],
    ['picked', t('Đã chọn', 'Selected'), rows.filter(chosen)],
  ];
  const current = rows.find((r) => r.key === person);
  const missing = t('Chưa xác minh', 'Unverified');
  const source = (r) => (r.internal ? t('Nội bộ', 'Internal') : 'Talent Pool');
  const level = (p) => p.grade || p.seniority || '—';
  const requirements = criteria(v);
  function reasons({ fit, ready, free, p, internal, key }) {
    const met = [],
      gaps = [],
      unknown = [];
    const skills = new Map(p.skills.map((s) => [s.toLowerCase(), s]));
    if (fit.matched.length) met.push(t('Kỹ năng ', 'Skills ') + fit.matched.join(', '));
    if (fit.bonus.length) met.push(t('Ưu tiên ', 'Preferred ') + fit.bonus.join(', '));
    requirements.skills.forEach((skill, i) => {
      const name = skills.get(skill.toLowerCase());
      if (!name) {
        gaps.push(t('Thiếu ', 'Missing ') + skill);
        return;
      }
      const rank = p.levels?.[name],
        min = requirements.minimum[skill];
      if (rank == null) unknown.push(t('Cấp độ ', 'Level for ') + skill);
      else if (rank < min) gaps.push(skill + ' ' + rank + '/' + min);
      const years = requirements['years' + i],
        actual = p.experience?.[name];
      if (!years) return;
      if (actual == null) unknown.push(t('Kinh nghiệm ', 'Experience in ') + skill);
      else
        (actual >= years ? met : gaps).push(
          skill + ' ' + actual + '/' + years + t(' năm', ' years'),
        );
    });
    if (v.grade) {
      const grade = p.seniority || p.grade;
      if (fit.gradeOk) met.push(grade);
      else if (grades.includes(grade) && grades.includes(v.grade))
        gaps.push(grade + ' / ' + v.grade);
      else unknown.push(t('Cấp bậc', 'Seniority'));
    }
    if (!free || !v.due) unknown.push(t('Ngày bắt đầu', 'Start date'));
    else if (free > v.due) gaps.push(t('Sau ngày cần người', 'Available after start date'));
    else met.push(t('Đúng hạn', 'On time'));
    if (!ready && !fit.missing.length && internal)
      gaps.push(t('Chưa thể phân bổ trực tiếp', 'Not eligible for direct assignment'));
    if (used.has(key)) gaps.push(t('Đã chọn cho vị trí khác', 'Selected for another position'));
    return <MatchReasons {...{ t, met, gaps, unknown }} />;
  }
  return (
    <>
      <div className="jdFilter">
        {tabs.map(([id, name, list]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => filter(id)}>
            {name} <b>{list.length}</b>
          </button>
        ))}
        <details>
          <summary>{t('Cách tính điểm', 'Scoring')}</summary>
          <p>
            {t(
              'Kỹ năng 40%, kinh nghiệm 20%, cấp bậc 15%, ngày bắt đầu 15%, kỹ năng ưu tiên 10%. Bỏ tiêu chí không yêu cầu và quy đổi phần còn lại về 100. Dữ liệu chưa xác minh không được cộng điểm.',
              'Skills 40%, experience 20%, seniority 15%, availability 15%, preferred skills 10%. Unrequested criteria are excluded and remaining weights normalized. Unknowns earn no points.',
            )}
          </p>
        </details>
      </div>
      <div className="jdScroll">
        <table className="jdPeople" aria-label={t('Nhân sự phù hợp', 'Matching people')}>
          <thead>
            <tr>
              {[
                t('Chọn', 'Select'),
                t('Họ tên', 'Name'),
                l.tr('Skills'),
                t('Cấp bậc', 'Seniority'),
                t('Sẵn sàng từ', 'Available from'),
                t('Điểm', 'Score'),
                t('Đối chiếu yêu cầu', 'Requirement check'),
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tabs
              .find((x) => x[0] === tab)[2]
              .map((r) => {
                const { p, fit, free, key, field, ready } = r;
                const active = chosen(r);
                return (
                  <tr key={key} data-active={active}>
                    <td>
                      <label>
                        <input
                          type="checkbox"
                          aria-label={p.name}
                          checked={active}
                          disabled={
                            !active &&
                            (used.has(key) || v.hmInternal.length + v.hmTalent.length >= +v.qty)
                          }
                          onChange={() =>
                            patch({
                              [field]: active
                                ? v[field].filter((id) => id !== p.id)
                                : [...v[field], p.id],
                            })
                          }
                        />
                        <span className="jdHidden">{p.name}</span>
                      </label>
                    </td>
                    <td>
                      <button type="button" className="jdName" onClick={() => inspect(key)}>
                        {p.name}
                      </button>
                      <small>{source(r)}</small>
                      <small>{p.title}</small>
                    </td>
                    <td>{p.skills.join(', ')}</td>
                    <td>{level(p)}</td>
                    <td>
                      {free ? l.fmt(free) : missing}
                      {r.internal && p.project && (
                        <small>
                          {p.project}
                          {p.free > date() ? ' / ' + t('sắp kết thúc', 'releasing') : ''}
                        </small>
                      )}
                    </td>
                    <td>
                      <b>{fit.score}%</b>
                      {!ready && <small>{t('Đề xuất xem xét', 'For review')}</small>}
                    </td>
                    <td>{reasons(r)}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
      {!tabs.find((x) => x[0] === tab)[2].length && (
        <p>
          {!v.skills
            ? t(
                'Nhập kỹ năng bắt buộc để tìm người phù hợp.',
                'Enter required skills to find matches.',
              )
            : t('Chưa có hồ sơ trong nhóm này.', 'No profiles in this group.')}
        </p>
      )}
      {current && (
        <Popup title={current.p.name} close={() => inspect('')} drawer>
          <h3>
            {source(current)} / {level(current.p)}
          </h3>
          <p>
            {current.p.title}{' '}
            {current.p.years && current.p.years + t(' năm kinh nghiệm', ' years of experience')}
          </p>
          <p>
            {t('Có thể bắt đầu', 'Available from')}{' '}
            {current.free ? l.fullDate(current.free) : missing}
          </p>
          <h3>
            {t('Mức phù hợp', 'Match')} {current.fit.score}%
          </h3>
          {reasons(current)}
          <table>
            <thead>
              <tr>
                <th>{l.tr('Skills')}</th>
                <th>{t('Cấp độ', 'Level')}</th>
                <th>{t('Số năm', 'Years')}</th>
              </tr>
            </thead>
            <tbody>
              {current.p.skills.map((s) => (
                <tr key={s}>
                  <th>{s}</th>
                  <td>{current.p.levels?.[s] || '—'}</td>
                  <td>{current.p.experience?.[s] ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {current.internal ? (
            <>
              <h3>{t('Lịch sử phân bổ', 'Assignments')}</h3>
              {current.p.assignments?.length ? (
                current.p.assignments.map((a, i) => (
                  <p key={i}>
                    {a.project} / {a.pct}% / {a.start} → {a.end === '9999-12-31' ? '—' : a.end}
                  </p>
                ))
              ) : (
                <p>{t('Chưa có lịch phân bổ.', 'No recorded assignments.')}</p>
              )}
            </>
          ) : (
            <p>
              {t(
                'Bản tóm tắt CV ẩn thông tin liên hệ. Chuyên viên tuyển dụng sẽ trao đổi trực tiếp với ứng viên.',
                'The CV summary hides contact details. The recruiter will contact the candidate directly.',
              )}
            </p>
          )}
        </Popup>
      )}
    </>
  );
}
