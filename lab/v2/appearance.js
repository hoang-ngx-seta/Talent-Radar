// Header switches for the design options still under review. See appearance.css.
import './appearance.css';

export const appearance = {
  color: {
    key: 'talent-radar-color',
    // One scheme per file in schemes/; to add one, import it in appearance.css and list it here.
    // Its file also needs the .swatch selector, which colors the dot in the menu.
    options: [['a', 'A'], ['b', 'B'], ['c', 'C']],
  },
  font: {
    key: 'talent-radar-font',
    options: [['geist', 'Geist'], ['be-vietnam', 'Be Vietnam Pro'], ['manrope', 'Manrope'], ['inter', 'Inter']],
  },
};

export function setAppearance(name, value) {
  const { key, options } = appearance[name];
  const next = options.some(([id]) => id === value) ? value : options[0][0];
  document.documentElement.dataset[name] = next;
  localStorage.setItem(key, next);
  return next;
}

// A link such as ?color=a&font=inter wins over the saved choice.
const query = new URLSearchParams(location.search);
for (const [name, { key }] of Object.entries(appearance))
  setAppearance(name, query.get(name) || localStorage.getItem(key));
