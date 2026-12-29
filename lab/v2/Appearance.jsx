import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { appearance, setAppearance } from './appearance.js';

const labels = { color: ['Color scheme', 'Bộ màu'], font: ['Font', 'Phông chữ'] };

// A native select cannot draw a color dot beside each option, so the color menu
// is a disclosure holding radio buttons, which keeps the usual keyboard controls.
function ColorMenu({ label, value, onChange }) {
  const close = (menu) => {
    menu.open = false;
    menu.querySelector('summary').focus();
  };
  const option = (id, text) => (
    <>
      <span className="swatch" data-color={id} aria-hidden="true" />
      {label} {text}
    </>
  );
  const menu = useRef(null);
  // Not every browser focuses what is clicked, so losing focus alone is not enough.
  useEffect(() => {
    const outside = (e) => {
      if (!menu.current.contains(e.target)) menu.current.open = false;
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  const current = appearance.color.options.find(([id]) => id === value);
  return (
    <details
      ref={menu}
      className="appearance schemeMenu"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' || e.key === 'Enter') {
          if (!e.currentTarget.open) return;
          e.preventDefault();
          close(e.currentTarget);
        }
      }}
    >
      <summary title={label}>
        {option(...current)}
        <ChevronDown aria-hidden="true" />
      </summary>
      <fieldset aria-label={label}>
        {appearance.color.options.map(([id, text]) => (
          // Keep focus inside the menu while the pointer is on an option.
          <label key={id} tabIndex={-1}>
            <input
              type="radio"
              name="scheme"
              checked={id === value}
              onChange={() => onChange(id)}
              // A pointer click reports detail > 0; arrow keys do not, so they keep it open.
              onClick={(e) => e.detail && close(e.currentTarget.closest('details'))}
            />
            {option(id, text)}
          </label>
        ))}
      </fieldset>
    </details>
  );
}

export function Appearance({ lang }) {
  const [chosen, choose] = useState(() => ({ ...document.documentElement.dataset }));
  const vi = lang === 'vi' ? 1 : 0;
  const pick = (name, value) => choose({ ...chosen, [name]: setAppearance(name, value) });
  return (
    <>
      <ColorMenu
        label={labels.color[vi]}
        value={chosen.color || appearance.color.options[0][0]}
        onChange={(value) => pick('color', value)}
      />
      <select
        className="appearance"
        aria-label={labels.font[vi]}
        title={labels.font[vi]}
        value={chosen.font || appearance.font.options[0][0]}
        onChange={(e) => pick('font', e.target.value)}
      >
        {appearance.font.options.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </>
  );
}
