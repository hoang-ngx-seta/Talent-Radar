import React from 'react';
import { FilterDropdown } from './filters.jsx';
import { Layout } from './Flows.jsx';
import { useLanguage } from './i18n.js';

export function HiringTools({ d, count, active, children, chooser, reset }) {
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  const isInbox = d.page === 'approvals';
  const canSwitch = !isInbox && d.allowed('demand') && d.allowed('positions');
  return (
    <>
      <div className="tools radarTools">
        {!isInbox && <Layout d={d} />}
        {d.query('Find a position or account')}
        {canSwitch && (
          <select
            aria-label={vi ? 'Xem theo' : 'Group by'}
            value={d.page}
            onChange={e => d.nav(e.target.value, { layout: d.route.layout, q: d.route.q, sort: d.route.sort })}
          >
            <option value="demand">{vi ? 'Theo yêu cầu' : 'By request'}</option>
            <option value="positions">{vi ? 'Theo vị trí' : 'By position'}</option>
          </select>
        )}
        <FilterDropdown active={active}>
          {children}
          {chooser && React.cloneElement(chooser, { customize: true })}
          {reset}
        </FilterDropdown>
      </div>
    </>
  );
}

export function sortJobs(rows, route) {
  return route.sort === 'title' ? [...rows].sort((a,b) => a.title.localeCompare(b.title, route.lang || 'en')) : rows;
}

export function useColumnSort(rows, value) {
  const {lang} = useLanguage();
  const [order, setOrder] = React.useState(null);
  const toggle = key => setOrder(last => last?.key !== key ? {key,dir:1}
    : last.dir === 1 ? {key,dir:-1} : null);
  if (!order) return {sorted:rows, toggle};
  const collator = new Intl.Collator(lang, {numeric:true, sensitivity:'base'});
  const sorted = rows.map(row=>({row, v:value(row,order.key)})).sort((a,b)=>{
    if(a.v==null || b.v==null) return Number(a.v==null)-Number(b.v==null);
    return order.dir * (typeof a.v==='number' && typeof b.v==='number'
      ? a.v-b.v : collator.compare(a.v,b.v));
  }).map(x=>x.row);
  return {sorted,toggle,order};
}
