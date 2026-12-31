export const reminderRules = {
  feedback: { offsets: [24, 48], label: ['Phản hồi sau (giờ)', 'Feedback after (hours)'] },
  follow: {
    offsets: [0, 2],
    label: ['Liên hệ sau (ngày làm việc)', 'Follow-up after (business days)'],
  },
  blacklist: {
    offsets: [7, 0],
    label: ['Rà soát trước (ngày làm việc)', 'Review before (business days)'],
  },
  offer: { offsets: [48, 24], label: ['Offer trước hạn (giờ)', 'Offer before expiry (hours)'] },
  joining: { offsets: [3, 1], label: ['Nhận việc trước (ngày)', 'Arrival before (days)'] },
};
export function reminderTime(type, base, offset, holidays = []) {
  const d = new Date(base.length === 10 ? base + 'T00:00:00' : base);
  if (!Number.isFinite(+d) || !Number.isInteger(offset) || offset < 0 || offset > 3650) return NaN;
  if (type === 'feedback') return +d + offset * 3600000;
  if (type === 'offer') return +d - offset * 3600000;
  if (type === 'joining') return +d - offset * 86400000;
  const direction = type === 'blacklist' ? -1 : 1;
  for (let left = offset; left > 0; ) {
    d.setDate(d.getDate() + direction);
    const local = new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    if (![0, 6].includes(d.getDay()) && !holidays.includes(local)) left--;
  }
  return +d;
}

export function remindersFor(c, d, now = Date.now()) {
  const events = [];
  const rules = d.db.rules || {};
  const manager = d.access.can('ta');
  const owner = d.rec && (c.owner || d.position(c)?.owner) === (d.access.user?.name || 'Linh Pham');
  const check = (type, base) => {
    if (!base) return;
    const offsets = rules.notifications?.[type]?.offsets || reminderRules[type].offsets;
    const reached = offsets
      .map((n) => reminderTime(type, base, n, rules.holidays))
      .filter((n) => n <= now);
    if (!reached.length || (type === 'follow' && manager && !owner && reached.length < 2)) return;
    events.push({ type, base, at: Math.max(...reached) });
  };
  if (owner || manager) {
    if (c.stage === 'Offer' && c.offer?.state === 'Sent') check('offer', c.offer.expires);
    if (c.onboarding?.status === 'Pending' && !c.onboarding.incident)
      check('joining', c.onboarding.start);
    if (c.followUp && !c.followUp.done && c.rights?.contact && !c.blacklist)
      check('follow', c.followUp.day);
    if (
      c.stage === 'Interview' &&
      c.meeting &&
      !c.feedback &&
      c.status === 'Completed' &&
      !c.result
    )
      check('feedback', c.meeting);
  }
  if (manager && c.blacklist) check('blacklist', c.blacklist.until);
  return events;
}
