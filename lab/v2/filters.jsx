import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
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
  queueStatus: null,
  queueProject: null,
  queueSkill: null,
  queueOwner: null,
  queueRequester: null,
  queueDue: null,
  queueDate: null,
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

export function ListEmpty({ filtered, reset, children, noMatch = 'No results for these filters.' }) {
  const { lang, tr } = useLanguage();
  return (
    <div className="empty listEmpty" role="status">
      {filtered ? tr(noMatch) : children}
      {filtered && reset && React.cloneElement(reset, {}, lang === 'vi' ? 'Xóa bộ lọc' : 'Clear filters')}
    </div>
  );
}

export function FilterDropdown({ active, children }) {
  const { lang, tr } = useLanguage();
  const ref = useRef(null);
  function close() {
    ref.current.open = false;
    ref.current.querySelector('summary').focus();
  }
  useEffect(() => {
    const menu = ref.current;
    function dismiss(event) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, []);
  return (
    <details className="radarAdvanced filterDropdown" ref={ref} onKeyDown={event => {
      if (event.key === 'Escape' && event.currentTarget.open && !event.target.closest('dialog')) close();
    }}>
      <summary>
        <SlidersHorizontal size={16}/>{tr('Filters')}{active ? ' (' + active + ')' : ''}
        <ChevronDown size={14}/>
      </summary>
      <div className="radarOptions">
        {children}
        <button type="button" className="primary" onClick={close}
          aria-label={lang === 'vi' ? 'Xong, đóng bộ lọc' : 'Done filtering'}>
          {tr('Done')}
        </button>
      </div>
    </details>
  );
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
