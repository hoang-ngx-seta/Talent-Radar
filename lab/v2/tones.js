export function loadTone(load) {
  if (!Number.isFinite(load) || load < 0) return 'unknown';
  if (load === 0) return 'free';
  if (load < 50) return 'low';
  if (load < 80) return 'medium';
  if (load < 100) return 'high';
  return load === 100 ? 'full' : 'over';
}

// Concurrent interviews are normal unless a participant is double-booked.
export function conflictingIds(meetings) {
  const ids = new Set();
  const busy = new Map();
  const scheduled = meetings
    .filter((m) => !m.status || m.status === 'scheduled')
    .sort((a, b) => Date.parse(a.meeting) - Date.parse(b.meeting));
  for (const m of scheduled) {
    const start = Date.parse(m.meeting);
    const end = start + (m.duration || 60) * 60000;
    const participants = new Set([m.app || m.id, ...(m.panel || []).map((p) => p.user_id)]);
    for (const participant of participants) {
      if (!participant) continue;
      const last = busy.get(participant);
      if (last && last.end > start) {
        ids.add(m.id);
        ids.add(last.id);
      }
      if (!last || end > last.end) busy.set(participant, { end, id: m.id });
    }
  }
  return ids;
}
