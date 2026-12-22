// Finance imports one approved monthly total per staffing request. Corrections append a revision.
export function recordActuals(db, a, values, today) {
  const j = db.jobs.find((x) => x.id === values.job);
  const { month } = values;
  const ref = values.reference?.trim();
  if (
    !j ||
    !a.includesJob(j) ||
    !a.forJob(j).can('reconcile') ||
    !['Approved', 'Paused', 'Cancellation Pending', 'Cancelled'].includes(j.gate)
  )
    throw Error('Access denied.');
  const fields = ['plannedHours', 'hours', 'overtime', 'plannedCost', 'actualCost'];
  if (
    !ref ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    month > today.slice(0, 7) ||
    fields.some(
      (k) =>
        values[k] == null ||
        !String(values[k]).trim() ||
        !Number.isFinite(+values[k]) ||
        +values[k] < 0,
    )
  )
    throw Error('Check the budget.');
  const row = {
    job: j.id,
    month,
    reference: ref,
    by: a.identity,
    day: today,
    ...Object.fromEntries(fields.map((k) => [k, +values[k]])),
  };
  if (db.actuals?.some((x) => x.job === j.id && x.month === month && x.reference === ref))
    throw Error('Record changed or unavailable. Refresh and review.');
  (db.actuals ??= []).push(row);
}
export function reconciliation(rows) {
  const entries = new Map();
  for (const x of rows) entries.set(JSON.stringify([x.job, x.month]), x);
  return [...entries.values()].map((x) => ({
    ...x,
    hourVariance: x.hours + x.overtime - x.plannedHours,
    costVariance: x.actualCost - x.plannedCost,
  }));
}
