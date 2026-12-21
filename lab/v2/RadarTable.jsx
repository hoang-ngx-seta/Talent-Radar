import React from 'react';

// Keep native column headers for screen readers and repeat their labels on narrow screens.
export function RadarTable({ children }) {
  return (
    <table
      ref={(table) => {
        if (!table) return;
        const labels = Array.from(table.querySelectorAll('thead th'), (th) => th.textContent);
        for (const tr of table.querySelectorAll('tbody tr')) {
          Array.from(tr.querySelectorAll('td')).forEach((cell, i) => {
            cell.dataset.column = labels[i] || '';
          });
        }
      }}
    >
      {children}
    </table>
  );
}
