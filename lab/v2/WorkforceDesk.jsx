import { MatchList, MatchDetails } from './JobSummary.jsx';
import { internalRanking } from './internalMatch.js';
import { talent } from './decision.js';
import { RadarTable } from './RadarTable.jsx';
import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { date, gap } from './model.js';
import { timelyOffers, horizons, coverageTotals, workforce, roundFte, qualified } from './workforcePlan.js';
import { plus, dayCapacity, holdsFor } from './capacity.js';

import { usd } from './money.js';
const useText = () => {
  const l = useLanguage();
  return { ...l, t: (vi, en) => (l.lang === 'vi' ? vi : en) };
};

export function WorkforceDesk({ d, children }) {
  const { t, tr } = useText();
  const tabs = {
    list: tr('Business demand'),
    plan: t('Hoạch định', 'Planning'),
    talents: t('Năng lực', 'Capabilities'),
    options: t('So sánh nguồn', 'Compare sources'),
  };
  const active = Object.hasOwn(tabs, d.route.section) ? d.route.section : 'list';
  return (
    <>
      <div className="radarLine radarNav">
        {Object.entries(tabs).map(([key, name]) => (
          <button
            key={key}
            aria-pressed={key === active}
            onClick={() => d.nav('demand', { section: key, job: d.route.job })}
          >
            {name}
          </button>
        ))}
      </div>
      {active === 'list' ? (
        children
      ) : (
        <section className="panel radarDesk">
          {active === 'plan' ? (
            <Plan d={d} />
          ) : active === 'talents' ? (
            <Capabilities d={d} />
          ) : (
            <Options d={d} />
          )}
        </section>
      )}
    </>
  );
}
function Plan({ d }) {
  const { t, tr, fmt } = useText();
  const [inspected, inspect] = useState(d.route.job);
  const [horizon, set] = useState(90),
    [mode, change] = useState('confirmed'),
    [lead, edit] = useState(72),
    [skill, focus] = useState('');
  const { rows, releases } = workforce(d, horizon, mode, Number(lead));
  const skills = [...new Set(rows.flatMap((j) => j.skills))];
  const selected = skills.includes(skill) ? skill : '';
  const filtered = rows.filter((j) => !selected || j.skills.includes(selected));
  const detail = filtered.find(j => j.id === inspected);
  const { need, filled } = coverageTotals(filtered);
  const percent = need ? Math.round(100 * filled / need) : 0;
  const unit = mode === 'expected' || filtered.some(j => !Number.isInteger(j.need)) ? 'FTE' : t('người','people');
  const periods = horizons.filter(n => n <= horizon).map(n => ({
    start: date(n - 15), end: date(n - 1),
  }));
  if (rows.some(j => j.overdue)) periods.unshift({ start: '', end: date(-1) });
  return (
    <>
      <div className="radarLine">
        <h2>{t('Cung cầu nhân sự', 'Workforce outlook')}</h2>
        <select
          aria-label={t('Khoảng dự báo', 'Horizon')}
          value={horizon}
          onChange={(e) => set(+e.target.value)}
        >
          {horizons.map((v) => (
            <option value={v} key={v}>
              {v} {t('ngày', 'days')}
            </option>
          ))}
        </select>
        <select
          aria-label={t('Kịch bản', 'Scenario')}
          value={mode}
          onChange={(e) => change(e.target.value)}
        >
          <option value="confirmed">{t('Đã duyệt', 'Approved')}</option>
          <option value="expected">{t('Theo xác suất', 'Weighted')}</option>
          <option value="max">{t('Tối đa', 'Maximum')}</option>
        </select>
      </div>
      <div className="radarLine">
        <small>{t('Đến hết ', 'Through ')}{fmt(date(horizon - 1))}
          {filtered.some(j => j.overdue) && t(' · Gồm yêu cầu quá hạn', ' · Includes overdue requests')}
        </small>
        {selected && <button onClick={() => focus('')}>{selected} ×</button>}
      </div>
      <section className="coverageBand">
        <div><strong>{t('Cần bổ sung','Staffing need')} {need} {unit}</strong>
          <b>{need ? t('Nội bộ đáp ứng ', 'Covered internally ') + percent + '%' : '—'}</b>
        </div>
        <div className="coverageTrack" aria-hidden="true"><i style={{width:percent+'%'}} /></div>
        <div><span>{t('Có thể bố trí','Ready')} <b>{filled} {unit}</b></span>
          <span>{t('Còn thiếu','Shortfall')} <b>{roundFte(need-filled)} {unit}</b></span></div>
      </section>
      <details className="forecastSettings">
        <summary>{t('Cách tính và thời gian tuyển','Calculation and hiring lead time')}</summary>
      <small>
        {t(
          'Đã trừ offer nhận việc đúng hạn. Mỗi người chỉ được đề xuất một lần trong kỳ.',
          'Excludes accepted offers starting on time. Each person is suggested once per period.',
        )}
      </small>
      <div className="radarLine">
        <label>
          {t('Số ngày từ lúc mở tuyển đến nhận việc', 'Days from opening to start')}{' '}
          <input
            type="number"
            min={0}
            max={365}
            value={lead}
            onChange={(e) => edit(Math.min(365, Math.max(0, Math.floor(+e.target.value))))}
          />
        </label>
      </div>
      </details>
      <div className="radarScroll">
        <RadarTable>
          <thead>
            <tr>
              {[
                tr('Position'),
                t('Ngày cần', 'Needed'),
                t('Mở tuyển trước', 'Recruit by'),
                t('Cần bổ sung', 'Need') + ' (' + unit + ')',
                tr('Internal'),
                t('Thiếu', 'Gap'), t('Phương án','Actions'),
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((j) => (
              <tr key={j.id}>
                <td>
                  <button className="link" onClick={() => d.open('job', j.id)}>
                    {j.title}, {j.client}
                  </button>
                </td>
                <td>{fmt(j.due)} {j.overdue && <span className="radarRisk">{tr('Overdue')}</span>}</td>
                <td>
                  {j.missing ? (
                    <span className={j.begin < date() ? 'radarRisk' : ''}>
                      {fmt(j.begin)} {j.begin < date() ? t('Trễ', 'Late') : ''}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td>{j.need}{j.accepted > 0 && <small> · {t('Đã trừ ', 'Excludes ')}{j.accepted} offer</small>}</td>
                <td>
                  <button className="link" aria-expanded={detail?.id===j.id}
                    onClick={()=>inspect(detail?.id===j.id ? '' : j.id)}>
                    {j.options.map(p => p.name + ' · ' + p.match.score + '%').join(', ') ||
                      t('Xem đánh giá','View assessment')}
                  </button>
                </td>
                <td>{j.missing}</td>
                <td><div className="radarLine">
                  <button className="link" onClick={()=>d.nav('demand',{section:'talents',job:j.id})}>{t('Tìm người','Find people')}</button>
                  {gap(j)>=1 && <button className="link" onClick={()=>d.nav('demand',{section:'options',job:j.id})}>{t('So sánh','Compare')}</button>}
                </div></td>
              </tr>
            ))}
          </tbody>
        </RadarTable>
      </div>
      {detail && <div className="radarDetail">
        <strong>{detail.title} · {detail.client}</strong>
        <MatchList key={detail.id} ranking={detail.ranking} />
      </div>}
      {!rows.length && <p>{t('Không có nhu cầu trong kỳ', 'No demand in this period')}</p>}
      <h3>{t('Kỹ năng còn thiếu theo thời điểm cần người', 'Skill gaps by start date')}</h3>
      <small>
        {t(
          'Chọn kỹ năng để lọc vị trí. Một vị trí có thể cần nhiều kỹ năng.',
          'Select a skill to filter positions. A position may require several skills.',
        )}
      </small>
      <div className="radarScroll">
        <RadarTable>
          <thead>
            <tr>
              <th>{tr('Skills')}</th>
              {periods.map(({start, end}) => (
                  <th key={end}>
                    {start ? fmt(start) + ' – ' + fmt(end) : tr('Overdue')}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {skills.map((s) => (
              <tr key={s}>
                <td>
                  <button
                    className="link"
                    aria-pressed={selected === s}
                    onClick={() => focus(selected === s ? '' : s)}
                  >
                    {s}
                  </button>
                </td>
                {periods.map(({start, end}) => {
                    const v = roundFte(
                      rows
                        .filter(
                          (j) =>
                            j.skills.includes(s) &&
                            j.due >= start && j.due <= end,
                        )
                        .reduce((sum, j) => sum + j.missing, 0),
                    );
                    return (
                      <td key={end} className={v ? 'radarRisk' : ''}>
                        {v}
                      </td>
                    );
                  })}
              </tr>
            ))}
          </tbody>
        </RadarTable>
      </div>
      <h3>
        {t('Sắp kết thúc phân bổ', 'Upcoming releases')} ({releases.length})
      </h3>
      {releases.map(({ p, project, day, free }, i) => (
        <div key={i} className="radarLine">
          <strong>{fmt(day)}</strong>
          {p.name} — {project} — {free}% {t('rảnh', 'free')}
        </div>
      ))}
    </>
  );
}
function Capabilities({ d }) {
  const { t, tr, fmt } = useText();
  const target = d.jobs.find(j=>j.id===d.route.job);
  const [q, search] = useState(''),
    [level, set] = useState(1),
    [capacityDate, on] = useState(date()),
    [id, select] = useState('');
  const day = target?.due || capacityDate;
  const skills = [...new Set(d.people.flatMap((p) => p.skills))].sort();
  const terms = q
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const match = (p, s) =>
    p.skills.find((k) => k.toLowerCase().includes(s) && p.levels?.[k] >= level);
  const people = (target ? internalRanking(d.db,target) : d.people).filter(
    (p) => !p.inactive && terms.every((s) => p.name.toLowerCase().includes(s) || match(p, s)),
  );
  const rare = skills.filter(
    (s) =>
      d.people.filter((p) => !p.inactive && p.skills.includes(s) && p.levels?.[s] >= level)
        .length === 1,
  );
  const matrix = target?.skills?.length ? target.skills : skills.filter(s=>terms.includes(s.toLowerCase())).concat(skills.filter(s=>!terms.includes(s.toLowerCase()))).slice(0,4);
  const current = people.find((p) => p.id === id);
  return (
    <>
      <div className="radarLine">

        <h2>{t('Tra cứu năng lực', 'Capability search')}</h2>
        <select aria-label={tr('Position')} value={target?.id || ''}
          onChange={e=>{select('');d.go({job:e.target.value || null},true)}}>
          <option value="">{t('Tất cả vị trí','All positions')}</option>
          {d.jobs.filter(j=>gap(j)>0 && j.due).map(j=><option key={j.id} value={j.id}>{j.title}, {j.client}</option>)}
        </select>
        <input
          type="search"
          value={q}
          placeholder={t('Tên hoặc Java, AWS', 'Name or Java, AWS')}
          aria-label={tr('Skills')}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label={t('Mức tối thiểu', 'Minimum level')}
          value={level}
          onChange={(e) => set(+e.target.value)}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {t('Từ mức ', 'Level ≥ ')}
              {n}
            </option>
          ))}
        </select>
        {!target && <input
          type="date"
          aria-label={t('Ngày kiểm tra', 'Capacity date')}
          value={day}
          onChange={(e) => e.target.value && on(e.target.value)}
        />}
      </div>
      {target && <MatchList key={target.id} ranking={people} />}
      {rare.length > 0 && (
        <details>
          <summary>
            {t('Kỹ năng chỉ có một người đạt mức đã chọn', 'Skills with only one qualified person')}{' '}
            ({rare.length})
          </summary>
          <div className="radarLine">
            {rare.map((s) => (
              <button key={s} onClick={() => search(s)}>
                {s}
              </button>
            ))}
          </div>
        </details>
      )}
      {current && (
        <div className="radarDetail">
          <div className="radarLine">
            <strong>
              {current.name} — {current.title}
            </strong>
            <button onClick={() => select('')}>{tr('Close')}</button>
          </div>
          <p>
            {current.verified
              ? [current.verified, current.assessed && fmt(current.assessed), current.evidence]
                  .filter(Boolean)
                  .join(' — ')
              : t('Chưa có thông tin xác minh', 'No verification record')}
          </p>
          {current.match && <MatchDetails person={current} />}
          {current.skills.map((s) => (
            <div key={s}>
              {s} — {current.levels?.[s] || '—'}/5{' '}
              {current.experience?.[s] ? current.experience[s] + t(' năm', ' years') : ''}
            </div>
          ))}
          {(current.assignments || []).map((a, i) => (
            <p key={i}>
              {a.project} — {a.pct}% — {fmt(a.start)} – {fmt(a.end)}
            </p>
          ))}
          {(current.assessments || []).map((a, i) => (
            <p key={i}>
              {fmt(a.at)} — {a.role} — {a.evidence}
            </p>
          ))}
          <h3>
            {t(
              'Có thể thay thế theo kỹ năng và lịch',
              'Potential substitutes by skill and availability',
            )}
          </h3>
          {d.people
            .filter(
              (p) =>
                p.id !== current.id &&
                qualified(
                  p,
                  {
                    skills: current.skills,
                    minimum: current.levels,
                    due: day,
                    endDate: plus(day, 29),
                  },
                  d.jobs, d.db.matchingRules,
                ),
            )
            .map((p) => p.name)
            .join(', ') || '—'}
        </div>
      )}
      <div className="radarScroll">
        <RadarTable>
          <thead>
            <tr>
              <th>{tr('Employee')}</th>
              {matrix.map(s=><th key={s}>{s}</th>)}
              <th>{t('Công suất trống', 'Free capacity')}</th>
              <th>{t('Xác minh', 'Verification')}</th>
            </tr>
          </thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.id} onClick={() => select(p.id)}>
                <td>
                  <button className="link" onClick={() => select(p.id)}>
                    {p.name}
                  </button>
                  <div>{p.grade}{p.match && ' · ' + p.match.score + '%'}</div>
                </td>
                {matrix.map(s=><td key={s}>{p.levels?.[s]?<span className="skillLevel"><meter min="0" max="5" value={p.levels[s]}/>{p.levels[s]}/5</span>:'—'}</td>)}
                <td>{p.match?.free ?? dayCapacity(p, day, holdsFor(d.jobs, p.id)).free}%</td>
                <td>
                  {!p.assessed
                    ? t('Chưa rõ', 'Unknown')
                    : p.assessed < date(-365)
                      ? t('Cần đánh giá lại', 'Reassess')
                      : fmt(p.assessed)}
                </td>
              </tr>
            ))}
          </tbody>
        </RadarTable>
      </div>
      {!people.length && <p>{t('Không tìm thấy nhân sự phù hợp', 'No matching people')}</p>}
    </>
  );
}
function Options({ d }) {
  const { t, tr, fmt } = useText();
  const jobs = d.jobs.filter(
    (j) => gap(j) >= 1 && j.due && ['Approved', 'CPO', 'CEO', 'TA Manager'].includes(j.gate),
  );
  const [id, select] = useState(d.route.job || ''),
    [delay, move] = useState(0),
    [raise, increase] = useState(0),
    [lead, set] = useState(45),
    [vendor, quote] = useState(0);
  const j = id ? jobs.find((j) => j.id === id) : jobs[0];
  if (!j) return <p>{t('Chưa có vị trí cần người', 'No open staffing needs')}</p>;
  const finance = ['rate', 'salary', 'budget', 'margin'].every((k) => d.access.field(k) > 0);
  const start = plus(j.due, delay);
  const job = { ...j, due: start };
  const accepted = timelyOffers(d.candidates,j,start < date() ? date() : start);
  const count = Math.floor(gap(j) - accepted);
  const ranking = internalRanking(d.db,job);
  const available = ranking.filter(p => p.match.band === 'ready');
  const internal = available.slice(0, count);
  const pool = d.allowed('talent') ? talent(d.db, job) : [];
  const overlaps = internal
    .map((p) => ({
      p,
      jobs: d.jobs.filter(
        (other) =>
          other.id !== j.id &&
          ['Approved', 'CPO', 'CEO', 'TA Manager'].includes(other.gate) &&
          gap(other) > 0 &&
          other.due &&
          other.due <= (job.endDate || '9999-12-31') &&
          (other.endDate || '9999-12-31') >= start &&
          qualified(p, other, d.jobs, d.db.matchingRules),
      ),
    }))
    .filter((x) => x.jobs.length);
  const train = ranking.filter(p => p.match.missing.length === 1 &&
    p.match.required.some(x => x.levelFit === 1) && !p.match.verify.length && p.match.free === 100);
  const revenue = j.monthly * count * (1 + raise / 100);
  const unit = j.cost || (j.budget || j.high) * (1 + Number(d.db.rules?.overhead ?? 20) / 100);
  const variants = [
    [tr('Internal'), count, 0, 0],
    [t('Tuyển mới', 'New hires'), 0, count, 0],
    ...(count > 1 && internal.length
      ? [
          [
            t('Kết hợp', 'Mixed'),
            Math.min(count - 1, internal.length),
            count - Math.min(count - 1, internal.length),
            0,
          ],
        ]
      : []),
    ...(finance ? [[t('Thuê ngoài', 'Vendor'), 0, 0, count]] : []),
  ].filter(() => count > 0).map(([name, n, h, v]) => {
    const team = internal.slice(0, n);
    const enough = team.length === n;
    const cost =
      finance &&
      enough &&
      team.every((p) => p.monthlyCost > 0) &&
      (!h || unit > 0) &&
      (!v || vendor > 0)
        ? team.reduce((sum, p) => sum + p.monthlyCost, 0) + (h ? unit * h : 0) + vendor * v
        : null;
    const margin = cost && revenue > 0 ? 100 * (1 - cost / revenue) : null;
    const issue =
      start < date() || (j.endDate && start > j.endDate)
        ? t('Kiểm tra ngày', 'Check date')
        : !enough
          ? t('Thiếu người', 'Insufficient staff')
          : v
            ? t('Cần xác nhận nguồn', 'Confirm vendor')
            : h && date(lead) > start
              ? t('Có thể trễ', 'May be late')
              : null;
    return { name, n, h, v, cost, margin, issue, team };
  });
  const best = variants.filter((x) => !x.issue && x.cost).sort((a, b) => a.cost - b.cost)[0];
  const number = (name, value, change, max) => (
    <label>
      {name}
      <input
        type="number"
        min="0"
        max={max}
        value={value}
        onChange={(e) => change(Math.min(max, Math.max(0, Math.floor(+e.target.value))))}
      />
    </label>
  );
  return (
    <>
      <div className="radarLine">
        <h2>{t('Mô phỏng phương án', 'Staffing simulation')}</h2>
        <select
          value={j.id}
          aria-label={tr('Position')}
          onChange={(e) => {
            select(e.target.value);
            d.go({job:e.target.value},true);
            quote(0);
            move(0);
            increase(0);
          }}
        >
          {jobs.map((x) => (
            <option value={x.id} key={x.id}>
              {x.title}, {x.client}
            </option>
          ))}
        </select>
      </div>
      <p>
        {accepted > 0 && <span>{t('Đã trừ ', 'Excludes ')}{accepted} offer · </span>}
        {count} {t('chỗ toàn thời gian, cần từ', 'full-time openings, needed from')} {fmt(start)}.{' '}
        {t('Mô phỏng không thay đổi phân bổ.', 'Simulation leaves allocations unchanged.')}
      </p>
      <MatchList key={j.id} ranking={ranking} />
      {!count && <p>{t('Không còn chỗ toàn thời gian cần bổ sung','No remaining full-time openings')}</p>}
      {best && (
        <p>
          {t(
            'Chi phí tháng thấp nhất trong các phương án đúng hạn đã có giá',
            'Lowest monthly cost among priced on-time scenarios',
          )}{' '}
          — <strong>{best.name}</strong>
        </p>
      )}
      <div className="radarScroll">
        <RadarTable>
          <thead>
            <tr>
              <th>{t('Nguồn', 'Source')}</th>
              <th>{tr('Internal')}</th>
              <th>{t('Tuyển mới', 'New hires')}</th>
              {finance && (
                <>
                  <th>{t('Chi phí tháng', 'Monthly cost')}</th>
                  <th>{t('Biên lợi nhuận', 'Margin')}</th>
                </>
              )}
              <th>{tr('Status')}</th>
            </tr>
          </thead>
          <tbody>
            {variants.map((x) => (
              <tr key={x.name} className={x===best?"bestOption":undefined}>
                <td>{x.name}</td>
                <td>{x.team.length < x.n ? x.team.length + ' / ' + x.n : x.n}</td>
                <td>{x.h}</td>
                {finance && (
                  <>
                    <td>{x.cost ? usd(x.cost) : '—'}</td>
                    <td>{x.margin == null ? '—' : x.margin.toFixed(1) + '%'}</td>
                  </>
                )}
                <td>{x.issue || t('Dự kiến đúng hạn', 'On schedule')}</td>
              </tr>
            ))}
          </tbody>
        </RadarTable>
      </div>
      {finance && (
        <small>
          {t(
            'Ước tính trên mỗi tháng, chưa gồm chi phí một lần. Dấu gạch ngang biểu thị thiếu dữ liệu.',
            'Monthly estimates exclude one-time costs. A dash indicates missing data.',
          )}
        </small>
      )}
      <details className="forecastSettings"><summary>{t('Thử thay đổi thời gian và chi phí','Adjust simulation')}</summary>
      <div className="radarLine">
        {number(t('Lùi ngày bắt đầu', 'Delay in days'), delay, move, 180)}
        {number(t('Số ngày tuyển', 'Hiring days'), lead, set, 365)}
        {finance && (
          <>
            {number(t('Tăng giá bán (%)', 'Rate increase (%)'), raise, increase, 100)}
            {number(
              t('Thuê ngoài (USD/người/tháng)', 'Vendor (USD/person/month)'),
              vendor,
              quote,
              100000,
            )}
          </>
        )}
      </div>
      </details>
      <h3>{t('Nhân sự phù hợp', 'Eligible staff')}</h3>
      {internal.length
        ? internal.map((p) => (
            <div key={p.id}>
              {p.name} — {p.skills.join(', ')} — {fmt(p.free || start)}
            </div>
          ))
        : '—'}
      {overlaps.map(({ p, jobs }) => (
        <p key={p.id} className="radarRisk">
          {p.name} — {t('cũng phù hợp với', 'also eligible for')}{' '}
          {jobs.map((other) => other.title + ' (' + other.client + ')').join(', ')}
        </p>
      ))}
      {d.allowed('talent') && (
        <>
          <h3>Talent Pool ({pool.length})</h3>
          <p>{pool.map((p) => p.name).join(', ') || '—'}</p>
          <small>
            {t(
              'Cần xác minh ngày nhận việc và mức lương trước khi tính vào phương án.',
              'Verify availability and pay before including these candidates.',
            )}
          </small>
        </>
      )}
      <h3>{t('Có thể đào tạo thêm một kỹ năng', 'One skill to develop')}</h3>
      {train.length
        ? train.map((p) => (
            <div key={p.id}>
              {p.name} — {p.match.missing.join(', ')}
            </div>
          ))
        : '—'}
    </>
  );
}
