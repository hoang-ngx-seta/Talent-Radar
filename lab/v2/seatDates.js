export const date = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
export function expiry(j, seat) {
  return j.seatExpiry?.[seat] || j.seatPlan?.[seat - 1]?.until || j.approvalUntil;
}
