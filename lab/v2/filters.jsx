import React, { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useLanguage } from './i18n.js';

// Route keys of the filter types a list can add. Leaving the page, changing role and
// "Reset" clear them together with the older keys.
export const addedFilters = {
  candidateLocation: null,
  candidateProject: null,
  candidateAction: null,
  owner: null,
  level: null,
  applied: null,
  project: null,
  recruiter: null,
  dueIn: null,
  requester: null,
  round: null,
};

const read = (key) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : null;
  } catch {
    return null;
  }
};

/**
 * Which filter types a list shows. `types` is every type the list offers:
 * { key, label, on (shown by default, true unless false), clear (drop its value) }.
 * The choice is kept per screen and role; the search box is not a type and always stays.
 */
export function useFilterTypes(screen, role, types) {
  const store = `seta-filters-${role}-${screen}`;
  const usual = types.filter((x) => x.on !== false).map((x) => x.key);
  const [saved, set] = useState(() => read(store));
  // The same component serves several screens and roles, so follow the key.
  useEffect(() => set(read(store)), [store]);
  const picked = saved || usual;
  const has = (key) => picked.includes(key) && types.some((x) => x.key === key);
  const save = (keys) => {
    if (keys) localStorage.setItem(store, JSON.stringify(keys));
    else localStorage.removeItem(store);
    set(keys);
  };
  const toggle = (type) => {
    const on = has(type.key);
    if (on) type.clear?.();
    // Keep the order the list declares, not the order of clicks.
    save(types.map((x) => x.key).filter((k) => (k === type.key ? !on : picked.includes(k))));
  };
  const restore = () => {
    for (const type of types) if (has(type.key) && !usual.includes(type.key)) type.clear?.();
    save(null);
  };
  return {
    has,
    chooser: types.length ? (
      <FilterChooser {...{ types, has, toggle, restore }} changed={!!saved} />
    ) : null,
  };
}

function FilterChooser({ types, has, toggle, restore, changed, customize }) {
  const { tr } = useLanguage();
  const [open, show] = useState(false);
  return (
    <>
      <button type="button" className="filterChooser" aria-label={tr('Filters')} onClick={() => show(true)}>
        <SlidersHorizontal />
        {customize ? tr('Choose filters') : tr('Filters')}
      </button>
      {open && (
        <Sheet title={tr('Choose filters')} close={() => show(false)}>
          {types.map((type) => (
            <label className="row" key={type.key}>
              <input type="checkbox" checked={has(type.key)} onChange={() => toggle(type)} />
              {tr(type.label)}
            </label>
          ))}
          <div className="filterChooserEnd">
            <button type="button" className="link" disabled={!changed} onClick={restore}>
              {tr('Back to default')}
            </button>
            <button type="button" className="primary" onClick={() => show(false)}>
              {tr('Done')}
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}

// Same side sheet as the other dialogs of the app.
function Sheet({ title, close, children }) {
  const { tr } = useLanguage();
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current && e.clientX < ref.current.getBoundingClientRect().left)
          close();
      }}
    >
      <div className="modalhead">
        <h2>{title}</h2>
        <button type="button" className="icon" aria-label={tr('Close')} onClick={close}>
          <X />
        </button>
      </div>
      <div className="inside">{children}</div>
    </dialog>
  );
}
