import './reviewTables.css';
import React from 'react';

// Keep native column headers for screen readers and repeat their labels on narrow screens.
export function RadarTable({ children }) {
  return (
    <table
      ref={(table) => {
        if (!table) return;
        const labels = Array.from(table.querySelectorAll('thead th'), (th) => th.textContent);
        for (const tr of table.querySelectorAll('tbody tr, tfoot tr')) {
          let column = 0;
          for (const cell of tr.cells) {
            if (cell.tagName === 'TD') cell.dataset.column = labels[column] || '';
            column += cell.colSpan;
          }
        }
      }}
    >
      {children}
    </table>
  );
}
