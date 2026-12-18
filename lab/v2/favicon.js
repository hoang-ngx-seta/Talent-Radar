// Browsers draw an SVG tab icon as a still image, so the tab icon is animated by
// swapping in one paused frame of the logo at a time.
import art from './logo-mark.svg?raw';

const LOOP = 6.5;
const REST = LOOP * 0.6; // fully assembled
const frame = (t) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    art.replace(
      '</style>',
      `@media(prefers-color-scheme:dark){:root{--tr-ink:#f5f5f5;--tr-teal:#7ddac8;--tr-aqua:#b0e9dd}}
.outer{stroke-width:11}.inner{stroke-width:5}.track{stroke-width:2}
svg *{animation-play-state:paused!important;animation-delay:-${t.toFixed(2)}s!important}</style>`,
    ),
  );

const link =
  document.querySelector('link[rel="icon"]') ||
  document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));
link.type = 'image/svg+xml';
const still = matchMedia('(prefers-reduced-motion: reduce)');
let timer, began, shown;
const show = (t) => {
  const part = t / LOOP;
  // Nothing moves while the logo holds, so one frame covers that stretch.
  const at = part > 0.63 && part < 0.85 ? REST : t;
  if (at !== shown) link.href = frame((shown = at));
};
const run = () => {
  clearInterval(timer);
  if (document.hidden || still.matches) return show(REST);
  began = performance.now();
  timer = setInterval(() => show((((performance.now() - began) / 1000) % LOOP)), 80);
};
document.addEventListener('visibilitychange', run);
still.addEventListener('change', run);
run();
