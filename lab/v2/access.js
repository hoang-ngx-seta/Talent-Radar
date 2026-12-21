import { matchingError } from './matchingRules.js';
import { recordProject, scopedHistory } from './projectHistory.js';
import { transfers } from './ta.js';
import { defaultTargets } from './recruiting.js';
import { jobFields } from './amendments.js';
import { scenario, talent } from './decision.js';
import { freeSources, terms } from './seats.js';
import { rateChangePending } from './candidateFlow.js';
import { gap, roles, scoped } from './model.js';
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
  const admin = id === 'super_admin',
    member = id === 'member',
    hm = id === 'hiring_manager',
    rec = id === 'recruiter',
    ta = id === 'ta_manager',
    hr = id === 'cpo',
    ceo = id === 'ceo';
  const recruit = ta || rec || admin;
  const pages = Object.keys(areas).filter((p) =>
    member
      ? ['candidates', 'interviews', 'skills', 'allocation', 'mobility'].includes(p)
      : p === 'approvals'
        ? !(rec || hm)
        : !hm || !['offers', 'talent', 'onboarding'].includes(p),
  );
  const actions = {
    create: recruit || hr || hm,
    plan: ta || hr || admin || rec,
    assign: ta || hr || admin,
    manage: recruit,
    schedule: recruit,
    feedback: member || recruit || hm,
    verify: hr || admin,
    verifyProject: hm || admin,
    approveOffer: hr || ceo,
    onboard: hr || admin || ta,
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
      // The hiring manager enters the client rate, so they can always read it back.
      rate: hr ? 2 : ceo || hm ? 1 : 0,
      // TAM and Recruiter work with candidate pay only; they see a pay level, not the ceiling.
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
  const custom = db.accessRoles || [];
  return [
    ...ids.map((id, i) => custom.find((r) => r.id === id) || standard(id, i)),
    ...custom.filter((r) => !ids.includes(r.id)),
  ];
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
      !name ||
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
        submittedOpen(j)
      );
    if (r.id === 'member')
      return (
        db.candidates.some((c) => c.job === j.id && panel(c)) ||
        db.moves.some((m) => m.job === j.id && m.pid === person)
      );
    return true;
  };
  const includesJob = (j) => {
    if (!assigned.length) return false;
    if (assigned.length === 1 && has('recruiter')) {
      if (submittedOpen(j)) return true;
      if (j.owner !== (user?.name || 'Linh Pham')) return false;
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
    return activeRoles.some(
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
                x.job === j.id && x.poolOrigin === c.id && !x.pool && !['Rejected', 'Withdrawn', 'OfferDeclined'].includes(x.stage),
            ),
        )
        .map(({ id, name, skills }) => ({ id, name, skills }));
    }
    if (!field('margin') || !field('rate') || !field('budget') || !field('offer')) {
      for (const e of j.history || []) delete e.changes;
      strip(j, ['internalCost', 'envelope','costRows','overhead','targetGM']);
      for(const h of j.history||[]) if(h.financeNote)delete h.financeNote;
    }
    if (!field('margin') || !field('rate')) {
      if (j.amendment) j.amendment = { gate: j.amendment.gate, rate: rateChangePending(j) };
      delete j.sourceChanges;
      if (j.changeSource) j.changeSource = { gate: j.changeSource.gate };
    }
    if (!field('rate')) {
      // HM enters the client rate and keeps seeing it; margin and cost stay hidden.
      strip(j, has('hiring_manager') ? [] : ['monthly']);
      if (!has('hiring_manager')) strip(j, ['hmRate', 'inputRate', 'fx']);
    }
    // The approver's note discusses margin, so it follows the margin permission.
    if (!field('rate') || !field('margin')) strip(j, ['cpoNote']);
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
    if (!field('budget')) strip(j, ['budget', 'status']);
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
    scope !== 'default' ||
    hiringRoles.some((r) => {
      if (r.id === 'member') return panel(c);
      const j = rawJobs.find((item) => item.id === c.job);
      return j && roleCovers(r, j);
    });
  const candidates = structuredClone(
    db.candidates.filter(
      (c) =>
        // No position yet: recruiting works the profile, and interviewers see who they meet.
        (c.job
          ? hasJob(c.job) && canReadCandidate(c)
          : (can('manage') && (can('candidates') || (can('talent') && c.pool))) || panel(c)) &&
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
    if (!can('manage') || !can('candidates')) delete c.screen;
    if (!field('contact'))
      strip(c, [
        'email',
        'phone',
        'contacts',
        'birthday',
        'cv',
        'receipt',
        'referrer',
        'extraNote',
        'address',
      ]);
    if (!field('contact')) {
      for (const m of [c, ...(c.previousMeetings || [])])
        if (m.invitation) strip(m.invitation, ['phone', 'email']);
    }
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
    if (!field('offer'))
      for (const offer of [c.offer, ...(c.versions || [])])
        if (offer) strip(offer, ['salary', 'letter', 'counter']);
    if (!field('margin') || !field('budget'))
      for (const offer of [c.offer, ...(c.versions || [])])
        if (offer) strip(offer, ['margin', 'cap', 'limit']);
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
                (can('verifyProject') && [...(p.assignments || []), ...(p.allocationHistory || [])]
                  .some(a => a.job ? hasJob(a.job) : jobs.some(j => (j.project || j.client) === a.project))) ||
                jobs.some((j) => j.client === p.project)))),
    ),
  );
  const fullHistory = scope === 'all' || (scope === 'default' &&
    ['ta_manager','super_admin','cpo','ceo'].some(has));
  for (const p of people) {
    const self = p.id === person && (member || !!user?.person);
    if (p.projectEvents) p.projectEvents = scopedHistory(p,jobs,fullHistory || self).projectEvents;
    if (!field('salary')) strip(p, ['salary', 'currentSalary','monthlyCost']);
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
    (db.moves || []).filter((m) => hasJob(m.job) && people.some((p) => p.id === m.pid)),
  );
  return {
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
    person,
    openings,
    data: {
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
export function assertWrite(db, next, a) {
  const check = (ok) => {
    if (!ok) throw Error('Access denied.');
  };
  check(a.assigned.length);
  for (const key of [
    'accessRoles',
    'directory',
    'organization',
    'accessHistory',
    'rules',
    'catalog',
  ])
    if (changed(db[key], next[key])) check(a.can('settings'));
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
  const writable = (key) => a.field(key) === 2;
  for (const kind of ['jobs', 'candidates', 'people', 'moves']) {
    const prior = new Map(db[kind].map((x) => [x.id, x]));
    const retained = new Set(next[kind].map((row) => row.id));
    check(retained.size === next[kind].length && db[kind].every((row) => retained.has(row.id)));
    for (const row of next[kind]) {
      const old = prior.get(row.id);
      if (!changed(old, row)) continue;
      if (old) check(a.data[kind].some((x) => x.id === row.id));
      const diff = (...keys) => keys.some((k) => changed(old?.[k], row[k]));
      if (kind === 'jobs') {
        if (!old) {
          check(
            row.parent ? a.can('budget') || a.can('exception') : a.can('create') && a.can('demand'),
          );
          if (!row.parent) {
            if (row.monthly != null) check(a.has('hiring_manager') || writable('rate'));
            if (a.role === 'Recruiter') {
              const hm = row.hmId || 'hiring_manager';
              const target = policyFor(db, hm);
              check(
                target.has('hiring_manager') &&
                  target.can('create') &&
                  target.can('demand') &&
                  target.includesJob({ ...row, requesterId: hm }) &&
                  hm !== a.identity,
              );
              Object.assign(row, {
                requesterId: hm,
                requesterName: target.user?.name || 'Hiring Manager',
                requestedBy: 'Hiring Manager',
                submittedBy: a.identity,
                submittedName: a.user?.name || 'Linh Pham',
                owner: null,
              });
              // Sent on the Hiring Manager's behalf, it goes straight to the TA Manager.
              check(row.gate === 'TA Manager');
            } else row.requesterId = a.identity;
            check(a.includesJob(row));
          }
          continue;
        }
        if (diff('taDraft', 'taAccepted', 'poolPay', 'scout', 'targetDate', 'targetEnd'))
          check(
            a.can('ta') &&
              a.can('approvals') &&
              old.gate === 'TA Manager' &&
              (!diff('poolPay', 'taDraft') || writable('offer')),
          );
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
              check(Number(row.budget) <= Number(old.budget) && Number(row.budget) === row.salaryCeiling);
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
                'costRows', 'overhead', 'targetGM',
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
              sourceTransfer ||
              (old.gate === 'CEO' &&
                row.gate === 'Approved' &&
                a.can('exception') &&
                row.qty <= old.funded &&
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
        if(diff('costRows','targetGM','overhead')) check(writable('budget') ||
         (a.can('ta')&&!row.costRows&&row.targetGM==null&&row.overhead==null)||
         (old.gate==='CEO'&&row.gate==='Approved'&&a.can('exception')&&row.targetGM===old.targetGM&&row.overhead===old.overhead&&JSON.stringify(row.costRows)===JSON.stringify(old.costRows?.slice(0,row.qty))));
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
        if (diff('support')) check(!row.support);
        if (diff('owner'))
          check(
            a.can('ta') ||
              (decidesSource &&
                row.owner === old.changeSource.owner),
          );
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
              delegates(db, old).some((u) => u.id === row.delegate.id),
          );
        if (old.gate === 'Hiring Manager' && diff('gate')) check(false);
        if (diff('gate')) {
          const step = { 'TA Manager': 'ta', CPO: 'budget', CEO: 'exception' }[old.gate];
          check(step ? a.can('approvals') && a.can(step) : a.can('plan'));
        } else if (diff('qty', 'plans', 'rounds', 'description', 'criteria'))
          check(a.can('plan') || sourceTransfer);
      } else if (kind === 'candidates') {
        if (!old) {
          const destination = next.jobs.find((j) => j.id === row.job);
          if (row.stage === 'Attached' && row.job) {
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
            a.can('manage') &&
              a.can('candidates') &&
              ((!row.job && (row.pool || row.stage === 'Attached')) ||
                a.data.jobs.some((j) => j.id === row.job)) &&
              writable('contact'),
          );
          continue;
        }
        if (diff('owner'))
          check(
            // With a position the owner follows it; without one the TA Manager assigns it.
            (row.job ? row.owner === next.jobs.find((j) => j.id === row.job)?.owner : true) &&
              (a.can('ta') || a.can('budget') || a.can('exception')),
          );
        if (diff('name', 'rating', 'consent', 'source', 'applied', 'skills'))
          check(a.can('manage') && a.can('candidates'));
        if (diff('screen'))
          check(a.can('manage') && a.can('candidates') && ['Attached', 'Screening'].includes(old.stage));
        if (diff('onboarding') && old.stage === 'Hired')
          check(a.can('onboard') && a.can('onboarding'));
        if (diff('notes')) check(a.can('manage') || a.has('hiring_manager'));
        if (diff('expected')) check(writable('expected'));
        if (diff('email', 'phone', 'contacts', 'cv')) check(writable('contact'));
        if (diff('meeting', 'link', 'roomId')) check(a.can('schedule') && a.can('interviews'));
        if (diff('feedback', 'cards')) check(a.can('feedback') || a.can('schedule'));
        if (diff('stage'))
          check(
            a.can('manage') ||
              a.can('assign') ||
              a.can('budget') ||
              a.can('exception') ||
              a.can('plan') ||
              a.can('schedule') ||
              (a.can('endorse') && row.stage === 'Rejected' && row.rejection === 'Seat filled'),
          );
        if (diff('offer') && row.offer?.salary !== old.offer?.salary)
          check(writable('offer') && a.can('offers'));
        // An offer within the approved salary is approved on creation; no approver is involved.
        const auto =
          row.offer?.route === 'recruiter' && row.offer.version !== old.offer?.version;
        // The author may take back their own undecided offer; nobody else's, and never a decided one.
        const recalled =
          row.offer?.state === 'Returned' &&
          old.offer?.state === 'Draft' &&
          old.offer.authorId === a.identity &&
          row.offer.salary === old.offer.salary &&
          row.offer.reason === 'Withdrawn by the author';
        if (recalled) check(writable('offer') && a.can('offers'));
        if (diff('offer') && ['Approved', 'Returned'].includes(row.offer?.state) && !auto && !recalled)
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
            a.member &&
              row.pid === a.person &&
              (a.openings || a.data.jobs).some((j) => j.id === row.job),
          );
        if (old && diff('state') && !['Cancelled', 'Withdrawn'].includes(row.state))
          check(a.can('endorse'));
      } else if (kind === 'people') {
        if (!old) check(a.can('onboarding') && a.can('onboard'));
        if (diff('projectEvents')) {
          check(old && !diff('assignments','allocationHistory','joinDate'));
          const copy = structuredClone(old);
          recordProject(copy,a,row.projectEvents?.at(-1) || {});
          check(!changed(copy.projectEvents,row.projectEvents));
        }
        if (diff('currentSalary')) check(writable('salary'));
        if (old && diff('skills', 'levels')) check(a.can('verify') && a.can('skills'));
        if (old && diff('assignments', 'allocationHistory'))
          check(
            a.can('assign') ||
              a.can('budget') ||
              a.can('exception') ||
              a.can('transfer') ||
              a.can('endorse') ||
              a.can('onboarding'),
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
    const a = policyFor(db, u.id);
    return (
      a.can(step) &&
      a.can('approvals') &&
      a.includesJob(j) &&
      (step !== 'ta' || a.field('offer') === 2) &&
      (step !== 'budget' || a.field('budget') === 2)
    );
  });
}
