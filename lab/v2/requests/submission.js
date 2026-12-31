import { roster } from '../recruiting.js';
import { MD_PER_MM } from './matching.js';
import { historyEntry } from '../evaluation.js';
import { submitHM } from './IntakePanel.jsx';
import { regions } from '../Intake.jsx';
import { matches } from '../workflow.js';
import { managers } from './parse.js';

export function initialValues(d, j) {
  const ta = j.gate === 'TA Manager',
    revised = ta && j.history?.at(-1)?.role === 'Hiring Manager';
  const staff = matches(d.db, j),
    pool = d.talentMatches(j);
  const selected = ((revised ? j.hmInternal : j.selected) || j.hmInternal || [])
    .filter((id) => !ta || staff.some((p) => p.id === id))
    .slice(0, j.qty);
  const talentIds = ((revised ? j.hmTalent : j.talentIds) || j.hmTalent || [])
    .filter((id) => !ta || pool.some((p) => p.id === id))
    .slice(0, j.qty - selected.length);
  const owner = (ta && j.taDraft ? j.taDraft.owner : j.owner) || '';
  let funded = j.funded || j.qty;
  if (j.gate === 'CEO') while (funded > 1 && j.rejectedPlans?.[funded]) funded--;
  return {
    ...j,
    requiredPct:j.requiredPct??100, staffing:j.staffing||(+j.qty>1?'Flexible':''),
    skills: j.skills.join(', '),
    bonus: (j.bonus || []).join(', '),
    levels: {
      ...Object.fromEntries(Object.entries(j.bonusCriteria || {}).map(([s, r]) => [s, r.level])),
      ...j.minimum,
    },
    experience: {
      ...Object.fromEntries(Object.entries(j.bonusCriteria || {}).map(([s, r]) => [s, r.years])),
      ...Object.fromEntries(j.skills.map((s, i) => [s, j['years' + i] || ''])),
    },
    inputRate: j.inputRate ?? j.hmRate ?? '',
    currency: j.currency || 'USD',
    unit: j.unit || 'Month',
    // System values: kept as saved on the request, taken from settings for a new one.
    daysPerMonth: +j.daysPerMonth || +d.db?.rules?.days || MD_PER_MM,
    fx: j.fx ?? d.db?.rules?.fx ?? '',
    am: j.am ?? managers[j.client] ?? '',
    priority: j.priority || 'Medium',
    kind: j.kind || 'new',
    hmInternal: [
      ...(j.hmInternal || []),
      ...(j.gate === 'Hiring Manager'
        ? (j.suggestions || []).filter((r) => r.internal === true).map((r) => r.id)
        : []),
    ],
    hmTalent: [
      ...(j.hmTalent || []),
      ...(j.gate === 'Hiring Manager'
        ? (j.suggestions || []).filter((r) => r.internal === false).map((r) => r.id)
        : []),
    ],
    reviewed: false,
    purpose: j.purpose || '',
    reason: j.benchReason || '',
    selected,
    talentIds,
    low: j.low ?? '',
    high: j.high ?? '',
    funded,
    // The approval screens no longer ask for a budget source: every request counts as budgeted.
    status: 'Budgeted',
    approvedLow: j.approvedLow ?? j.low ?? '',
    budget: j.budget ?? j.high ?? '',
    cost: j.cost ?? '',
    internalCost: j.internalCost ?? '',
    monthly: j.monthly ?? j.hmRate ?? '',
    cpoNote: j.cpoNote || '',
    escalate: !!j.escalate,
    ...(ta && j.taDraft
      ? {
          ...j.taDraft,
          selected: j.taDraft.selected.filter((id) => staff.some((p) => p.id === id)),
          talentIds: j.taDraft.talentIds.filter((id) => pool.some((p) => p.id === id)),
        }
      : {}),
    owner: ta && !roster(d.db, j).includes(owner) ? '' : owner,
  };
}

export function saveIntake(db, row, v, t, d, creating) {
  if (!creating && row.requesterId !== d.access.identity) throw Error('Access denied.');
  const actor = d.access.user?.name || d.role;
  const data = { id: row.id };
  for (const k of [
    'client',
    'city',
    'priority',
    'kind',
    'customerApprovalRequired','dispute','vacancy','commercialStatus','backfillCount','vacancyReason','leaveDate','languageScale','languageLevel','languageUse','certificate','costCenter','investmentOwner','investmentBudget','planRef','planSeats','planStatus','reviewDate','pricingModel','contractValue',
    'title','rounds',
    'grade',
    'qty','staffing','requiredPct','minPeople',
    'due',
    'demandType',
    'contract',
    'purpose',
    'endDate',
    'months',
    'contractRef',
    'projectStart',
    'projectEnd',
    'billingStart',
    'billingEnd',
    'allocationMonths',
    'hmId',
    'matchingVersion',
    'suggestions',
    'currency',
    'unit',
    'fx',
    'daysPerMonth',
    'skills',
    'bonus',
    'levels',
    'experience',
    'hmInternal',
    'hmTalent',
    'hmReason',
    'external',
    'description',
    'responsibilities',
    'requirements',
    'preferred',
    'benefits',
    'am',
    'attachment',
    'inputRate',
  ])
    if (v[k] !== undefined) data[k] = v[k];
  const updated = { id: row.id, gate: row.gate };
  submitHM(db, updated, data, t);
  if (
    updated.hmInternal.length !== data.hmInternal.length ||
    updated.hmTalent.length !== data.hmTalent.length
  )
    throw Error(
      t(
        'Nhân sự phù hợp đã thay đổi. Hãy chọn lại.',
        'Availability changed. Review your selections.',
      ),
    );

  for (const k of [
    'selected',
    'talentIds',
    'checked',
    'levels',
    'experience',
    'reviewed',
    'history',
  ])
    delete updated[k];
  updated.contractProposal.by=d.access.identity;
  updated.skills.forEach((s, i) => {
    updated['years' + i] = String(v.experience?.[s] || '');
  });
  if (!creating && (row.monthly ?? null) !== (row.hmRate ?? null)) updated.monthly = row.monthly;
  Object.assign(updated, {
    region: regions[v.city],
    inputRate: +v.inputRate || null,
    workflow: true,
    requestedBy: d.role,
    requesterName: actor,
    hmConfirmed: !creating,
    specVersion: (row.specVersion||0)+1,
  });
  if (creating)
    Object.assign(updated, { filled: 0, funded: 0, owner: null, requesterId: d.access.identity });
  updated.history = [
    ...(row.history || []),
    historyEntry(row, { ...row, ...updated }, d.role, actor),
  ];
  Object.assign(row,updated,{conditionalApproval:null,deliveryConfirmed:null,proposedCount:null});
}
