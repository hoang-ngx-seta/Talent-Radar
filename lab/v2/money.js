// The one way money is written in the app: US dollars, rounded to the dollar, "$2,500".
export const usd = (n) =>
  n == null || n === '' || !Number.isFinite(+n)
    ? '—'
    : (+n < 0 ? '−$' : '$') + Math.abs(Math.round(+n)).toLocaleString('en-US');
