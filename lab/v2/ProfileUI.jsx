import React from 'react';
import { useLanguage } from './i18n.js';
import './profileUI.css';

const visible = ([, value]) => value !== false && value != null && value !== '';

export function Metrics({ rows, lead = false }) {
  return <dl className={lead ? 'profileMetrics leadMetrics' : 'profileMetrics'}>
    {rows.filter(visible).map(([name,value]) =>
      <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
  </dl>;
}

export function RangeAxis({ low = 0, high = 100, value, format = String, money = false }) {
  const { lang } = useLanguage();
  if (value == null || !Number.isFinite(+value) || !(high > low)) return null;
  const position = Math.max(0, Math.min(100, (value-low)*100/(high-low)));
  const labels = lang === 'vi' ? ['Sàn','Trung điểm','Trần'] : ['Min','Midpoint','Max'];
  const outside = value < low || value > high;
  return <div className={'profileAxis' + (outside ? ' outside' : '')}
    style={{'--pos': position+'%', '--offset': Math.max(0,Math.min(100,(position-40)*5))+'%'}}>
    <div className="axisTrack"><b>{format(value)}</b></div>
    <div className="axisLabels">
      {[low,(Number(low)+Number(high))/2,high].map((n,i)=>
        <span key={i}>{money && labels[i]+' '}{format(n)}</span>)}
    </div>
  </div>;
}

export function Facts({ title, rows, className = '' }) {
  const entries = rows.filter(visible);
  if (!entries.length) return null;
  return <table className={'reviewGrid profileFacts '+className}>
    {title && <caption>{title}</caption>}
    <tbody>{entries.map(([label,value],i)=>
      <tr key={i}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody>
  </table>;
}

export function Records({ title, columns, rows, className = '' }) {
  return <div className="profileScroll">
    <table className={'reviewGrid profileRecords '+className}>
      {title && <caption>{title}</caption>}
      <thead><tr>{columns.map(col=><th key={col} scope="col">{col}</th>)}</tr></thead>
      <tbody>{rows.map((row,i)=><tr key={i}>{row.map((value,k)=>
        <td key={k}>{value || '—'}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}
