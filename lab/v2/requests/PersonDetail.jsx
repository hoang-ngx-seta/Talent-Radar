import React from 'react';
import { Popup } from './FilePreview.jsx';

// One person, read top to bottom: who they are, how well they fit and why,
// what they know, and where they have been. Shared by the hiring manager's
// suggestions and the talent team's people table so both read the same.
export function PersonDetail({ t, l, p, internal, origin, free, score, verdict, need, pay, close }) {
  const none = '—';
  const day = (x) => (x && x !== '9999-12-31' ? l.fullDate(String(x).slice(0, 10)) : none);
  const has = (list, s) => (list || []).some((x) => x.toLowerCase() === s.toLowerCase());
  const years = (n) => (n == null || n === '' ? null : n + t(' năm', ' years'));
  const facts = [
    [t('Nguồn', 'Source'), origin],
    [t('Cấp bậc', 'Seniority'), p.seniority || p.grade],
    [t('Chức danh', 'Title'), p.title],
    [t('Kinh nghiệm', 'Experience'), years(p.years)],
    [t('Sẵn sàng từ', 'Available from'), free ? day(free) : t('Chưa xác minh', 'Unverified')],
    internal
      ? [t('Dự án hiện tại', 'Current project'), p.project]
      : [t('Liên hệ gần nhất', 'Last contact'), p.lastContact && day(p.lastContact)],
    internal && [t('Đang phân bổ', 'Allocated'), p.load != null ? p.load + '%' : null],
    !internal && pay && [t('Lương mong muốn', 'Expected pay'), p.expected],
  ].filter((x) => x && x[1]);
  const checks = [
    ['met', t('Phù hợp', 'Meets'), verdict.met],
    ['gap', t('Chưa phù hợp', 'Gaps'), verdict.gaps],
    ['verify', t('Cần xác minh', 'Verify'), verdict.unknown],
  ];
  const meetings = [...(p.previousMeetings || []), p].filter((x) => x.meeting);
  return (
    <Popup drawer title={p.name} close={close}>
      <div className="personDetail">
        <dl className="personFacts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <section>
          <h3>
            {t('Điểm phù hợp', 'Match score')} <b>{score}%</b>
          </h3>
          <table className="personChecks" aria-label={t('Đối chiếu yêu cầu', 'Requirement check')}>
            <thead>
              <tr>
                {checks.map(([kind, label]) => (
                  <th scope="col" key={kind} data-kind={kind}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {checks.map(([kind, , items]) => (
                  <td key={kind}>
                    {items.length ? (
                      <ul>
                        {items.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    ) : (
                      none
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </section>

        <section>
          <h3>{t('Kỹ năng', 'Skills')}</h3>
          <table aria-label={t('Kỹ năng', 'Skills')}>
            <thead>
              <tr>
                <th scope="col">{t('Kỹ năng', 'Skill')}</th>
                <th scope="col">{t('Mức', 'Level')}</th>
                <th scope="col">{t('Số năm', 'Years')}</th>
                <th scope="col">{t('Yêu cầu', 'Requirement')}</th>
              </tr>
            </thead>
            <tbody>
              {p.skills.map((s) => (
                <tr key={s}>
                  <th scope="row">{s}</th>
                  <td>{p.levels?.[s] || none}</td>
                  <td>{p.experience?.[s] ?? none}</td>
                  <td>
                    {has(need?.skills, s)
                      ? t('Bắt buộc', 'Required')
                      : has(need?.bonus, s)
                        ? t('Cộng điểm', 'Preferred')
                        : none}
                  </td>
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
