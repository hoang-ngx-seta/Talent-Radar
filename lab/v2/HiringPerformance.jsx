import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useLanguage } from './i18n.js';
import { date, stages } from './model.js';
import { days } from './insights.js';
import { reached } from './bi.js';
import { usd } from './money.js';
import { current } from './recruiting.js';
import './hiringPerformance.css';

const projectOf = j => j.project || j.client || '—';
const avg = values => values.length ? values.reduce((a,b) => a + b, 0) / values.length : null;
const byDate = (a,b) => typeof a === 'string' && typeof b === 'string' && a.slice(0,10) <= b.slice(0,10)
  ? days(a,b) : null;

export function durations(apps, today) {
  const cycles = [], closed = [], waiting = [];
  for (const c of apps) {
    if (c.stage === 'Hired') {
      const duration = byDate(c.applied, c.since);
      if (Number.isFinite(duration)) cycles.push(duration);
    }
    if (current(c)) {
      const age = byDate(c.since, today);
      if (Number.isFinite(age)) waiting.push({ stage: c.stage, days: age });
    }
    const history = [...(c.history || [])];
    if (history.length && history.at(-1).stage !== c.stage) history.push({ stage: c.stage, at: c.since });
    for (let i = 1; i < history.length; i++) {
      const prev = history[i - 1];
      const elapsed = byDate(prev.at, history[i].at);
      if (Number.isFinite(elapsed) && stages.slice(0,4).includes(prev.stage))
        closed.push({ stage: prev.stage, days: elapsed });
    }
  }
  return { cycle: avg(cycles), hires: cycles.length, closed, waiting };
}

function Timing({ apps, t }) {
  const { tr, locale } = useLanguage();
  const times = durations(apps, date());
  const [mode, choose] = useState('');
  const key = mode || (times.closed.length ? 'closed' : 'waiting');
  const rows = stages.slice(0,4).map(stage => {
    const values = times[key].filter(r => r.stage === stage);
    return { stage, n: values.length, value: avg(values.map(r => r.days)) };
  });
  const max = Math.max(1, ...rows.map(r => r.value));
  const format = n => n == null ? '—' : n.toLocaleString(locale, { maximumFractionDigits: 1 }) + t(' ngày',' days');
  return <section className="timeChart">
    <div className="doTitle">
      <h3>{t('Thời gian TB mỗi vòng','Average time per stage')}</h3>
      <select aria-label={t('Cách tính thời gian','Duration measure')} value={key} onChange={e=>choose(e.target.value)}>
        <option value="waiting">{t('Đang chờ','Current wait')}</option>
        <option value="closed">{t('Đã kết thúc','Completed stages')}</option>
      </select>
    </div>
    {times[key].length ? <div className="timeBars">
      {rows.map(({stage,n,value})=><div key={stage}>
        <span>{tr(stage)}</span>
        <div><i style={{width: 100 * value / max + '%'}} /></div>
        <strong>{format(value)}</strong>
        <small>{n ? n + (key === 'closed' ? t(' lượt',' visits') : ' CV') : ''}</small>
      </div>)}
    </div> : <p>{t('Chưa có mốc thời gian cho các vòng này.', 'No recorded times for these stages.')}</p>}
    <footer>{t('Từ nộp hồ sơ đến khi được tuyển','Application to hire')} <b>{times.hires ? format(times.cycle) : t('Chưa có dữ liệu','No data')}</b></footer>
  </section>;
}

function IntakeTrend({ apps, period, t }) {
  const [point, setPoint] = useState(null);
  const [metric, select] = useState('all');
  const today = date();
  const dates = apps.map(c=>c.applied?.slice(0,10)).filter(day=>day && day <= today && Number.isFinite(Date.parse(day))).sort();
  if (!dates.length) return <section><h3>{t('Hồ sơ mới','New applications')}</h3>
    <p>{t('Chưa có ngày nộp hồ sơ.', 'Missing application dates.')}</p></section>;
  const width = period || Math.max(7, days(dates[0]) + 1);
  const count = Math.min(8,width);
  const buckets = Array.from({length:count}, (_,i) => {
    const start = date(1-width+Math.floor(i*width/count));
    const end = date(-width+Math.floor((i+1)*width/count));
    const rows = apps.filter(c=>c.applied?.slice(0,10)>=start && c.applied.slice(0,10)<=end);
    const n = rows.filter(c=>metric === 'all' || reached(c,2)).length;
    const label = day => day.slice(5).split('-').reverse().join('/');
    return { start, n, label: label(start), range: label(start) + (start === end ? '' : ' – ' + label(end)) };
  });
  const max = Math.max(1,...buckets.map(b=>b.n));
  const active = buckets[point] || buckets.at(-1);
  return <section className="intakeTrend">
    <div className="doTitle">
      <h3>{t('Hồ sơ theo ngày nộp','Application trend')}</h3>
      <select aria-label={t('Nhóm hồ sơ','Application group')} value={metric} onChange={e=>select(e.target.value)}>
        <option value="all">{t('Tất cả hồ sơ','All applications')}</option>
        <option value="interview">{t('Đến phỏng vấn','Reached interview')}</option>
      </select>
    </div>
    <div className="intakeColumns">
      {buckets.map((b,i)=><button key={b.start} aria-label={b.range + ', ' + b.n + ' CV'}
        aria-pressed={active === b} onPointerEnter={()=>setPoint(i)} onClick={()=>setPoint(i)} onFocus={()=>setPoint(i)}>
        <b>{b.n}</b><i style={{height: b.n/max*76+'%'}}/><span>{b.label}</span>
      </button>)}
    </div>
    <footer>{active.range}<b>{active.n} CV</b></footer>
  </section>;
}

function Sources({ apps, d, t }) {
  const { tr, locale } = useLanguage();
  const [measure, select] = useState('interview');
  const options = {
    interview: t('Đến phỏng vấn','Interview rate'),
    offer: t('Đến Offer','Offer rate'),
    hire: t('Được tuyển','Hire rate'),
    spend: t('Chi phí nguồn','Source spend'),
  };
  const groups = new Map();
  for (const c of apps) {
    const name = c.source || t('Chưa rõ','Unknown');
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(c);
  }
  const spend = measure === 'spend';
  const rows = [...groups].map(([name, list]) => {
    const count = list.filter(c => measure === 'hire' ? c.stage === 'Hired' :
      reached(c, measure === 'interview' ? 2 : 3)).length;
    const costs = list.filter(c => c.cost != null && String(c.cost).trim() && Number.isFinite(+c.cost));
    const value = spend ? (costs.length ? costs.reduce((s,c)=>s + Number(c.cost),0) : null) : count / list.length;
    return { name, list, count: spend ? costs.length : count, value };
  }).sort((a,b)=>(b.value ?? -1) - (a.value ?? -1) || b.list.length - a.list.length);
  const max = spend ? Math.max(1,...rows.map(r=>r.value)) : 1;
  return <section className="sourceChart">
    <div className="doTitle">
      <h3>{t('Hiệu quả từng nguồn','Source performance')}</h3>
      <select value={measure} aria-label={t('Chỉ số theo nguồn','Source metric')} onChange={e=>select(e.target.value)}>
        {Object.entries(options).map(([key,label])=><option value={key} key={key}>{label}</option>)}
      </select>
    </div>
    {rows.map(({name,list,count,value})=><details key={name}>
      <summary><ChevronRight size={14}/><strong>{tr(name)}</strong>
        <span>{count}/{list.length} CV</span>
        <div><i style={{width: 100 * value / max + '%'}} /></div>
        <b>{spend ? usd(value) : value.toLocaleString(locale,{style:'percent',maximumFractionDigits:1})}</b>
      </summary>
      <div className="doList">{list.map(c=><button className="doRow" key={c.id}
        onClick={()=>d.open('candidate',c.id)}><strong>{c.name}</strong><span>{tr(c.stage)}</span></button>)}</div>
    </details>)}
    {spend && <p>{t('Chỉ cộng hồ sơ có ghi nhận chi phí.','Only applications with a recorded cost are included.')}</p>}
  </section>;
}

export function ScopeFilters({ jobs, scope, change, t }) {
  const projects = [...new Set(jobs.map(projectOf))].sort();
  const choices = jobs.filter(j=>!scope.project || projectOf(j) === scope.project);
  return <>
    <select aria-label={t('Dự án','Project')} value={scope.project}
      onChange={e=>change({project:e.target.value,job:''})}>
      <option value="">{t('Tất cả dự án','All projects')}</option>
      {projects.map(name=><option key={name}>{name}</option>)}
    </select>
    <select aria-label={t('Yêu cầu tuyển dụng','Hiring request')} value={scope.job}
      onChange={e=>change({...scope,job:e.target.value})}>
      <option value="">{t('Tất cả yêu cầu','All requests')}</option>
      {choices.map(j=><option key={j.id} value={j.id}>{j.title} — {projectOf(j)} ({j.id})</option>)}
    </select>
  </>;
}

export const inScope = (j,scope) => (!scope.project || projectOf(j) === scope.project) && (!scope.job || j.id === scope.job);

export default function HiringPerformance({ d, t, jobs, executive = false }) {
  const [scope, change] = useState({ project:'', job:'' });
  const [period, setPeriod] = useState(0);
  const ids = new Set(jobs.filter(j=>executive || inScope(j,scope)).map(j=>j.id));
  const since = period ? date(1-period) : null;
  const apps = d.candidates.filter(c=>!c.pool && ids.has(c.job) && (!since || (c.applied >= since && c.applied.slice(0,10) <= date())));
  const funnel = [0,1,2,3].map(i=>apps.filter(c=>reached(c,i)).length);
  funnel.push(apps.filter(c=>c.stage==='Hired').length);
  const labels = [t('Tổng CV','Applications'), t('Sàng lọc','Screening'), t('Phỏng vấn','Interview'), 'Offer', t('Đã tuyển','Hired')];
  return <div className="hiringPerformance">
    {!executive && <div className="performanceFilters">
      <h3>{t('Kết quả tuyển dụng','Hiring results')}</h3>
      <ScopeFilters jobs={jobs} scope={scope} change={change} t={t} />
      <select value={period} aria-label={t('Ngày nộp hồ sơ','Application period')} onChange={e=>setPeriod(+e.target.value)}>
        <option value="0">{t('Mọi ngày nộp','All application dates')}</option>
        {[7,30,90,365].map(n=><option value={n} key={n}>{n + t(' ngày qua',' days back')}</option>)}
      </select>
    </div>}
    {!apps.length ? <p>{t('Chưa có hồ sơ trong phạm vi đã chọn.', 'No applications match these filters.')}</p> : <>
      <div className="reachChart">
        {funnel.map((value,i)=><div key={i}>
          <span>{labels[i]}</span><strong>{value}</strong>
          <div><i style={{width:100*value/apps.length+'%'}}/></div>
        </div>)}
      </div>
      <div className="performanceGrid">
        {executive ? <Timing apps={apps} t={t}/> : <IntakeTrend apps={apps} period={period} t={t}/>}
        <Sources apps={apps} d={d} t={t}/>
      </div>
    </>}
  </div>;
}
