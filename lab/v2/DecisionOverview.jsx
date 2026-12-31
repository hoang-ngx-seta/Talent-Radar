import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { date, gap, stages } from './model.js';
import { days } from './insights.js';
import { usd } from './money.js';
import { archive, forecast, sum, period } from './bi.js';
import { defaults, openJob, current, alerts } from './recruiting.js';
import { useLanguage } from './i18n.js';
import CeoMetrics from './CeoMetrics.jsx';
import './decisionOverview.css';

const short = (s) => s.slice(5).split('-').reverse().join('/');
const total = (rows) => sum(rows, (j) => j.qty);
const missing = (rows) => sum(rows, gap);
const hired = (rows) => total(rows) - missing(rows);
const pct = (n) => Math.round(n * 100) + '%';
function group(rows, key) {
  const map = new Map();
  for (const row of rows) {
    const id = key(row);
    if (!map.has(id)) map.set(id, []);
    map.get(id).push(row);
  }
  return [...map];
}

export function Combo({ points, labels, dual, onPick, selected, setSelected }) {
  const max = Math.max(1, ...points.map((p) => p.count));
  const step = Math.ceil(max / 4);
  const top = 4 * step;
  const right = dual
    ? Math.max(4, 4 * Math.ceil(Math.max(...points.map((p) => p.line || 0)) / 4))
    : top;
  const height = (v, scale) => (100 * v) / scale;
  const x = (i) => ((i + 0.5) * 100) / points.length;
  const series = (name, scale) =>
    points
      .map((p, i) =>
        p[name] == null
          ? ''
          : (i === 0 || points[i - 1][name] == null ? 'M' : 'L') +
            x(i) +
            ',' +
            (100 - height(p[name], scale)),
      )
      .join(' ');
  const estimate = points.some((p) => p.estimate != null);
  const active = points[selected] || points.at(-1);
  return (
    <>
      <div className="doLegend">
        {labels.map((l, i) =>
          i === 2 && !estimate ? null : (
            <span key={l}>
              <i />
              {l}
            </span>
          ),
        )}
      </div>
      <div className={'doPlot' + (dual ? ' dual' : '')}>
        {[0, 1, 2, 3, 4].map((n) => (
          <div className="doGridline" key={n} style={{ bottom: n * 25 + '%' }}>
            <span>{step * n}</span>
            {dual && <span>{(right * n) / 4}</span>}
          </div>
        ))}
        {points.map((p, i) => (
          <button
            key={p.label}
            aria-label={p.detail}
            aria-pressed={p === active}
            onFocus={() => setSelected(i)}
            onPointerEnter={() => setSelected(i)}
            onClick={() => {
              setSelected(i);
              onPick?.(p);
            }}
          >
            <i style={{ height: height(p.count, top) + '%' }} />
            <span>{p.label}</span>
          </button>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {estimate && <path d={series('estimate', top)} strokeDasharray="5 4" />}
          <path d={series('line', right)} />
        </svg>
        {points.map(
          (p, i) =>
            p.line != null && (
              <b key={i} style={{ left: x(i) + '%', bottom: height(p.line, right) + '%' }} />
            ),
        )}
      </div>
      <div className="doDetail">{active.detail}</div>
    </>
  );
}

function OverviewList({ children, limit = 4, className = '', header }) {
  const [expanded, toggle] = useState(false);
  const { lang } = useLanguage();
  const items = React.Children.toArray(children);
  return (
    <div className={'doList overviewList ' + className}>
      {header}
      {expanded ? items : items.slice(0, limit)}
      {items.length > limit && (
        <button className="doLink" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
          {expanded
            ? lang === 'vi' ? 'Thu gọn' : 'Show less'
            : (lang === 'vi' ? 'Xem thêm ' : 'Show more ') + '(' + (items.length - limit) + ')'}
        </button>
      )}
    </div>
  );
}

function Positions({ rows, open, t, canSee }) {
  if (!rows.length) return <p>{t('Không có vị trí đến hạn trong kỳ.', 'No positions due in this period.')}</p>;
  return (
    <OverviewList className="doMatrix" header={
      <div className="positionLine">
        <span>{t('Vị trí', 'Position')}</span>
        <span>{t('Hạn tuyển', 'Deadline')}</span>
        <span>{t('Còn thiếu', 'Vacancies')}</span>
        {canSee && <span>{t('Hồ sơ', 'Active CVs')}</span>}
      </div>}>
      {rows.map(({ j, left, active, need }) => (
        <button key={j.id} className="positionLine doRow" onClick={() => open(j)}>
          <strong>{j.title}<small>{j.project || j.client}</small></strong>
          <span className={left < 0 ? 'hot' : ''}>
            {left < 0 ? t('Trễ ', 'Late ') + -left + t(' ngày', 'd') : short(j.due)}
          </span>
          <span>{need}</span>
          {canSee && <span className={active.length < need ? 'hot' : ''}>{active.length}</span>}
        </button>
      ))}
    </OverviewList>
  );
}

export default function DecisionOverview({ d, jobs, apps }) {
  const { lang, tr } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const strategic = ['CEO', 'CPO', 'Hiring Manager'].includes(d.role) || !d.allowed('candidates');
  const personal = d.role === 'Recruiter';
  const unit = d.route.chartUnit === 'month' ? 'month' : 'week';
  const [selected, setSelected] = useState(null);
  const detailStage =
    !strategic && stages.slice(0, 4).includes(d.route.chartStage) ? d.route.chartStage : null;
  const setOwner = (name) => {
    setSelected(null);
    d.go({ chartOwner: name, chartStage: null }, true);
  };
  const canSee = d.allowed('candidates');
  const open = (j) => d.open('job', j.id);
  const today = date();
  const simulated = useMemo(
    () => (strategic && !d.live && canSee ? archive(jobs) : []),
    [strategic, d.live, canSee, jobs],
  );
  const history = [...apps, ...simulated];
  const risks =
    strategic
      ? jobs
          .filter((j) => openJob(j) && j.due)
          .map((j) => {
            const r = canSee ? forecast(j, history) : { j, need: gap(j), active: [] };
            return {
              ...r,
              left: Math.round((Date.parse(j.due.slice(0, 10)) - Date.parse(today)) / 86400000),
              ratio: r.active.length / r.need,
            };
          })
          .sort((a, b) => a.left - b.left || a.ratio - b.ratio)
      : [];
  const forecasts = new Map(risks.map((r) => [r.j.id, r]));
  const ends = Array.from({ length: 6 }, (_, i) =>
    unit === 'month' ? period(i, today).last : date(7 * (i + 1)),
  );
  const horizon = ends.at(-1);
  const due = jobs.filter((j) => j.due && j.due <= horizon && (j.due >= today || gap(j) > 0));
  const grouped = group(
    due,
    (j) => j.project || j.client || t('Chưa phân dự án', 'Unassigned'),
  ).sort((a, b) => missing(b[1]) - missing(a[1]));
  const urgent = due.filter((j) => gap(j) > 0).sort((a, b) => a.due.localeCompare(b.due));
  const canPrice = ['CEO', 'CPO'].includes(d.role) && !d.live && d.access.field('rate') > 0;
  const priced = new Set(urgent.filter(
    (j) => canPrice && d.access.forJob(j).field('rate') > 0 && j.monthly > 0,
  ));
  const unitPrice = (j) => (j.monthly * (j.requiredPct ?? 100)) / 100;
  const exposure = (rows) => sum(rows, (j) => gap(j) * unitPrice(j));
  const plan = ends.map((end) => {
    const subset = due.filter((j) => j.due <= end);
    const count = total(subset),
      line = hired(subset);
    const extra = subset
      .filter((j) => gap(j) > 0 && j.due >= today)
      .map((j) => forecasts.get(j.id)?.expected);
    const estimate =
      canSee && extra.every((n) => n != null)
        ? Math.min(count, line + Math.round(sum(extra, (n) => n)))
        : null;
    return {
      label: unit === 'week' ? short(end) : end.slice(5, 7) + '/' + end.slice(2, 4),
      count,
      line,
      estimate,
      detail:
        t('Đến ', 'By ') +
        short(end) +
        ' · ' +
        line +
        '/' +
        count +
        t(' đã tuyển', ' filled') +
        (estimate == null ? '' : ' · ' + t('Dự báo ', 'Forecast ') + estimate),
    };
  });
  const last = plan.at(-1);
  const activeJobs = jobs.filter(openJob);
  const byId = new Map(activeJobs.map((j) => [j.id, j]));
  const unassigned = t('Chưa phân công', 'Unassigned');
  const responsible = (j) => j.owner || unassigned;
  const team = group(activeJobs, responsible).sort((a, b) => missing(b[1]) - missing(a[1]));
  const owner =
    !personal && team.some(([name]) => name === d.route.chartOwner) ? d.route.chartOwner : '';
  const workload = activeJobs.filter((j) => !owner || responsible(j) === owner);
  const visible = new Set(workload.map((j) => j.id));
  const pipeline = apps.filter((c) => current(c) && visible.has(c.job));
  const limit = d.db.rules?.recruitment?.stage ?? defaults.stage;
  const slow = (c) => days(c.since) > limit;
  const stageData = stages.slice(0, 4).map((stage) => {
    const rows = pipeline.filter((c) => c.stage === stage);
    const ages = rows.map((c) => days(c.since)).filter(Number.isFinite);
    const line = ages.length ? +(sum(ages, (n) => n) / ages.length).toFixed(1) : null;
    const count = rows.length,
      label = tr(stage),
      late = rows.filter(slow).length;
    return {
      stage,
      label,
      count,
      line,
      late,
      detail:
        label +
        ' · ' +
        count +
        ' CV · ' +
        (line == null ? '—' : line + t(' ngày chờ trung bình', ' days avg')) +
        ' · ' +
        late +
        t(' quá hạn', ' overdue'),
    };
  });
  const peak = stageData.filter((p) => p.line != null).sort((a, b) => b.line - a.line)[0];
  const issues = strategic ? [] : alerts(d).filter((a) => visible.has(a.job));
  const sources = personal
    ? group(pipeline, (c) => c.source || t('Chưa rõ', 'Unknown')).sort(
        (a, b) => b[1].length - a[1].length,
      )
    : [];
  const points = strategic ? plan : stageData;
  const watching = risks.filter((r) => r.j.due <= horizon);
  const compact = strategic && due.length < 2;
  const executive = d.role === 'CEO';
  if (executive && canPrice) {
    const amount = list => exposure(list.filter(j => priced.has(j)));
    grouped.sort((a, b) => amount(b[1]) - amount(a[1]));
  }
  const metrics = strategic
    ? [
        [t('Cần tuyển', 'Target'), total(due)],
        [t('Đã tuyển', 'Filled'), hired(due)],
        [t('Còn thiếu', 'Vacancies'), missing(due)],
        ...(canPrice ? [[t('Doanh thu chờ tuyển/tháng', 'Revenue awaiting hires'),
          priced.size || !urgent.length ? usd(exposure([...priced])) : '—']] : []),
      ]
    : [
        [t('Vị trí đang tuyển', 'Open positions'), workload.length],
        [t('Còn thiếu', 'Vacancies'), missing(workload)],
        [t('Hồ sơ đang xét', 'Active applications'), pipeline.length],
        [t('Hồ sơ quá hạn', 'Overdue applications'), pipeline.filter(slow).length],
      ];
  // The CEO's margin table already lists every project, so the project panel is left out.
  const metricsTable = executive && canPrice && d.access.field('margin') > 0 && d.access.field('budget') > 0;
  return (
    <div className="decision">
      {metricsTable && <CeoMetrics d={d} t={t} />}
      <div className={'doPanels ' + (strategic ? executive ? 'strategy executive' : 'strategy staffing' : 'operations') + (compact ? ' compactPlan' : '')}>
        <div className="overviewTotals">
          {metrics.map(([label, value]) => (
            <div key={label}><span>{label}</span><strong>{value}</strong></div>
          ))}
            {strategic ? (
              <select
                aria-label={t('Khoảng thời gian', 'Time range')}
                value={unit}
                onChange={(e) => {
                  d.go({ chartUnit: e.target.value }, true);
                  setSelected(null);
                }}
              >
                <option value="week">{t('6 tuần tới', 'Next 6 weeks')}</option>
                <option value="month">{t('6 tháng tới', 'Next 6 months')}</option>
              </select>
            ) : personal ? null : (
              <select
                aria-label={t('Phụ trách vị trí', 'Position owner')}
                value={owner}
                onChange={(e) => {
                  setOwner(e.target.value);
                }}
              >
                <option value="">{t('Tất cả người phụ trách', 'All recruiters')}</option>
                {team.map(([name]) => (
                  <option key={name} value={name}>
                    {tr(name)}
                  </option>
                ))}
              </select>
            )}
        </div>
        {strategic && (
          <section className="positionPanel">
            <h3>{t('Vị trí cần chú ý', 'Positions to watch')}</h3>
            <Positions rows={watching} open={open} t={t} canSee={canSee} />
          </section>
        )}
        {!compact && <section className="trendPanel">
          <h3>{strategic ? t('Tiến độ tuyển dụng', 'Hiring by deadline') : t('Hồ sơ theo vòng', 'Pipeline volume and wait time')}</h3>
          <Combo
            points={points}
            labels={
              strategic
                ? [
                    t('Chỉ tiêu', 'Target'),
                    t('Đã tuyển', 'Filled'),
                    simulated.length
                      ? t('Dự báo mô phỏng', 'Simulated forecast')
                      : t('Dự báo', 'Forecast'),
                  ]
                : [t('Hồ sơ', 'Applications'), t('Ngày chờ trung bình', 'Avg days waiting')]
            }
            dual={!strategic}
            selected={
              detailStage
                ? points.findIndex((p) => p.stage === detailStage)
                : (selected ?? (strategic ? points.length - 1 : Math.max(0, points.indexOf(peak))))
            }
            setSelected={setSelected}
            onPick={
              strategic
                ? null
                : (p) => d.go({ chartStage: detailStage === p.stage ? null : p.stage }, true)
            }
          />
          {!strategic && detailStage && (
            <div className="doList">
              {!pipeline.some((c) => c.stage === detailStage) && (
                <p>{t('Chưa có hồ sơ tại vòng này.', 'No applications in this stage.')}</p>
              )}
              {pipeline
                .filter((c) => c.stage === detailStage)
                .sort((a, b) => (days(b.since) ?? -1) - (days(a.since) ?? -1))
                .map((c) => (
                  <button key={c.id} className="doRow" onClick={() => d.open('candidate', c.id)}>
                    <strong>
                      {c.name}
                      <small>{byId.get(c.job)?.title}</small>
                    </strong>
                    <span>{c.since ? days(c.since) + t(' ngày', ' days') : '—'}</span>
                    <ArrowUpRight size={15} />
                  </button>
                ))}
            </div>
          )}
          {strategic && last.estimate == null && (
            <small>{t('Chưa đủ dữ liệu để dự báo.', 'Insufficient data for forecast.')}</small>
          )}
        </section>}
        {!strategic && <section className="actionPanel">
          <h3>{t('Cần xử lý', 'Action needed')} <em>{issues.length}</em></h3>
          <OverviewList key={owner}>
              {issues.map((a, i) => (
                    <button className="doRow" key={i} onClick={() => d.go(a.opts)}>
                      <strong>
                        {a.name}
                        <small>
                          {a.opts.modal === 'job' ? byId.get(a.job)?.owner : byId.get(a.job)?.title}
                        </small>
                      </strong>
                      <span className="hot">{tr(a.label)}</span>
                      <ArrowUpRight size={15} />
                    </button>
                  ))}
              {!issues.length && (
                <p>{t('Không có mục cần xử lý.', 'Nothing needs attention.')}</p>
              )}
            </OverviewList>
        </section>}
        {!strategic && <section className="ownerPanel">
          <h3>{personal ? t('Nguồn ứng viên', 'Active applications by source') : t('Phân công tuyển dụng', 'Workload by owner')}</h3>
          {personal ? (
            <div className="doList">
              {!sources.length && <p>{t('Chưa có hồ sơ đang xét.', 'No active applications.')}</p>}
              {sources.map(([source, list]) => (
                <details key={source}>
                  <summary className="doRank">
                    <strong>{tr(source)}</strong>
                    <span>{list.length} CV</span>
                    <i style={{ width: pct(list.length / sources[0][1].length) }} />
                  </summary>
                  {list.map((c) => (
                    <button className="doRow" key={c.id} onClick={() => d.open('candidate', c.id)}>
                      <strong>{c.name}</strong>
                      <span>{tr(c.stage)}</span>
                      <ArrowUpRight size={15} />
                    </button>
                  ))}
                </details>
              ))}
            </div>
          ) : (
            <>
              {!team.length && <p>{t('Chưa có vị trí đang tuyển.', 'No open positions.')}</p>}
              {team.map(([name, list]) => {
                const ids = new Set(list.map((j) => j.id));
                const count = apps.filter((c) => current(c) && ids.has(c.job)).length;
                return (
                  <button
                    key={name}
                    className="doRank"
                    aria-pressed={owner === name}
                    onClick={() => {
                      setOwner(owner === name ? '' : name);
                    }}
                  >
                    <strong>{tr(name)}</strong>
                    <span>
                      {list.length} {t('vị trí', 'positions')} · {count} CV ·{' '}
                      {t('Thiếu ', 'Short ')}
                      {missing(list)}
                    </span>
                    <i style={{ width: pct(missing(list) / Math.max(1, missing(team[0][1]))) }} />
                  </button>
                );
              })}
            </>
          )}
        </section>}
        {!metricsTable && <section className="projectPanel">
          <h3>
            {strategic
              ? t('Tiến độ theo dự án', 'Progress by project')
              : t('Hạn tuyển', 'Upcoming deadlines')}
          </h3>
          {canPrice && priced.size < urgent.length && (
            <p>{urgent.length - priced.size}{t(' vị trí chưa có giá bán.', ' positions without a visible rate.')}</p>
          )}
          <OverviewList key={owner + unit} limit={strategic ? 5 : 4}>
            {!(strategic ? grouped.length : workload.some((j) => j.due)) && (
              <p>{t('Chưa có hạn tuyển trong kỳ.', 'No deadlines for this period.')}</p>
            )}
            {strategic
              ? grouped.map(([name, list]) => (
                  <details key={name}>
                    <summary className="doRank">
                      <strong>{name}</strong>
                      <span>
                        {hired(list)}/{total(list)} {t('đã tuyển', 'filled')}
                        {canPrice && list.some(j => priced.has(j)) && ' · ' + usd(exposure(list.filter(j => priced.has(j))))}
                      </span>
                      <i style={{ width: pct(hired(list) / Math.max(1, total(list))) }} />
                    </summary>
                    {list.map((j) => (
                      <button key={j.id} className="doRow" onClick={() => open(j)}>
                        {j.title}
                        <span>
                          {j.filled}/{j.qty}
                          {priced.has(j) && ' · ' + gap(j) + ' × ' + usd(unitPrice(j))}
                        </span>
                        <ArrowUpRight size={15} />
                      </button>
                    ))}
                  </details>
                ))
              : workload
                  .filter((j) => j.due)
                  .sort((a, b) => a.due.localeCompare(b.due))
                  .map((j) => (
                    <button className="doRow" key={j.id} onClick={() => open(j)}>
                      <strong>
                        {j.title}
                        <small>
                          {short(j.due)} · {personal ? j.project || j.client : tr(responsible(j))}
                        </small>
                      </strong>
                      <span>
                        {pipeline.filter((c) => c.job === j.id).length} CV · {t('Thiếu ', 'Need ')}{gap(j)}
                      </span>
                      <ArrowUpRight size={15} />
                    </button>
                  ))}
          </OverviewList>
        </section>}
      </div>
    </div>
  );
}
