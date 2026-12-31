import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from './i18n.js';

export function useListPage(items, order, keyOf, totals) {
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  const [size, resize] = useState(8);
  // Keep position when opening a profile, reset when the result set or sort changes.
  const key = JSON.stringify([order, size, items.map(keyOf)]);
  const [cursor, move] = useState({ key, index: 0 });
  if (cursor.key !== key) move({ key, index: 0 });
  const index = cursor.key === key ? cursor.index : 0;
  const start = index * size;
  const total = items.length;
  const pages = Math.ceil(total / size);
  const label = vi ? 'Số dòng mỗi trang' : 'Rows per page';
  const pager = total === 0 ? totals : (
    <div className="listPager" role="group" aria-label={vi ? 'Phân trang' : 'Pagination'}>
      {totals}
      <label>{label}
        <select value={size} onChange={e => resize(Number(e.target.value))}>
          {[8, 15, 30].map(n => <option key={n}>{n}</option>)}
        </select>
      </label>
      <span aria-live="polite">{start + 1}–{Math.min(start + size, total)} / {total}</span>
      <button type="button" disabled={!index} aria-label={vi ? 'Trang trước' : 'Previous page'}
        onClick={() => move({ key, index: index - 1 })}><ChevronLeft size={16}/></button>
      <button type="button" disabled={index + 1 >= pages} aria-label={vi ? 'Trang sau' : 'Next page'}
        onClick={() => move({ key, index: index + 1 })}><ChevronRight size={16}/></button>
    </div>
  );
  return { items: items.slice(start, start + size), pager };
}
