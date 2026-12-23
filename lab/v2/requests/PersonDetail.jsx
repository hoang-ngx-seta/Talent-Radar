import { ScoreTable } from '../ScoreTable.jsx';
import React from 'react';
import { Popup } from './FilePreview.jsx';

// One person, read top to bottom: who they are, how well they fit and why,
// what they know, and where they have been. Shared by the hiring manager's
// suggestions and the talent team's people table so both read the same.
export function PersonDetail({ t, l, p, internal, origin, free, fit, verdict, need, pay, close }) {
  const none = '—';
  const day = (x) => (x && x !== '9999-12-31' ? l.fullDate(String(x).slice(0, 10)) : none);
  const has = (list, s) => (list || []).some((x) => x.toLowerCase() === s.toLowerCase());
  const years = (n) => (n == null || n === '' ? null : n + t(' năm', ' years'));
  const identity = [p.title, p.seniority || p.grade, origin].filter(Boolean).join(' · ');
  const facts = [
    [t('Sẵn sàng từ', 'Available from'), free ? day(free) : t('Chưa xác minh', 'Unverified')],
    internal && [t('Đang phân bổ', 'Allocated'), p.load != null ? p.load + '%' : null],
    [t('Kinh nghiệm', 'Experience'), years(p.years)],
    internal
      ? [t('Dự án hiện tại', 'Current project'), p.project]
      : [t('Liên hệ gần nhất', 'Last contact'), p.lastContact && day(p.lastContact)],
    !internal && pay && [t('Lương mong muốn', 'Expected pay'), p.expected],
  ].filter((x) => x && x[1]);
  const checks = [
    ['gap', t('Chưa phù hợp', 'Gaps'), verdict.gaps],
    ['verify', t('Cần xác minh', 'Verify'), verdict.unknown],
  ].filter(([, , items]) => items.length);
  const requiredLevel = skill => {
    const key = (need?.skills || []).find(x => x.toLowerCase() === skill.toLowerCase());
    if (key) return need.minimum?.[key] || 1;
    const bonus = need?.bonus?.find(x => x.toLowerCase() === skill.toLowerCase());
    return bonus ? need.bonusCriteria?.[bonus]?.level || 1 : none;
  };
  const meetings = [...(p.previousMeetings || []), p].filter((x) => x.meeting);
  return (
    <Popup drawer title={p.name} close={close}>
      <div className="personDetail">
        <div className="personFacts">
          <p className="personIdentity">{identity}</p>
          <dl>
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <section className="personFit">
          <h3>{t('Điểm phù hợp', 'Match score')} <b>{fit.score}%</b></h3>
          {checks.length > 0 && (
            <div className="personChecks">
              {checks.map(([kind, label, items]) => (
                <p key={kind} data-kind={kind}><strong>{label}</strong> · {items.join(' · ')}</p>
              ))}
            </div>
          )}
          {fit.breakdown?.length > 0 && (
            <details>
              <summary>{t('Cách tính điểm', 'Score breakdown')}</summary>
              <ScoreTable fit={fit} t={t} />
            </details>
          )}
        </section>

        <section>
          <table aria-label={t('Kỹ năng', 'Skills')}>
            <thead>
              <tr>
                <th scope="col">{t('Kỹ năng', 'Skill')}</th>
                <th scope="col">{t('Mức hiện tại', 'Current level')}</th>
                <th scope="col">{t('Mức yêu cầu', 'Required level')}</th>
                <th scope="col">{t('Số năm', 'Years')}</th>
              </tr>
            </thead>
            <tbody>
              {p.skills.map((s) => (
                <tr key={s}>
                  <th scope="row">
                    {s}
                    {has(need?.skills, s) ? <small>{t('Bắt buộc', 'Required')}</small>
                      : has(need?.bonus, s) && <small>{t('Ưu tiên', 'Preferred')}</small>}
                  </th>
                  <td>{p.levels?.[s] ?? none}</td>
                  <td>{requiredLevel(s)}</td>
                  <td>{p.experience?.[s] ?? none}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {internal ? (
          <section>
            <h3>{t('Lịch sử phân bổ', 'Assignments')}</h3>
            {p.assignments?.length ? (
              <table aria-label={t('Lịch sử phân bổ', 'Assignments')}>
                <thead>
                  <tr>
                    <th scope="col">{t('Dự án', 'Project')}</th>
                    <th scope="col">%</th>
                    <th scope="col">{t('Từ', 'From')}</th>
                    <th scope="col">{t('Đến', 'To')}</th>
                  </tr>
                </thead>
                <tbody>
                  {p.assignments.map((a, i) => (
                    <tr key={i}>
                      <th scope="row">{a.project}</th>
                      <td>{a.pct}%</td>
                      <td>{day(a.start)}</td>
                      <td>{day(a.end)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>{t('Chưa có lịch phân bổ.', 'No recorded assignments.')}</p>
            )}
          </section>
        ) : (
          <section>
            <h3>{t('Lịch sử phỏng vấn', 'Interview history')}</h3>
            {meetings.length ? (
              <table aria-label={t('Lịch sử phỏng vấn', 'Interview history')}>
                <thead>
                  <tr>
                    <th scope="col">{t('Vòng', 'Round')}</th>
                    <th scope="col">{t('Ngày', 'Date')}</th>
                    <th scope="col">{t('Kết quả', 'Result')}</th>
                  </tr>
                </thead>
                <tbody>
                  {meetings.map((m, i) => (
                    <tr key={i}>
                      <th scope="row">{i + 1}</th>
                      <td>{l.day(m.meeting)}</td>
                      <td>{m.result ? l.tr(m.result) : none}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>{t('Chưa có buổi phỏng vấn nào.', 'No interviews yet.')}</p>
            )}
          </section>
        )}
      </div>
    </Popup>
  );
}
