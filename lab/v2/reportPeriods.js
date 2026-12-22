// C14. A revision stores immutable per-request numbers. Access is evaluated on each read.
export function closeMonth(db, access, month, reason, today) {
  if (
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    month >= today.slice(0, 7) ||
    !reason?.trim() ||
    !access.has('cpo') ||
    !db.jobs.every((j) => access.includesJob(j) && access.forJob(j).has('cpo'))
  )
    throw Error('Access denied.');
  const rows = [];
  for (const j of db.jobs) {
    const record = j.approvalRecord || j.conditionalApproval?.decision || j.finalDecision;
    if (!record?.at || !record.count) continue;
    const day = new Date(record.at);
    if (day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0') !== month) continue;
    rows.push({
      id: j.id,
      client: j.client,
      project: j.project,
      unit: db.organization?.[j.client]?.unit,
      approvalRecord: {
        at: record.at,
        count: record.count,
        kinds: Array.from(
          { length: record.count },
          (_, i) => record.kinds?.[i] ?? j.seatPlan?.[i]?.kind ?? j.kind ?? 'unknown',
        ),
      },
    });
  }
  const periods = (db.reportPeriods ??= []);
  periods.push({
    month,
    reason: reason.trim(),
    by: access.identity,
    day: today,
    version: 1 + periods.filter((r) => r.month === month).length,
    rows,
  });
}
