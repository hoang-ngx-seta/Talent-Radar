import {resolveIdentity} from './identityReview.js';
import {hiringBlocked,requestControl} from './requestControls.js';
import {recall} from './recall.js';
import {cancellation} from './cancellation.js';
import {roundDays,creditRound} from './roundCredit.js';
import {transferApplications} from './recruiting.js';
import {decisionOwner,projectJob,confirmRequest} from './projectScope.js';
import {profileCommand,hiddenReason,defaults} from './profilePolicy.js';
import {applyJoining} from './joining.js';
import {feedback,endorse,answer} from './staffingReview.js';
import {closeMonth} from './reportPeriods.js';
import { recordActuals } from './actuals.js';
import { answerQuestion, decideExtension } from './workflow.js';
import { matchingError } from './matchingRules.js';
import { recordProject, scopedHistory } from './projectHistory.js';
import { transfers } from './ta.js';
import { defaultTargets } from './recruiting.js';
import { jobFields, reviewContent } from './amendments.js';
import { requestApproval, scenario, talent } from './decision.js';
import { freeSources, terms } from './seats.js';
import { completeHandoff, pendingContract, matchable, approvedUnsigned, setWeights, rateChangePending } from './candidateFlow.js';
import { reopenOffer, checkOtherOffers, samePerson, closed, moveCapacity, reviewMove, settleOffer, receiveHire, date, gap, roles, scoped } from './model.js';
export const ids = [
  'ceo',
  'cpo',
  'ta_manager',
  'recruiter',
  'hiring_manager',
  'super_admin',
  'member',
];
export const areas = {
  demand: 'Business demand',
  positions: 'Positions',
  bench: 'Bench',
  allocation: 'Allocation',
  skills: 'Skills matrix',
  mobility: 'Internal mobility',
  candidates: 'Candidates',
  interviews: 'Interviews',
  offers: 'Offers',
  onboarding: 'Onboarding',
  talent: 'Talent pool',
  approvals: 'Approvals',
};
export const verbs = {
  create: 'New demand',
  plan: 'Manage positions',
  assign: 'New allocation',
  manage: 'Manage applications',
  schedule: 'Schedule interview',
  feedback: 'Interview feedback',
  verify: 'Verify skills',
  verifyProject: 'Verify project history',
  approveOffer: 'Approve offer',
  onboard: 'Complete onboarding',
  endorse: 'Endorse transfer',
  delivery: 'Resolve delivery conflict',
  commercial: 'Confirm commercial change',
  reconcile: 'Reconcile billing',
  transfer: 'Approve transfer',
  ta: 'Review staffing request',
  budget: 'Review budget',
  exception: 'Review exception',
};
export const fields = {
  rate: 'Client rate',
  budget: 'Maximum offer salary',
  margin: 'Gross margin',
  salary: 'Current salary',
  expected: 'Expected salary',
  contact: 'Contact details',
  offer: 'Proposed salary',
};
export const scopes = {
  default: 'Role defaults',
  all: 'Company',
  unit: 'Business unit',
  department: 'Department',
  account: 'Account',
  project: 'Project',
  assigned: 'Assigned records',
  self: 'Self only',
};
const standard = (id, i) => {
  const member = id === 'member',
    hm = id === 'hiring_manager',
    rec = id === 'recruiter',
    ta = id === 'ta_manager',
    hr = id === 'cpo',
    ceo = id === 'ceo';
  const recruit = ta || rec;
  const pages = Object.keys(areas).filter((p) =>
    member
      ? ['candidates', 'interviews', 'skills', 'allocation', 'mobility'].includes(p)
      : p === 'approvals'
        ? !(rec || hm)
        : !hm || !['offers', 'talent'].includes(p),
  );
  const actions = {
    create: recruit || hr || hm,
    plan: ta || hr || rec,
    assign: ta || hr,
    manage: recruit,
    schedule: recruit,
    feedback: member || recruit || hm,
    verify: hm,
    verifyProject: hm,
    approveOffer: hr || ceo,
    onboard: ta, delivery: ceo, commercial: hr || ceo, reconcile: hr,
    endorse: hm,
    transfer: hr,
    ta,
    budget: hr,
    exception: ceo,
  };
  return {
    id,
    name: roles[i],
    builtin: true,
    permissions: [...pages, ...Object.keys(actions).filter((k) => actions[k])],
    fields: {
      // Project grants are checked separately for the hiring manager.
      rate: hr ? 2 : ceo ? 1 : 0,
      // The approved range is projected separately from budget and cost.
      budget: hr ? 2 : ceo ? 1 : 0,
      margin: hr || ceo ? 1 : 0,
      salary: hr ? 2 : ceo ? 1 : 0,
      expected: ta || rec ? 2 : hr || ceo ? 1 : 0,
      contact: ta || rec ? 2 : hr || ceo ? 1 : 0,
      offer: ta || rec ? 2 : hr || ceo ? 1 : 0,
    },
  };
};
export function roleList(db) {
  return ids.map((id,i) => {
    const base = standard(id,i);
    const saved = db.accessRoles?.find(r => r.id === id);
    return saved ? {...saved, name:base.name, builtin:true} : base;
  });
}
export const users = (db) =>
  (db.directory || []).map((u, i) => ({
    ...u,
    id: u.id || `legacy-${i}`,
    roles: u.roles || [ids[roles.indexOf(u.role)]],
    scope: u.scope || 'default',
    values: u.values || [],
  }));
const clean = (s) =>
  String(s || '')
    .trim()
    .toLowerCase();
// A reason is recorded when the administrator role gains any money field, and when an
// existing role is given sight of the gross margin.
export const needsReason = (prev, current) =>
  (!!prev && (current?.fields?.margin || 0) > (prev.fields?.margin || 0)) ||
  (current?.id === 'super_admin' &&
    Object.keys(fields).some((k) => (current.fields?.[k] || 0) > (prev?.fields?.[k] || 0)));
export function changeAccess(db, actor, op) {
  const list = roleList(db),
    directory = users(db);
  if (
    actor !== 'super_admin' &&
    !directory.some(
      (u) =>
        u.id === actor &&
        u.roles.includes('super_admin') &&
        !u.disabled &&
        ['default', 'all'].includes(u.scope),
    )
  )
    throw Error('Access denied.');
  const id = op.id,
    kind = op.kind,
    name = op.name?.trim();
  if (!id || !['user', 'role', 'remove', 'matrix', 'org'].includes(kind))
    throw Error('Access denied.');
  const existing = list.find((r) => r.id === id);
  let before = existing,
    after;
  const validRole = (r) => {
    if (
      !r.name?.trim() ||
      !Array.isArray(r.permissions) ||
      r.permissions.some((p) => !Object.hasOwn(areas, p) && !Object.hasOwn(verbs, p))
    )
      throw Error('Invalid permissions');
    for (const [key, n] of Object.entries(r.fields || {}))
      if (!Object.hasOwn(fields, key) || ![0, 1, 2].includes(n) || (key === 'margin' && n > 1))
        throw Error('Invalid permissions');
    if (
      needsReason(
        list.find((item) => item.id === r.id),
        r,
      ) &&
      !op.reason?.trim()
    )
      throw Error('Enter the reason for granting this access.');
    return {
      id: r.id,
      name: r.name.trim(),
      builtin: ids.includes(r.id),
      permissions: [...new Set(r.permissions)],
      fields: { ...r.fields },
    };
  };
  if (kind === 'org') {
    before = db.organization || {};
    after = op.organization;
    db.organization = after;
  } else if (kind === 'matrix') {
    before = list;
    after = list.map((r) => {
      const changed = op.rows.find((x) => x.id === r.id);
      return changed
        ? validRole({ ...r, permissions: changed.permissions, fields: changed.fields })
        : r;
    });
    db.accessRoles = after;
    const diffs = after.filter((r, i) => changed(r, list[i]));
    before = list.filter((r) => diffs.some((d) => d.id === r.id));
    after = diffs;
  } else if (kind === 'user') {
    before = directory.find((u) => u.id === id);
    if (
      existing ||
      !name ||
      !clean(op.email) ||
      !op.roles?.length ||
      op.roles.some((k) => !list.some((r) => r.id === k)) ||
      !Object.hasOwn(scopes, op.scope)
    )
      throw Error('Choose at least one role and a valid scope.');
    if (directory.some((u) => u.id !== id && clean(u.email) === clean(op.email)))
      throw Error('Email already registered.');
    if (['account', 'project', 'unit', 'department'].includes(op.scope) && !op.values?.length)
      throw Error('Select at least one scope value.');
    if (op.scope === 'self' && !db.people.some((p) => p.id === op.person && !p.inactive))
      throw Error('Choose an employee profile.');
    if (op.roles.includes('super_admin') && !['default', 'all'].includes(op.scope))
      throw Error('Administration requires company scope.');
    // Never leave the directory without someone who can manage access.
    const admins = directory.filter((u) => u.roles.includes('super_admin') && !u.disabled);
    if (
      admins.length === 1 &&
      admins[0].id === id &&
      (op.disabled || !op.roles.includes('super_admin'))
    )
      throw Error('Keep at least one active administrator.');
    after = {
      id,
      name,
      email: clean(op.email),
      roles: [...new Set(op.roles)],
      roleProjects: structuredClone(op.roleProjects || {}), rateProjects: [...(op.rateProjects || [])],
      role: list.find((r) => r.id === op.roles[0]).name,
      scope: op.scope,
      values: op.values || [],
      disabled: !!op.disabled,
      person: op.person || '',
    };
    db.directory = [...directory.filter((u) => u.id !== id), after];
  } else if (kind === 'remove') {
    if (!existing || existing.builtin || directory.some((u) => u.roles.includes(id)))
      throw Error('This role is protected or assigned.');
    db.accessRoles = list.filter((r) => r.id !== id);
  } else {
    if (
      !existing || !name ||
      directory.some((u) => u.id === id) ||
      list.some((r) => r.id !== id && clean(r.name) === clean(name)) ||
      (existing?.builtin && existing.name !== name)
    )
      throw Error('Choose a unique role name.');
    after = validRole({ ...op, name });
    db.accessRoles = [...list.filter((r) => r.id !== id), after];
  }
  db.accessHistory ??= [];
  db.accessHistory.unshift({
    id: crypto.randomUUID(),
    at: Date.now(),
    reason: op.reason?.trim(),
    actor: directory.find((u) => u.id === actor)?.name || 'Super Admin',
    kind,
    subject: after?.name || before?.name || id,
    before,
    after,
  });
}
const strip = (obj, keys) => {
  for (const k of keys) delete obj[k];
};
// CPO may submit a new profile without gaining edit rights on existing contacts.
export const canCreateCandidate = a => a.can('candidates') && (
  (a.can('manage') && a.field('contact') === 2) ||
  (a.has('cpo') && a.field('contact') > 0)
);

export function policyFor(db, identity) {
  const list = roleList(db),
    user =
      users(db).find((u) => u.id === identity) ||
      (identity === 'sample-mai' && !users(db).some((u) => u.name === 'Mai Tran')
        ? { id: identity, name: 'Mai Tran', roles: ['recruiter'], scope: 'default' }
        : undefined);
  const assigned = list.filter(
    (r) => !user?.disabled && (user ? user.roles.includes(r.id) : r.id === identity),
  );
  const has = (id) => assigned.some((r) => r.id === id);
  const can = (k) =>
    k === 'overview' ||
    (k === 'settings' ? has('super_admin') : assigned.some((r) => r.permissions.includes(k)));
  const field = (k) => Math.max(0, ...assigned.map((r) => r.fields[k] || 0));
  const activeRoles = assigned.filter((r) => r.permissions.some((p) => Object.hasOwn(areas, p)));
  const role = activeRoles[0]?.name || assigned[0]?.name || 'No access';
  const scope = user?.scope || 'default',
    values = user?.values || [],
    person = user?.person || (!user ? 'p0' : '');
  const org = (j) => db.organization?.[j.client] || {};
  const jobAreas = [
    'demand',
    'positions',
    'approvals',
    'candidates',
    'offers',
    'talent',
    'onboarding',
    'interviews',
    'mobility',
    'allocation',
  ];
  // A recruiter keeps seeing a request they sent in until it is approved.
  const submittedOpen = (j) =>
    j.submittedBy === identity && ['Hiring Manager', 'TA Manager', 'CPO', 'CEO'].includes(j.gate);
  const roleCovers = (r, j) => {
    if (r.id === 'hiring_manager')
      return (
        j.requesterId === identity || j.client === 'Aeris' || db.grants?.[j.client] === 'Granted'
      );
    if (r.id === 'recruiter')
      return (
        j.owner === (user?.name || 'Linh Pham') ||
        (Array.isArray(j.support) && j.support.includes(user?.name || 'Linh Pham')) ||
        db.candidates.some((c) => c.job === j.id && c.owner === (user?.name || 'Linh Pham')) ||
        submittedOpen(j)
      );
    if (r.id === 'member')
      return (
        db.candidates.some((c) => c.job === j.id && panel(c)) ||
        db.moves.some((m) => m.job === j.id && m.pid === person)
      );
    return true;
  };
  // An action and its field grants must come from assignments valid on this project.
  const projectRoles = (j) =>
    assigned.filter((r) => {
      const projects = user?.roleProjects?.[r.id];
      return !projects?.length || projects.includes(j?.project || j?.client);
    });
  const forJob = (j) => {
    const grants = projectRoles(j);
    return {
      has: (id) => grants.some((r) => r.id === id),
      can: (key) => grants.some((r) => r.permissions.includes(key)),
      field: (key) => Math.max(0, ...grants.map((r) => key==='rate' && r.id==='hiring_manager' ? Number(!!user?.rateProjects?.includes(j?.project || j?.client)) : r.fields[key] || 0)),
    };
  };
  const includesJob = (j) => {
    if (!projectRoles(j).some((r) => jobAreas.some((k) => r.permissions.includes(k)))) return false;
    if (!assigned.length) return false;
    if (assigned.length === 1 && has('recruiter')) {
      if (submittedOpen(j)) return true;
      if (!roleCovers(assigned[0], j)) return false;
    }
    if (scope === 'all') return true;
    if (scope === 'account') return values.includes(j.client);
    if (scope === 'project') return values.includes(j.project || j.client);
    if (scope === 'department' || scope === 'unit')
      return values.includes(org(j)[scope] || j[scope] || j.plans?.vi?.[scope]);
    if (scope === 'assigned')
      return j.owner === user.name || j.requesterId === identity || j.am === user.name;
    if (scope === 'self')
      return j.requesterId === identity || db.candidates.some((c) => c.job === j.id && panel(c));
    return projectRoles(j).some(
      (r) => jobAreas.some((k) => r.permissions.includes(k)) && roleCovers(r, j),
    );
  };
  const panel = (c) =>
    !!person &&
    [c, ...(c.previousMeetings || [])].some((x) => x.panel?.some((p) => p.user_id === person));
  const defaults =
    scope === 'default'
      ? activeRoles
          .filter((r) =>
            ['skills', 'allocation', 'bench', 'demand', 'approvals', 'mobility', 'interviews'].some(
              (p) => r.permissions.includes(p),
            ),
          )
          .map((r) => scoped(db, r.name))
      : [];
  const member = activeRoles.length === 1 && activeRoles[0].id === 'member';
  const panelOnly =
    member ||
    scope === 'self' ||
    (scope === 'default' &&
      has('member') &&
      !activeRoles.some(
        (r) =>
          r.id !== 'member' &&
          ['candidates', 'interviews', 'offers', 'onboarding', 'talent'].some((p) =>
            r.permissions.includes(p),
          ),
      ));
  const jobRead = jobAreas.some(can);
  const rawJobs = jobRead ? db.jobs.filter(includesJob) : [];
  const openings =
    member && scope === 'default' && can('mobility')
      ? db.jobs
          .filter((j) => j.gate === 'Approved')
          .map((j) => ({
            id: j.id,
            client: j.client,
            title: j.title,
            skills: j.skills,
            minimum: j.minimum,
            qty: j.qty,
            filled: j.filled,
            gate: j.gate,
            due: j.due,
            plans: Object.fromEntries(
              Object.entries(j.plans || {}).map(([lang, p]) => [
                lang,
                {
                  visibility: p.visibility,
                  requirements: p.requirements,
                  benefits: p.benefits,
                  schedule: p.schedule,
                  location: p.location,
                  publicSalary: p.publicSalary,
                  salary: p.publicSalary ? p.salary : undefined,
                },
              ]),
            ),
          }))
      : null;
  const jobs = structuredClone(rawJobs);
  for (const j of jobs) {
    const { can, field, has } = forJob(j);
    if(!field('budget')) strip(j,['bonusLimit','financialEvidence','transfers','savingsUsed','delegation','directMargin','chargeLimits']);
    if (!can('budget') && !can('exception'))
      strip(j, [
        'pipelineApproval',
        'policySnapshot',
        'finalDecision',
        'recommendation',
        'salaryLimit',
        'contingency',
        'raisedCaps',
        'marketSnapshot',
        'marketReference',
        'investmentBudget','contractValue',
      ]);
    if (!can('budget') && !can('exception') && j.conditionalApproval)
      j.conditionalApproval = { respondBy: j.conditionalApproval.respondBy };
    if (!can('ta') || !can('approvals') || !field('offer')) strip(j, ['taDraft', 'taAccepted']);
    if (!field('offer') || (!can('ta') && !can('budget') && !can('exception'))) delete j.poolPay;
    if (
      !can('ta') &&
      !can('budget') &&
      !can('exception') &&
      !(j.gate === 'Approved' && can('manage'))
    )
      delete j.scout;
    if (field('margin') && j.monthly > 0 && j.cost > 0) j.visibleMargin = scenario(j).margin;
    if (
      !j.sources &&
      j.gate === 'Approved' &&
      j.approvedLow &&
      j.budget &&
      field('offer') &&
      field('budget')
    )
      j.offerBands = [{ low: j.approvedLow, high: j.budget }];
    if (j.sources && field('offer') && field('budget'))
      j.offerBands = Object.keys(j.sources)
        .map(Number)
        .filter((k) => j.sources[k] !== 'internal' && !j.closedSeats?.includes(k))
        .map((k) => ({ seat: k, low: terms(j, k).low, high: terms(j, k).high }));
    if (
      j.gate === 'Approved' &&
      can('talent') &&
      can('manage') &&
      can('candidates') &&
      field('contact') === 2
    ) {
      j.followUp = talent(db, j)
        .filter(
          (c) =>
            j.changeSource?.from !== c.id &&
            j.talentIds?.includes(c.id) &&
            freeSources(j, c.id).length &&
            !db.candidates.some(
              (x) =>
                x.job === j.id &&
                x.poolOrigin === c.id &&
                !x.pool &&
                !['Rejected', 'Withdrawn', 'OfferDeclined'].includes(x.stage),
            ),
        )
        .map(({ id, name, skills }) => ({ id, name, skills }));
    }
    if (!field('margin') || !field('rate') || !field('budget') || !field('offer')) {
      for (const e of j.history || []) delete e.changes;
      strip(j, ['internalCost', 'envelope', 'costRows', 'overhead', 'targetGM']);
      for (const h of j.history || []) if (h.financeNote) delete h.financeNote;
    }
    if (!field('margin') || !field('rate')) {
      if (j.amendment) j.amendment = { gate: j.amendment.gate, rate: rateChangePending(j) };
      delete j.sourceChanges;
      if (j.changeSource) j.changeSource = { gate: j.changeSource.gate };
    }
    if (!field('rate')) {
      // Preserve the actual price only in the authorized view.
      strip(j, ['monthly']);
      strip(j, ['hmRate', 'inputRate', 'fx']);
    }
    // The approver's note discusses margin, so it follows the margin permission.
    if (!field('rate') || !field('margin')) strip(j, ['cpoNote']);
    if(approvedUnsigned(rawJobs.find(x=>x.id===j.id))) j.allowUnsigned=true;
    const approvedBands = field('offer') && (can('ta') || (has('recruiter') && roleCovers({id:'recruiter'},j))) &&
      ['CEO','Approved'].includes(j.gate) && (j.recommendation || j.gate==='Approved' || rawJobs.find(x=>x.id===j.id)?.recommendation);
    if (!field('budget')) {
      strip(j, [
        'budget',
        'approvedLow',
        'offerBands',
        'envelope',
        'costRows',
        'overhead',
        'targetGM',
        'cost',
        'internalCost',
        'salaryCeiling',
        'rateChange',
        'exceptions',
      ]);
      for (const e of j.history || []) {
        delete e.changes;
        delete e.financeNote;
      }
    }
    if (approvedBands) {
      const source=rawJobs.find(x=>x.id===j.id);
      j.offerBands=Object.keys(source.sources || {1:'external'}).filter(k=>source.sources?.[k]!=='internal'&&!source.closedSeats?.includes(+k))
        .map(k=>({seat:+k,low:terms(source,+k).low,high:terms(source,+k).high})).filter(x=>x.high>0);
    }
    if (!field('margin')) delete j.exceptions;
    if (!field('budget') || !field('margin')) delete j.cpoNote;
    if (!field('offer')) delete j.approvedLow;
    if (!field('margin') || !field('rate')) strip(j, ['cost']);
    if (!field('margin') && !field('budget')) delete j.exceptions;
    if (has('recruiter') && !has('ta_manager') && !field('rate')) {
      delete j.status;
      if (!['Approved', 'Paused'].includes(j.gate))
        strip(j, ['high', 'low', 'budget', 'approvedLow']);
    }
    if (!field('budget')) {strip(j, ['budget', 'status']); if(j.approvalRecord)delete j.approvalRecord.budget; if(j.allocation)delete j.allocation.budget;}
    if (!field('offer')) {
      strip(j, ['high', 'low', 'salary']);
      for (const p of Object.values(j.plans || {})) delete p.salary;
    }
  }
  const hasJob = (id) => jobs.some((j) => j.id === id);
  const hiringRoles = activeRoles.filter((r) =>
    ['candidates', 'interviews', 'offers', 'talent', 'onboarding'].some((p) =>
      r.permissions.includes(p),
    ),
  );
  const canReadCandidate = (c) =>
    projectRoles(rawJobs.find((j) => j.id === c.job)).some((r) => hiringRoles.includes(r)) &&
    (scope !== 'default' ||
      hiringRoles.some((r) => {
        if (r.id==='member') return panel(c);
        const j = rawJobs.find((item) => item.id === c.job);
        if (
          r.id === 'recruiter' &&
          j &&
          j.owner !== (user?.name || 'Linh Pham') &&
          !j.support?.includes(user?.name || 'Linh Pham')
        )
          return c.owner === (user?.name || 'Linh Pham');
        return j && projectRoles(j).includes(r) && roleCovers(r, j);
      }));
  const candidates = structuredClone(
    db.candidates.filter(
      (c) =>
        !hiddenReason(c,db.profilePolicy) &&
        // No position yet: recruiting works the profile, and interviewers see who they meet.
        (c.job
          ? hasJob(c.job) && canReadCandidate(c)
          : (has('cpo') && c.createdBy === identity && can('candidates')) || (can('manage') && (can('candidates') || (can('talent') && c.pool))) || panel(c)) &&
        (can('candidates') ||
          (can('interviews') && c.meeting) ||
          (can('talent') && c.pool) ||
          (can('offers') && ['Offer', 'Hired'].includes(c.stage)) ||
          (can('onboarding') && c.stage === 'Hired')) &&
        (c.consent !== 'Pending' || can('manage')) &&
        (!panelOnly || panel(c)),
    ),
  );
  for (const c of candidates) {
    const { field, can } = forJob(rawJobs.find((j) => j.id === c.job));
    if(!matchable(c) || !field('contact')) delete c.scoreHistory;
    if (!matchable(c)) strip(c, ['fit', 'cvText', 'cv','cvVersions']);
    if (!can('manage')) strip(c,['transferRequest','transferReviews','ownerHistory','profileHistory','firstContact','erasureReview','profileRequest','blacklist']);
    if (!field('contact')) delete c.cvText;
    if (
      !can('onboard') &&
      !can('reconcile') &&
      !can('commercial') &&
      !can('endorse') &&
      !can('manage')
    )
      delete c.handoff;
    if (!can('manage') || !can('candidates')) delete c.screen;
    if (!field('contact'))
      strip(c, [
        'email',
        'phone',
        'contacts',
        'birthday',
        'cv',
        'cvVersions',
        'receipt',
        'referrer',
        'extraNote',
        'address',
      ]);
    if (!field('contact')) {
      for (const m of [c, ...(c.previousMeetings || [])])
        if (m.invitation) strip(m.invitation, ['phone', 'email']);
    }
    if (!can('budget') && !forJob(rawJobs.find((j) => j.id === c.job)).has('ta_manager'))
      delete c.resolution;
    if (!field('expected')) strip(c, ['expected']);
    if (!can('interviews'))
      strip(c, [
        'meeting',
        'roomId',
        'link',
        'panel',
        'invitation',
        'cards',
        'previousMeetings',
        'feedback',
      ]);
    if(!field('offer')) strip(c,['deliveryHistory','recallHistory','reopenHistory']);
    if (!field('offer'))
      for (const offer of [c.offer, ...(c.versions || [])])
        if (offer) strip(offer, ['delivery','recall','revisionReason','reason','salary', 'bonus', 'letter', 'counter','authority','requestedHigh','charges','reference']);
    if (!field('margin') || !field('budget'))
      for (const offer of [c.offer, ...(c.versions || [])])
        if (offer) strip(offer, ['margin','dm', 'cap', 'limit','status','exception']);
  }
  const staffOnly =
    member ||
    (scope === 'default' &&
      has('member') &&
      !activeRoles.some(
        (r) =>
          r.id !== 'member' &&
          ['skills', 'allocation', 'bench', 'demand', 'approvals', 'mobility', 'interviews'].some(
            (p) => r.permissions.includes(p),
          ),
      ));
  const people = structuredClone(
    db.people.filter(
      (p) =>
        !p.inactive &&
        ['skills', 'allocation', 'bench', 'demand', 'approvals', 'mobility', 'interviews'].some(
          can,
        ) &&
        (scope === 'default'
          ? staffOnly
            ? p.id === person
            : defaults.some((s) => s.people.some((x) => x.id === p.id))
          : scope === 'all' ||
            p.id === person ||
            (scope !== 'self' &&
              (hasJob(p.job) ||
                p.assignments?.some((a) => hasJob(a.job)) ||
                (can('verifyProject') &&
                  [...(p.assignments || []), ...(p.allocationHistory || [])].some((a) =>
                    a.job ? hasJob(a.job) : jobs.some((j) => (j.project || j.client) === a.project),
                  )) ||
                jobs.some((j) => j.client === p.project)))),
    ),
  );
  const fullHistory =
    scope === 'all' ||
    (scope === 'default' && ['ta_manager', 'super_admin', 'cpo', 'ceo'].some(has));
  for (const p of people) {
    const self = p.id === person && (member || !!user?.person);
    if (p.projectEvents)
      p.projectEvents = scopedHistory(p, jobs, fullHistory || self).projectEvents;
    const allowedJobs = rawJobs.filter(
      (j) => j.id === p.job || p.assignments?.some((a) => a.job === j.id),
    );
    const restricted = Object.keys(user?.roleProjects || {}).length;
    if (restricted && !allowedJobs.some((j) => forJob(j).field('contact')))
      strip(p, ['email', 'phone', 'work_email']);
    if (!field('salary') || (restricted && !allowedJobs.some((j) => forJob(j).field('salary'))))
      strip(p, ['salary', 'currentSalary', 'monthlyCost']);
    if (!field('contact')) strip(p, ['email', 'phone', 'work_email']);
    if (!self && !['all', 'default'].includes(scope)) {
      p.allocationHistory = p.allocationHistory?.filter((a) =>
        a.job ? hasJob(a.job) : jobs.some((j) => (j.project || j.client) === a.project),
      );
      const all = p.assignments || [];
      p.assignments = p.assignments?.filter(
        (a) => hasJob(a.job) || jobs.some((j) => (j.project || j.client) === a.project),
      );
      p.otherLoad = all
        .filter((a) => !p.assignments.includes(a))
        .map(({ start, end, pct }) => ({ start, end, pct }));
      if (!jobs.some((j) => j.client === p.project)) p.project = '';
    }
  }
  const moves = structuredClone(
    (db.moves || []).filter((m) => {
      const current = m.releaseManagers?.includes(identity);
      if (
        current &&
        m.receiver !== identity &&
        ['Receiving review', 'Member confirmation'].includes(m.state)
      )
        return false;
      return hasJob(m.job) && people.some((p) => p.id === m.pid);
    }),
  );
  // A handover request grants access to one decision, never to the other team's directory.
  const moveReviews = [];
  if (scope === 'default' && can('mobility') && can('endorse') && has('hiring_manager')) {
    for (const m of db.moves || []) {
      const release = m.state === 'Release review' && m.releaseManagers?.[0] === identity;
      const receive = m.state === 'Receiving review' && m.receiver === identity;
      if ((!release && !receive) || moves.some(x => x.id === m.id)) continue;
      const j = db.jobs.find(x => x.id === m.job);
      const p = db.people.find(x => x.id === m.pid && !x.inactive);
      if (!j || !p || (!release && !hasJob(j.id))) continue;
      if (user?.roleProjects?.hiring_manager?.length && !hasJob(j.id)) continue;
      moveReviews.push({
        id: m.id, job: m.job, pid: m.pid, state: m.state,
        receiver: receive ? identity : undefined, releaseManagers: release ? [identity] : [],
        requestedAt:m.requestedAt,responseBy:m.responseBy,note: m.note, history: [], free: moveCapacity(db, p, j).free,
        position: { title: j.title, client: j.client, requiredPct: j.requiredPct },
        worker: { name: p.name, project: release ? p.project : '' },
      });
    }
  }
  return {
    moveReviews,
    role,
    identity,
    fullHistory,
    user,
    assigned,
    member,
    has,
    can,
    field,
    includesJob,
    forJob,
    canAssess(p) {
      if (
        !p ||
        !has('hiring_manager') ||
        !can('verify') ||
        !can('skills') ||
        (user?.person || (member && person)) === p.id ||
        !people.some((x) => x.id === p.id)
      )
        return false;
      if (p.managerId === identity && !user?.roleProjects?.hiring_manager?.length) return true;
      return rawJobs.some(
        (j) =>
          forJob(j).has('hiring_manager') &&
          forJob(j).can('verify') &&
          (j.requesterId === identity ||
            (!j.requesterId && roleCovers({ id: 'hiring_manager' }, j))) &&
          (p.job === j.id ||
            p.assignments?.some(
              (x) =>
                x.job === j.id && (!x.start || x.start <= date()) && (!x.end || x.end >= date()),
            )),
      );
    },
    person,
    openings,
    data: {
      deletionQueue:can('settings')?db.candidates.filter(c=>!c.erased && c.erasureReview?.status!=='approved' &&
        (hiddenReason(c,db.profilePolicy)||c.erasureReview?.status==='pending')).map(c=>({
          id:c.id,reason:hiddenReason(c,db.profilePolicy)||c.erasureReview?.note,by:c.erasureReview?.by
        })):[],
      reportPeriods: (db.reportPeriods||[]).map(p=>({...p,rows:p.rows.filter(r=>{
        const j=rawJobs.find(j=>j.id===r.id);
        return j && ['ta','budget','exception'].some(k=>forJob(j).can(k));
      })})).filter(p=>p.rows.length || has('cpo')),
      actuals: (db.actuals || []).filter(
        (r) => hasJob(r.job) && forJob(rawJobs.find((j) => j.id === r.job)).can('reconcile'),
      ),
      market: (db.market || []).filter(
        (r) =>
          can('budget') || has('ta_manager') || can('ta') || (can('exception') && r.publishedBy),
      ),
      jobs,
      people,
      candidates,
      moves,
      releases: (db.releases || []).filter(
        (r) =>
          (can('ta') && can('approvals') && hasJob(r.job)) ||
          (has('hiring_manager') && can('demand') && r.manager === identity),
      ),
    },
  };
}
const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
export function assertWrite(db, next, a, { recruitmentOnly = false } = {}) {
  const check = (ok) => {
    if (!ok) throw Error('Access denied.');
  };
  check(a.assigned.length);
  if (recruitmentOnly) {
    const existing = new Set((db.moves || []).map(m => m.id));
    check((next.moves || []).every(m => existing.has(m.id)));
  }
  if(changed(db.profilePolicy,next.profilePolicy)) {
    check(a.can('settings') && Object.keys(defaults).every(k=>Number.isSafeInteger(next.profilePolicy?.[k]) && next.profilePolicy[k]>0 && next.profilePolicy[k]<=3650));
  }
  const weighted=next.jobs.find(j=>{
    const old=db.jobs.find(x=>x.id===j.id);
    return old && ['cvWeights','weightHistory','weightVersion','weightOwner','weightReason'].some(k=>changed(old[k],j[k]));
  });
  const profile=changed(db.profileEvent,next.profileEvent);
  if(changed(db.roundDays,next.roundDays)) check(a.can('settings') && Object.keys(roundDays).every(k=>
    Number.isSafeInteger(next.roundDays?.[k]) && next.roundDays[k]>0 && next.roundDays[k]<=3650));
  const identifying=changed(db.identityEvent,next.identityEvent);
  if(!identifying) check(!changed(db.identityReviews,next.identityReviews));
  const control=changed(db.controlEvent,next.controlEvent);
  const reopening=changed(db.reopenEvent,next.reopenEvent);
  const recalling=changed(db.recallEvent,next.recallEvent);
  const cancel=changed(db.cancelEvent,next.cancelEvent);
  const credit=changed(db.creditEvent,next.creditEvent);
  const transfer=changed(db.transferEvent,next.transferEvent);
  if(identifying || control || reopening || recalling || cancel || credit || transfer || weighted || profile || changed(db.joiningEvent,next.joiningEvent)) {
    const replay=structuredClone(db);
    if(identifying) resolveIdentity(replay,a,next.identityEvent);
    else if(control) requestControl(replay,a,next.controlEvent);
    else if(reopening) reopenOffer(replay,a,next.reopenEvent);
    else if(recalling) recall(replay,a,next.recallEvent);
    else if(cancel) cancellation(replay,a,next.cancelEvent);
    else if(credit) creditRound(replay,a,next.creditEvent);
    else if(transfer) transferApplications(replay,a,next.transferEvent);
    else if(weighted) setWeights(replay,a,weighted.id,{...weighted.cvWeights,reason:weighted.weightReason});
    else if(profile) profileCommand(replay,a,next.profileEvent);
    else applyJoining(replay,a,next.joiningEvent);
    for(const c of replay.candidates){
      const row=next.candidates.find(x=>x.id===c.id);
      if(row && changed(db.candidates.find(x=>x.id===c.id),c)){
        if(row.updatedAt!==undefined)c.updatedAt=row.updatedAt;
        if(row.activityAt!==undefined)c.activityAt=row.activityAt;
      }
    }
    check(!changed(replay,next));
    return;
  }
  // Audit rows are produced by journal after authorization, never by the client.
  check(!changed(db.decisions,next.decisions));
  for (const card of a.moveReviews || []) {
    const before = db.moves.find(m => m.id === card.id);
    const after = next.moves.find(m => m.id === card.id);
    if (!changed(before, after)) continue;
    const decision = after?.history?.at(-1);
    check(decision && ['release', 'receive', 'reject'].includes(decision.action));
    const copy = structuredClone(db);
    reviewMove(copy, card.id, 'Hiring Manager', decision.action, decision.reason, false, a.identity);
    const result = copy.moves.find(m => m.id === card.id);
    if (result.state === 'Release review' && Math.abs(result.responseBy - after.responseBy) < 1000)
      result.responseBy = after.responseBy;
    if(result.requestedAt && Math.abs(result.requestedAt-after.requestedAt)<1000)result.requestedAt=after.requestedAt;
    check(!changed(copy, next));
    return;
  }
  // A receiving HM can confirm a specific hire without access to the full employee record.
  // Only accept the exact changes produced by that transition, including the UI timestamps.
  const priorCandidates = new Map(db.candidates.map(c => [c.id, c]));
  const allocation = next.candidates.find(c =>
    c.handoff?.pm && !priorCandidates.get(c.id)?.handoff?.pm);
  if (allocation) {
    const old = priorCandidates.get(allocation.id);
    const job = db.jobs.find(j => j.id === old?.job);
    check(job && old?.stage === 'Hired' && old.handoff?.hr && a.includesJob(job) &&
      a.data.candidates.some(c => c.id === old.id));
    const grant = a.forJob(job);
    check(grant.has('hiring_manager') && grant.can('endorse'));
    const replay = structuredClone(db);
    completeHandoff(replay, old.id, 'pm', ['hiring_manager'], a.identity, allocation.handoff.pm);
    const expected = replay.candidates.find(c => c.id === old.id);
    for (const key of ['updatedAt', 'activityAt']) {
      if (allocation[key] !== undefined) expected[key] = allocation[key];
    }
    check(!changed(replay, next));
    return;
  }
  const receipt=next.candidates.find(c=>c.onboarding?.receivedBy && !db.candidates.find(x=>x.id===c.id)?.onboarding?.receivedBy);
  if(receipt){
    const replay=structuredClone(db);
    receiveHire(replay,receipt.id,a);
    for(const p of replay.people){
      const row=next.people.find(x=>x.id===p.id);
      if(row && !db.people.some(x=>x.id===p.id)) p.assignments[0].id=row.assignments[0].id;
      else if(row && p.id===receipt.workerId && p.assignments.length) p.assignments.at(-1).id=row.assignments.at(-1).id;
    }
    for (const c of replay.candidates){
      const row=next.candidates.find(x=>x.id===c.id);
      if(row && changed(db.candidates.find(x=>x.id===c.id),c)){
        if(row.updatedAt!==undefined)c.updatedAt=row.updatedAt;
        if(row.activityAt!==undefined)c.activityAt=row.activityAt;
      }
    }
    check(!changed(replay,next));
    return;
  }
  for (const key of [
    'accessRoles',
    'directory',
    'organization',
    'accessHistory',
    'rules',
    'catalog',
  ])
    if (changed(db[key], next[key])) check(a.can('settings'));
  if(changed(db.reportPeriods,next.reportPeriods)){
    const replay=structuredClone(db),period=next.reportPeriods?.at(-1);
    closeMonth(replay,a,period?.month,period?.reason,date());
    check(!changed(replay,next));
    return;
  }
  if (changed(db.actuals, next.actuals)) {
    const expected = structuredClone(db);
    recordActuals(expected, a, next.actuals?.at(-1) || {}, date());
    check(!changed(expected.actuals, next.actuals));
  }
  if (changed(db.marketSources, next.marketSources)) check(a.can('budget'));
  if (changed(db.market, next.market)) {
    const old = db.market || [],
      rows = next.market || [];
    if (rows.length > old.length) {
      check(
        rows.length - old.length <= 500 &&
          !changed(old, rows.slice(0, old.length)) &&
          new Set(rows.map((r) => r.id)).size === rows.length,
      );
      for (const r of rows.slice(old.length)) {
        check(
          (a.can('ta') || a.has('ta_manager')) &&
            r.title?.trim() &&
            r.grade?.trim() &&
            r.city?.trim() &&
            r.survey &&
            r.survey <= date() &&
            Number.isInteger(r.n) &&
            Number.isFinite(r.high) &&
            r.by === a.identity &&
            !r.publishedBy &&
            db.marketSources?.includes(r.source) &&
            r.n >= 3 &&
            r.low > 0 &&
            r.low <= r.median &&
            r.median <= r.high,
        );
      }
    } else {
      check(a.has('cpo') && rows.length === old.length);
      rows.forEach((r, i) => {
        const prior = old[i];
        if (changed(r, prior))
          check(
            !prior.publishedBy &&
              prior.by !== a.identity &&
              r.publishedBy === a.identity &&
              !changed(r, { ...prior, publishedBy: a.identity, publishedAt: r.publishedAt }),
          );
      });
    }
  }
  if (changed(db.matchingRules, next.matchingRules))
    check(a.can('settings') && !matchingError(next.matchingRules));
  if (changed(db.targets, next.targets)) {
    check(a.can('ta') && a.can('approvals'));
    for (const [month, team] of Object.entries(next.targets || {})) {
      check(/^\d{4}-(0[1-9]|1[0-2])$/.test(month));
      for (const target of Object.values(team))
        check(
          Object.keys(defaultTargets).every(
            (k) =>
              Number.isInteger(target[k]) &&
              target[k] > 0 &&
              target[k] <= (k === 'acceptance' ? 100 : 9999),
          ),
        );
    }
  }
  if (changed(db.grants, next.grants)) check(a.has('cpo') || a.has('hiring_manager'));
  if (changed(db.following, next.following)) check(a.can('mobility') && a.member);

  if (changed(db.releases, next.releases)) {
    const prior = db.releases || [],
      after = next.releases || [];
    if (a.can('ta') && a.can('approvals')) {
      for (const r of [...prior, ...after]) {
        if (
          !changed(
            prior.find((x) => x.key === r.key),
            after.find((x) => x.key === r.key),
          )
        )
          continue;
        const old = db.jobs.find((x) => x.id === r.job);
        check(old?.gate === 'TA Manager' && a.includesJob(old));
        if (after.includes(r))
          check(
            !changed(
              r,
              transfers(db, old, [r.pid]).find((x) => x.key === r.key),
            ),
          );
      }
    } else {
      check(a.has('hiring_manager') && a.can('demand') && prior.length === after.length);
      prior.forEach((r, i) => {
        if (changed(r, after[i]))
          check(
            r.manager === a.identity &&
              r.state === 'pending' &&
              ['approved', 'declined'].includes(after[i].state) &&
              !changed({ ...r, state: after[i].state }, after[i]),
          );
      });
    }
  }
  const confirmed = db.jobs.find(
    (j) =>
      j.conditionalApproval &&
      j.gate === 'Hiring Manager' &&
      j.requesterId === a.identity &&
      next.jobs.some(
        (r) => r.id === j.id && r.gate === 'Approved' && r.deliveryConfirmed?.by === a.identity,
      ),
  );
  const base = a;
  for (const kind of ['jobs', 'candidates', 'people', 'moves']) {
    const prior = new Map(db[kind].map((x) => [x.id, x]));
    const retained = new Set(next[kind].map((row) => row.id));
    check(retained.size === next[kind].length && db[kind].every((row) => retained.has(row.id)));
    for (const row of next[kind]) {
      const old = prior.get(row.id);
      if (!changed(old, row)) continue;
      const job =
        kind === 'jobs' ? old || row : db.jobs.find((j) => j.id === (old?.job || row.job));
      const a = kind === 'people' ? base : { ...base, ...base.forJob(job) };
      const writable = (key) => a.field(key) === 2;
      if (old) check(a.data[kind].some((x) => x.id === row.id));
      const diff = (...keys) => keys.some((k) => changed(old?.[k], row[k]));
      if (kind === 'jobs') {
        if (!old) {
          check(
            row.parent
              ? a.can('budget') ||
                  a.can('exception') ||
                  (confirmed &&
                    row.parent === confirmed.id &&
                    row.qty === confirmed.qty - confirmed.proposedCount &&
                    row.gate === confirmed.conditionalApproval.destination)
              : a.can('create') && a.can('demand'),
          );
          if (!row.parent) {
            if (row.monthly != null) check(a.has('hiring_manager') || writable('rate'));
            const project=projectJob(row);
            const rec=a.role==='Recruiter',tam=a.has('ta_manager');
            if(rec || tam || a.has('cpo') || a.has('hiring_manager')) {
              check(row.gate==='TA Manager');
              row.createdBy=a.identity;
              if(rec || tam) {
                row.submittedBy=a.identity;
                row.submittedName=a.user?.name || (rec?'Linh Pham':'TA Manager');
                if(rec) row.owner=row.submittedName;
                if(project){
                  const hm=row.hmId||'hiring_manager';
                  const target=policyFor(db,hm);
                  check(target.has('hiring_manager') && target.can('create') && target.can('demand') &&
                    target.includesJob({...row,requesterId:hm}) && hm!==a.identity);
                  row.requesterId=hm;
                  row.requesterName=target.user?.name||'Hiring Manager';
                  row.hmConfirmed=false;
                  row.gate='Hiring Manager';
                } else row.requesterId=a.identity;
              } else {
                check(project?a.has('hiring_manager'):a.has('cpo'));
                row.requesterId=a.identity;
                row.hmConfirmed=project;
              }
              if(row.history?.length) row.history.at(-1).gate=row.gate;
            } else check(false);
            check(a.includesJob(row));
          }
          continue;
        }
        check(!diff('allocation','allocationLock','revisionRequest','requestHistory','returnedTo') && !old.returnedTo);
        if(old.gate==='Approved' && row.gate==='Approved' && old.workflow)check(!diff('qty','closedSeats'));
        if(old.allocationLock || old.revisionRequest || old.cancelRequest) check(!diff('gate','qty','due','description','criteria','rounds','amendment','contentReview','changeSource','taDraft','recommendation'));
        if(diff('recruitmentOpen'))check(row.recruitmentOpen===false && row.gate==='Approved' && old.gate!=='Approved');
        const last=row.history?.at(-1);
        if(last?.kind==='hmConfirmed' && diff('history')){
          const replay=structuredClone(db);
          confirmRequest(replay,base,row.id);
          const expected=replay.jobs.find(x=>x.id===row.id);
          expected.history.at(-1).time=last.time;
          check(!changed(expected,row));
          continue;
        }
        if((last?.kind==='answer' && diff('history')) || diff('endorsements') || (last?.role==='Recruiter' && diff('history') && ['clarify','returnHM'].includes(last.kind))){
          const copy=structuredClone(old);
          if(diff('endorsements')) endorse(copy,base,last.id,last.reason,last.accept,last.time);
          else if(last.kind==='answer') answer(copy,base,last.question,last.reason,last.time);
          else feedback(copy,base,last.kind,last.reason,last.time);
          check(!changed(row,copy));
          continue;
        }
        if (old === confirmed) {
          check(
            a.can('endorse') &&
              row.qty === old.proposedCount &&
              row.deliveryConfirmed?.reason?.trim() &&
              !changed(row.finalDecision, old.conditionalApproval.decision) &&
              !diff(
                'client',
                'monthly',
                'title',
                'skills',
                'grade',
                'owner',
                'selected',
                'status',
                'minimum',
              ) &&
              (row.budget === old.budget || row.budget === null) &&
              row.cost <= Math.max(old.internalCost || 0, old.cost || 0),
          );
          continue;
        }
        if (diff('taDraft', 'taAccepted', 'poolPay', 'scout', 'targetDate', 'targetEnd'))
          check(
            a.can('ta') &&
              a.can('approvals') &&
              old.gate === 'TA Manager' &&
              (!diff('poolPay', 'taDraft') || writable('offer')),
          );
        if(old.contentReview?.gate==='Hiring Manager' && !row.contentReview && diff('contentReview')){
          const last=row.history.at(-1);
          const copy=structuredClone(db);
          reviewContent(copy,copy.jobs.find(x=>x.id===row.id),base,last.reason,last.accept);
          const expected=copy.jobs.find(x=>x.id===row.id);
          expected.history.at(-1).time=last.time;
          check(!changed(expected,row) && a.can('endorse'));
          continue;
        }
        if (diff('contentReview')) {
          if (!old.contentReview)
            check(a.can('plan') && row.contentReview.gate === 'Hiring Manager');
          else if (old.contentReview.gate === 'Hiring Manager')
            check(a.can('endorse') && a.identity === (old.requesterId || 'hiring_manager'));
          else check(a.can('ta'));
        }
        if (diff('amendment')) {
          if (old.amendment?.gate === 'CEO') {
            check(a.can('exception') && a.can('approvals') && !row.amendment);
            const approved = {
              ...old,
              ...old.amendment.changes,
              cardVersion:
                old.cardVersion +
                (Object.keys(old.amendment.changes).some((k) => k !== 'monthly') ? 1 : 0),
            };
            // A new selling rate recomputes the salary ceiling; only lowering is derived.
            const rate = Object.hasOwn(old.amendment.changes, 'monthly');
            const derived = rate ? ['salaryCeiling', 'rateChange', 'budget', 'approvedLow'] : [];
            const equal = (target) =>
              [...new Set([...Object.keys(target), ...Object.keys(row)])].every(
                (k) =>
                  ['history', 'amendment', ...derived].includes(k) || !changed(target[k], row[k]),
              );
            check(equal(approved) || equal(old));
            if (rate && changed(old.budget, row.budget))
              check(
                Number(row.budget) <= Number(old.budget) &&
                  Number(row.budget) === row.salaryCeiling,
              );
            continue;
          }
          if (old.amendment || row.amendment?.gate === 'CEO')
            check(
              a.can('approvals') &&
                a.can('budget') &&
                (!changed(old.monthly, row.amendment?.changes?.monthly) ||
                  !row.amendment ||
                  writable('rate') ||
                  !Object.hasOwn(row.amendment.changes, 'monthly')),
            );
          else
            check(
              a.can('plan') &&
                row.amendment.gate === 'CPO' &&
                Object.keys(row.amendment.changes).every((k) => jobFields.includes(k)),
            );
        }
        if (
          old.gate === 'Hiring Manager' &&
          row.gate === 'TA Manager' &&
          old.requesterId === a.identity &&
          a.can('create') &&
          a.can('demand')
        ) {
          check(
            (!diff('monthly') ||
              ((old.monthly ?? null) === (old.hmRate ?? null) && row.monthly === row.hmRate)) &&
              !diff(
                'budget',
                'costRows',
                'overhead',
                'targetGM',
                'cost',
                'selected',
                'high',
                'low',
                'requesterId',
                'filled',
                'funded',
                'owner',
              ) &&
              a.includesJob(row),
          );
          continue;
        }
        const closesVacancies =
          a.can('endorse') &&
          a.identity === (old.requesterId || 'hiring_manager') &&
          row.qty <= old.funded &&
          row.qty >= Math.ceil(old.filled) &&
          !diff(
            'title',
            'client',
            'skills',
            'description',
            'due',
            'plans',
            'minimum',
            'rounds',
            'criteria',
          );
        const decidesSource =
          (old.changeSource?.gate === 'CEO' && a.can('exception')) ||
          (old.changeSource?.gate === 'CPO' && a.can('budget'));
        const sourceTransfer =
          decidesSource &&
          row.owner === old.changeSource.owner &&
          !row.changeSource &&
          !diff(
            'title',
            'client',
            'skills',
            'description',
            'due',
            'minimum',
            'qty',
            'rounds',
            'criteria',
          ) &&
          !changed(
            row.plans,
            old.plans &&
              Object.fromEntries(
                Object.entries(old.plans).map(([key, plan]) => [
                  key,
                  { ...plan, owner: row.owner },
                ]),
              ),
          );
        if (
          diff(
            'title',
            'client',
            'skills',
            'description',
            'due',
            'plans',
            'minimum',
            'qty',
            'rounds',
          )
        )
          check(
            a.can('plan') ||
              closesVacancies ||
              sourceTransfer ||
              (((old.gate === 'CEO' && a.can('exception')) || (old.gate === 'CPO' && a.can('budget'))) &&
                row.gate === 'Approved' &&
                row.qty <= old.qty &&
                !diff(
                  'title',
                  'client',
                  'skills',
                  'description',
                  'due',
                  'plans',
                  'minimum',
                  'rounds',
                )),
          );
        const internalOnly =
          old.gate === 'CEO' &&
          row.gate === 'Approved' &&
          a.can('exception') &&
          row.qty === old.selected?.length &&
          row.cost === (old.internalCost || old.cost) &&
          row.budget === null &&
          row.approvedLow === null;
        if (diff('costRows', 'targetGM', 'overhead'))
          check(
            writable('budget') ||
              (a.can('ta') && !row.costRows && row.targetGM == null && row.overhead == null) ||
              (old.gate === 'CEO' &&
                row.gate === 'Approved' &&
                a.can('exception') &&
                row.targetGM === old.targetGM &&
                row.overhead === old.overhead &&
                JSON.stringify(row.costRows) ===
                  JSON.stringify(
                    row.seatPlan && old.costRows
                      ? row.seatPlan.map(
                          (s) => old.costRows[old.seatPlan.findIndex((x) => x.id === s.id)],
                        )
                      : old.costRows?.slice(0, row.qty),
                  )),
          );
        if (diff('approvedLow')) check(internalOnly || writable('budget') || a.can('ta'));
        if (diff('internalCost', 'envelope', 'cpoNote', 'escalate'))
          check(writable('budget') || a.can('ta'));
        if (diff('receivedBy', 'receivedAt')) {
          const owner = a.user?.name || (a.has('recruiter') ? 'Linh Pham' : 'TA Manager');
          check(
            diff('owner')
              ? !row.receivedBy && !row.receivedAt
              : a.can('manage') &&
                  a.can('candidates') &&
                  old.gate === 'Approved' &&
                  old.owner === owner &&
                  row.receivedBy === owner &&
                  row.receivedAt > 0 &&
                  !old.receivedAt,
          );
        }
        if (diff('support')) check(a.can('ta') || !row.support);
        if (diff('owner'))
          check(a.can('ta') || (decidesSource && row.owner === old.changeSource.owner));
        if (diff('talentIds') && old.workflow)
          check(a.can('ta') || a.can('budget') || a.can('exception'));
        if (diff('low', 'high')) check(a.can('ta') && writable('offer'));
        if (diff('monthly')) check(writable('rate'));
        if (diff('cost', 'budget'))
          check(
            internalOnly ||
              writable('budget') ||
              (a.can('ta') && row.cost == null && row.budget == null),
          );
        if (
          diff('sources', 'changeSource', 'sourceChanges', 'approvedSources', 'fallback') &&
          !(
            old.gate === 'Approved' &&
            a.can('assign') &&
            row.filled < old.filled &&
            !diff('changeSource', 'sourceChanges', 'fallback') &&
            row.approvedSources?.released === old.approvedSources?.released + 1
          )
        ) {
          const step = old.changeSource?.gate || old.gate;
          check(
            a.can('approvals') &&
              a.can({ CPO: 'budget', CEO: 'exception', Approved: 'ta', 'TA Manager': 'ta' }[step]),
          );
        }
        if (diff('delegate') && row.delegate)
          check(
            a.can('approvals') &&
              a.can({ 'TA Manager': 'ta', CPO: 'budget', CEO: 'exception' }[old.gate]) &&
              row.delegate.job === old.id &&
              row.delegate.by === a.identity &&
              Number.isFinite(row.delegate.until) &&
              row.delegate.until > Date.now() &&
              delegates(db, old).some((u) => u.id === row.delegate.id),
          );
        if (diff('pipelineApproval') && !a.can('exception')) {
          const sent = next.candidates.filter(
            (c) =>
              c.job === row.id &&
              c.offer?.state === 'Sent' &&
              !db.candidates.some((x) => x.id === c.id && x.offer?.state === 'Sent'),
          );
          const o = sent[0]?.offer,
            risk = old.pipelineApproval;
          check(
            a.can('manage') &&
              sent.length === 1 &&
              risk?.by === 'CEO' &&
              !changed(row.pipelineApproval, {
                ...risk,
                seats: risk.seats - 1,
                amount: risk.amount - o.salary - (o.bonus || 0),
              }),
          );
        }
        if (
          diff('salaryLimit', 'raisedCaps') &&
          !a.can('exception') &&
          !a.can('budget') &&
          !a.can('ta')
        ) {
          const sent = next.candidates.find(
            (c) =>
              c.job === row.id &&
              c.offer?.state === 'Sent' &&
              db.candidates.some(
                (x) =>
                  x.id === c.id &&
                  x.offer?.state === 'Approved' &&
                  x.offer.approver === 'CEO' &&
                  x.offer.salary === c.offer.salary,
              ),
          );
          check(
            sent &&
              a.can('offers') &&
              row.salaryLimit ===
                old.salaryLimit + sent.offer.salary - terms(old, sent.seat).high &&
              !changed(row.raisedCaps, { ...old.raisedCaps, [sent.seat]: sent.offer.salary }),
          );
        }
        if (diff('questions') && !a.can('exception')) {
          const checkJob = structuredClone(old);
          for (const q of row.questions || []) {
            const prior = old.questions?.find((x) => q.id === x.id);
            if (!prior?.answer && q.answer) {
              answerQuestion(checkJob, q.id, a, q.answer.text);
              checkJob.questions.find((x) => x.id === q.id).answer.at = q.answer.at;
            }
          }
          check(!changed(row.questions, checkJob.questions));
        }
        check(!diff('allowUnsigned','cancelRequest','cancelHistory','createdBy','handoverOwner'));
        if (diff('finalDecision') && row.finalDecision)
          check(a.can('exception') || (old.gate === 'CPO' && row.gate === 'Approved' && a.can('budget')));
        if (diff('internalAudit')) check(a.can('ta'));
        if(diff('commercialStatus','contractDecision') && old.gate !== 'Hiring Manager')
          check(a.forJob(old).can('commercial') && old.contractProposal?.by !== a.identity && old.contractProposal?.value === row.commercialStatus && row.contractDecision?.confirmedBy === a.identity);
        if(diff('transfers','savingsUsed','seatExpiry','extensions')) check(a.has('ceo') || a.has('cpo'));
        if(diff('contractProposal')) check(a.forJob(old).can('commercial') || a.forJob(old).can('endorse'));
        if (diff('ceoMessage')) check(a.forJob(old).can('exception'));
        if (old.gate===row.gate && diff('holdUntil'))check(a.has('cpo') && diff('holdExtension') && row.holdExtension?.decision?.approve);
        if (diff('holdExtension') && row.holdExtension) {
          const result=row.holdExtension.decision;
          if(result){
            const expected=structuredClone(old);
            decideExtension(expected,base,result.approve,result.reason,result.at);
            check(!changed(expected,row));
          } else check(a.has('ta_manager') && !old.holdExtension && !diff('holdUntil') &&
            row.holdExtension.by===a.identity);
        }
        if (diff('reviewHold', 'resubmitted')) check(false);
        if (['TA Manager', 'CPO'].includes(old.gate) && ['Declined', 'Approved'].includes(row.gate))
          check(old.gate === 'CPO' && row.gate === 'Approved' && a.can('budget') &&
            row.finalDecision?.role === 'CPO' && row.recommendation?.by === a.identity &&
            ![old.requesterId, old.submittedBy].includes(a.identity) &&
            requestApproval(db, row, row.recommendation.opposed).route === 'cpo');
        if (diff('pipelineApproval') && row.pipelineApproval) check(false);
        if (old.delegate?.id === a.identity && diff('gate'))
          check(old.delegate.job === row.id && old.delegate.until > Date.now());
        if (old.gate === 'Hiring Manager' && diff('gate')) check(false);
        if (diff('gate')) {
          const step = { 'TA Manager': 'ta', CPO: 'budget', CEO: 'exception' }[old.gate];
          if (step) check(a.can('approvals') && a.can(step));
          else if (old.gate === 'Cancellation Pending') check(a.can('budget'));
          else if (['Cancelled', 'Cancellation Pending'].includes(row.gate))
            check(a.can('endorse') && (!old.requesterId || old.requesterId === a.identity));
          else check(a.can('ta') || a.can('endorse'));
        } else if (diff('qty', 'plans', 'rounds', 'description', 'criteria'))
          check(a.can('plan') || closesVacancies || sourceTransfer);
      } else if (kind === 'candidates') {
        if(row.job && hiringBlocked(next.jobs.find(x=>x.id===row.job))){
          check(old && old.job===row.job && !(row.meeting && diff('meeting')));
        }
        if (!old) {
          if (row.pool)
            check(
              row.consent === 'Granted' &&
                (row.origin === 'Contacted' ? row.rights?.contact : matchable(row)),
            );
          const destination = next.jobs.find((j) => j.id === row.job);
          if (row.stage === 'Attached' && row.job) {
            checkOtherOffers(next,row);
            check(!next.candidates.some(x=>x.id!==row.id && x.job===row.job && !closed(x) && samePerson(x,row)));
            check(destination?.gate === 'Approved' && gap(destination) >= 1);
            if (destination.sources) {
              const source = destination.talentIds?.includes(row.poolOrigin)
                ? row.poolOrigin
                : 'open';
              check(freeSources(destination, source).includes(row.seat));
            }
          }
          if (destination) row.owner = destination.owner;
          check(
            canCreateCandidate(a) &&
              ((!row.job && (row.pool || row.stage === 'Attached')) ||
                a.data.jobs.some((j) => j.id === row.job)),
          );
          if (!(a.can('manage') && writable('contact'))) check(
            row.createdBy === a.identity && row.consent === 'Granted' &&
            (row.pool ? !row.job && !row.stage : row.stage === 'Attached') &&
            !row.offer && !row.meeting && !row.handoff && !row.rating,
          );
          continue;
        }
        if (
          (diff('resolution') && (row.resolution?.review || row.resolution?.closed)) ||
          (diff('offer') && row.offer?.state === 'Cancelled')
        ) {
          const replay = structuredClone(db);
          settleOffer(
            replay,
            row.id,
            base,
            row.resolution?.closed?.reference || row.resolution?.review?.reference,
          );
          const expected = replay.candidates.find((x) => x.id === row.id);
          check(
            !changed({ ...expected, updatedAt: row.updatedAt, activityAt: row.activityAt }, row),
          );
        }
        check(!diff('roundCredits','creditHistory','erased','profileRequest','profileHistory','firstContact','erasureReview','blacklist','suspended','finder','createdBy','sourcedAt'));
        const reassigned = diff('job') && !!row.job && a.can('manage') &&
          base.data.jobs.some(j=>j.id===row.job) && row.owner===next.jobs.find(j=>j.id===row.job)?.owner;
        if (diff('job') && row.job && !row.pool && !closed(row)) {
          check(reassigned);
          const prior = old.job || old.detached?.job || old.previousJob;
          if (prior && prior !== row.job && (old.meeting || old.decisions?.length ||
              old.previousMeetings?.length || Object.keys(old.cards||{}).length || old.customerApproval))
            check(row.requiresJobDecision && !row.customerApproval);
        }
        if (old.requiresJobDecision && !row.requiresJobDecision) {
          const decision = row.decisions?.at(-1);
          check(!diff('job') && diff('decisions') && decision?.job===row.job &&
            decision.actor===a.identity && decision.decision==='Hire');
        }
        if (diff('owner') && !reassigned)
          check(
            // With a position the owner follows it; without one the TA Manager assigns it.
            (row.job ? row.owner === next.jobs.find((j) => j.id === row.job)?.owner : true) &&
              (a.can('ta') || a.can('budget') || a.can('exception')),
          );
        if(diff('followUp')) check(a.can('manage') && a.can('candidates'));
        if (diff('name', 'rating', 'consent', 'source', 'applied', 'skills'))
          check(a.can('manage') && a.can('candidates'));
        if (diff('screen'))
          check(
            a.can('manage') && a.can('candidates') && ['Attached', 'Screening'].includes(old.stage),
          );
        if (diff('onboarding') && old.stage === 'Hired' && !(row.resolution?.closed && row.offer?.state==='Cancelled' && a.can('budget')))
          check(a.can('onboard') && a.can('onboarding'));
        if (diff('notes')) check(a.can('manage') || a.has('hiring_manager'));
        if (diff('expected')) check(writable('expected'));
        if (diff('email', 'phone', 'contacts', 'cv','cvVersions')) check(writable('contact'));
        if (diff('meeting', 'link', 'roomId')) check(a.can('schedule') && a.can('interviews'));
        if (diff('feedback', 'cards')) check(a.can('feedback') || a.can('schedule'));
        if (diff('reviewVersion') && !row.reviewVersion) check(
          old.decisions?.length || Object.keys(old.cards||{}).length
            ? a.can('endorse') && a.identity===(job.requesterId||'hiring_manager')
            : a.can('manage'));
        if (diff('waivers','decisions') || (diff('customerApproval') && !(reassigned && !row.customerApproval))) {
          const job = db.jobs.find((j) => j.id === old.job);
          check(
            job && (projectJob(job)?a.can('endorse'):a.has('cpo')||!!job.decisionOwner) &&
              a.identity===decisionOwner(job),
          );
        }
        if (diff('handoff') && old.stage === 'Hired')
          check(a.can('onboard') || a.can('endorse') || a.can('reconcile'));
        if (diff('stage'))
          check(
            a.can('manage') ||
              a.can('onboard') ||
              a.can('assign') ||
              a.can('budget') ||
              a.can('exception') ||
              a.can('plan') ||
              a.can('schedule') ||
              (a.can('endorse') && row.stage === 'Rejected' && row.rejection === 'Position filled'),
          );
        if(changed(old.offer?.delivery,row.offer?.delivery)) {
          check(a.can('manage') && a.can('offers') && writable('offer') && old.offer.state==='Approved');
        }
        if (diff('offer') && old.offer?.state==='Counter' && row.offer?.version!==old.offer.version) check(a.has('ta_manager') && a.can('ta'));
        if (diff('offer') && row.offer?.salary !== old.offer?.salary)
          check(writable('offer') && a.can('offers'));
        const auto = old.offer?.state==='Counter' && !!old.offer.authority && row.offer?.version===old.offer.version+1 &&
          row.offer.salary>=old.offer.authority.low && row.offer.salary<=old.offer.authority.high &&
          row.offer.bonus<=old.offer.authority.bonus && JSON.stringify(row.offer.authority)===JSON.stringify(old.offer.authority) && a.can('manage');
        if (diff('offer') && row.offer?.state==='Proposed')
          check(!old.offer && a.has('recruiter') && a.can('manage') && a.can('offers') &&
            writable('offer') && row.offer.authorId===a.identity && row.offer.requestedHigh===row.offer.salary);
        if (diff('offer') && row.offer?.state==='Draft' && old.offer?.state!=='Draft') check(a.can('ta') || (a.can('exception') && old.offer?.state==='Approved' && job.amendment?.gate==='CEO'));
        // The author may take back their own undecided offer; nobody else's, and never a decided one.
        const recalled =
          row.offer?.state === 'Returned' &&
          old.offer?.state === 'Draft' &&
          old.offer.authorId === a.identity &&
          row.offer.salary === old.offer.salary &&
          row.offer.reason === 'Withdrawn by the author';
        if (diff('offer') && row.offer?.state === 'Sent' && old.offer?.state !== 'Sent') {
          check(
            a.can('offers') &&
              !pendingContract(job) &&
              old.offer?.state === 'Approved' &&
              old.offer.salary === row.offer.salary &&
              old.offer.bonus === row.offer.bonus,
          );
        }
        if (diff('offer') && row.offer?.recommendation && !old.offer?.recommendation)
          check(
            a.can('budget') &&
              a.can('approveOffer') &&
              old.offer?.state === 'Draft' &&
              row.offer.state === 'Draft' &&
              old.offer.authorId !== a.identity,
          );
        if (
          diff('offer') &&
          !auto &&
          row.offer?.state === 'Approved' &&
          old.offer?.state === 'Draft'
        )
          check(old.offer.recommendation ? a.can('exception') && old.offer.recommendation.actor!==a.identity : a.can('budget') && !old.offer.exception);
        if (recalled) check(writable('offer') && a.can('offers'));
        if (
          diff('offer') &&
          ['Approved', 'Returned'].includes(row.offer?.state) &&
          !auto &&
          !(old.offer?.state==='Approved' && row.offer.state==='Approved' && changed(old.offer.delivery,row.offer.delivery)) &&
          !recalled
        )
          check(
            a.can('approveOffer') &&
              a.can('approvals') &&
              a.can('offers') &&
              a.field('offer') > 0 &&
              old.offer?.authorId !== a.identity,
          );
      } else if (kind === 'moves') {
        check(a.can('mobility') || a.can('schedule') || a.can('feedback') || a.can('plan'));
        if (!old)
          check(
            a.can('manage') ||
              (a.member &&
                row.pid === a.person &&
                (a.openings || a.data.jobs).some((j) => j.id === row.job)),
          );
        if (old && diff('state') && !['Cancelled', 'Withdrawn'].includes(row.state))
          check(
            (a.can('delivery') &&
              (old.state === 'Delivery review' || (old.state==='Release review' && old.responseBy<=Date.now())) &&
              ['Release review', 'Policy review', 'Declined'].includes(row.state)) ||
              (a.can('endorse') &&
                a.identity ===
                  (old.state === 'Release review'
                    ? old.releaseManagers?.[0]
                    : old.receiver || 'hiring_manager')) ||
              (a.member && old.state === 'Member confirmation' && old.pid === a.person) ||
              (old.state === 'Policy review' && a.can('budget')),
          );
      } else if (kind === 'people') {
        if (!old) check(a.can('onboarding') && a.can('onboard'));
        if (diff('projectEvents')) {
          check(old && !diff('assignments', 'allocationHistory', 'joinDate'));
          const copy = structuredClone(old);
          recordProject(copy, a, row.projectEvents?.at(-1) || {});
          check(!changed(copy.projectEvents, row.projectEvents));
        }
        if (diff('currentSalary'))
          check(
            writable('salary') &&
              (!Object.keys(a.user?.roleProjects || {}).length ||
                db.jobs.some(
                  (j) =>
                    (old?.job === j.id || old?.assignments?.some((x) => x.job === j.id)) &&
                    a.forJob(j).field('salary') === 2,
                )),
          );
        if (old && diff('managerId')) check(a.can('settings'));
        if (
          old &&
          diff(
            'skills',
            'levels',
            'skillEvidence',
            'verified',
            'assessed',
            'assessments',
            'evidence',
          )
        ) {
          check(a.canAssess(old));
          if (diff('skills', 'levels'))
            check(
              row.evidence?.trim() &&
                Object.values(row.levels).every(
                  (n) => n === null || (Number.isInteger(n) && n >= 1 && n <= 5),
                ),
            );
        }
        if (old && diff('proposal'))
          check(row.proposal ? a.member && a.person === old.id : a.canAssess(old));
        if (
          old &&
          diff('assignments', 'allocationHistory') &&
          (a.can('reconcile') || a.can('commercial')) &&
          !a.can('assign') && !a.can('budget') && !a.can('exception')
        ) {
          const stripApprovals = (assignments) =>
            assignments.map((record) => {
              const x = { ...record };
              if (a.can('reconcile')) delete x.billing;
              if (a.can('commercial')) delete x.commercialApproval;
              return x;
            });
          check(
            !diff('allocationHistory') &&
              !changed(stripApprovals(old.assignments), stripApprovals(row.assignments)),
          );
        }
        if (old && diff('assignments', 'allocationHistory'))
          check(
            a.can('assign') ||
              a.can('reconcile') ||
              a.can('commercial') ||
              a.can('budget') ||
              a.can('exception') ||
              a.can('transfer') ||
              a.can('endorse') ||
              a.can('onboard'),
          );
      }
    }
  }
}

export function delegates(db, j) {
  const step = { 'TA Manager': 'ta', CPO: 'budget', CEO: 'exception' }[j.gate];
  if (!step) return [];
  return users(db).filter((u) => {
    if (u.disabled || u.id === j.requesterId) return false;
    const policy = policyFor(db, u.id);
    const a = policy.forJob(j);
    return (
      a.can(step) &&
      a.can('approvals') &&
      policy.includesJob(j) &&
      (step !== 'ta' || a.field('offer') === 2) &&
      (step !== 'budget' || a.field('budget') === 2)
    );
  });
}
