import {hiringBlocked} from './requestControls.js';
import { deadlineFor } from './hiringSteps.js';
import { date, gap } from './model.js';
import { events } from './kpi.js';

export const defaultTargets = {
  applications: 40,
  offers: 6,
  onboarded: 3,
  acceptance: 80,
  time: 30,
};
export const targetLabels = {
  applications: 'Applications received',
  offers: 'Offers sent',
  onboarded: 'Onboarded',
  acceptance: 'Acceptance (%)',
  time: 'Time to hire (days)',
};
export const defaults = { first: 48, feedback: 24, stale: 3, stage:5, escalation:10, final: 7 };
export const thresholds = {
  first: 'Hours to first CV',
  feedback: 'Hours to interview feedback',
  stale: 'Days without an update', stage:'Days in a stage', escalation:'Days before stage escalation',
  final: 'Days before deadline without a finalist',
};
export const identity = (d) => d.access.user?.name || (d.rec ? 'Linh Pham' : 'TA Manager');
export function roster(db, j) {
  const directory = db.directory || [];
  const allowed = (u) => {
    if (u.disabled || !u.roles?.some((r) => ['ta_manager', 'recruiter'].includes(r))) return false;
    if (!j || ['default', 'assigned', 'all'].includes(u.scope || 'default')) return true;
    if (u.scope === 'self') return j.requesterId === u.id;
    const values = {
      account: j.client,
      project: j.project || j.client,
      department:
        db.organization?.[j.client]?.department || j.department || j.plans?.vi?.department,
      unit: db.organization?.[j.client]?.unit || j.unit || j.plans?.vi?.unit,
    };
    return u.values?.includes(values[u.scope]);
  };
  return [
    ...new Set([
      ...['Linh Pham', 'Mai Tran', 'TA Manager'].filter(
        (name) => !directory.some((u) => u.name === name),
      ),
      ...directory.filter(allowed).filter((u) =>
        !directory.some((other) => other.name === u.name && other.disabled),
      ).map((u) => u.name),
    ]),
  ];
}
export const openJob = (j) => j.gate === 'Approved' && !hiringBlocked(j) && gap(j) > 0;
export const current = (c) => ['Attached', 'Screening', 'Interview', 'Offer'].includes(c.stage);
export function assign(db, j, owner, actor = 'TA Manager',support=j.support) {
  if (j.gate !== 'Approved' || !roster(db, j).includes(owner)) throw Error('Choose a recruiter.');
  const from = j.owner;
  if (from !== owner) {
    delete j.receivedAt;
    delete j.receivedBy;
  }
  j.owner = owner;
  if(Array.isArray(support)) j.support=[...new Set(support)].filter(name=>name!==owner && roster(db,j).includes(name));
  for (const plan of Object.values(j.plans || {})) plan.owner = owner;
  for (const c of db.candidates) if (c.job === j.id && current(c) && !c.owner) c.owner = owner;
  if (from !== owner)
    j.history = [
      ...(j.history || []),
      {
        role: actor,
        time: Date.now(),
        gate: j.gate,
        reason: [from, owner].filter(Boolean).join(' → '),
        assignment: true,
      },
    ];
}
export function monthStats(apps, month) {
  const end = month + '-31';
  const {
    values: [onboarded, applications, offers, acceptance, time],
  } = events(
    apps.filter((c) => !c.pool),
    [month + '-01', end < date() ? end : date()],
  );
  return { onboarded, applications, offers, acceptance, time };
}
export function alerts(d) {
  const rules = { ...defaults, ...d.db.rules?.recruitment };
  const now = Date.now(),
    out = [];
  if (!d.allowed('candidates')) return out;
  for (const j of d.jobs.filter(openJob)) {
    const list = d.candidates.filter((c) => c.job === j.id && !c.pool);
    const job = (label) =>
      out.push({
        label,
        name: j.title,
        page: d.allowed('positions') ? 'positions' : 'demand',
        opts: { modal: 'job', id: j.id },
        job: j.id,
      });
    if (!list.length && j.approvedAt && now - j.approvedAt >= rules.first * 3600000)
      job('No CV received');
    if (
      deadlineFor(j) &&
      deadlineFor(j) <= date(+rules.final) &&
      !list.some(
        (c) =>
          (c.stage === 'Offer' && !['Declined', 'Expired', 'Failed'].includes(c.offer?.state)) ||
          (c.stage === 'Interview' && c.recommendation === 'Hire' && c.result === 'pass'),
      )
    )
      job('No finalist near deadline');
    for (const c of list.filter(current)) {
      if (c.screen?.follow && c.screen.follow <= date() && ['Attached', 'Screening'].includes(c.stage))
        out.push({
          label: 'Screening follow-up due',
          name: c.name,
          page: 'candidates',
          opts: { modal: 'candidate', id: c.id },
          job: j.id,
        });
      if(c.standby || c.screen?.follow>date() || c.meeting?.slice(0,10)>date()) continue;
      const last = c.activityAt || c.updatedAt || Date.parse((c.since || c.applied) + 'T00:00');
      if (now - last >= rules.stale * 86400000)
        out.push({
          label: 'No candidate update',
          name: c.name,
          page: 'candidates',
          opts: { modal: 'candidate', id: c.id },
          job: j.id,
        });
      if (d.allowed('interviews'))
        for (const m of [c, ...(c.previousMeetings || [])]) {
          if (
            !m.meeting ||
            m.status === 'Cancelled' ||
            m.feedback ||
            (m.panel?.length && m.panel.every((p) => m.cards?.[p.user_id])) ||
            (m.status === 'Completed' && !m.panel?.length)
          )
            continue;
          if (now - Date.parse(m.meeting) - (m.duration || 60) * 60000 >= rules.feedback * 3600000)
            out.push({
              label: 'Feedback overdue',
              name: c.name,
              page: 'interviews',
              opts: { modal: 'interview', id: c.id, appointment: m.id },
              job: j.id,
            });
        }
    }
  }
  return out.filter((a) => d.allowed(a.page));
}

export function transferApplications(db,a,{changes,note,action='assign',at=Date.now()}) {
  const deny=()=>{throw Error('Access denied.')};
  if(!changes?.length || !note?.trim() || !['assign','propose','approve','reject'].includes(action) ||
    new Set(changes.map(x=>x.id)).size!==changes.length) deny();
  const by=a.identity, skipped=[], rows=[];
  for(const {id,owner,from,requestAt} of changes){
    const c=db.candidates.find(x=>x.id===id);
    const j=db.jobs.find(x=>x.id===c?.job);
    if(!j || !a.includesJob(j) || !a.data.candidates.some(x=>x.id===id)) deny();
    const grant=a.forJob(j), actual=c.owner||j.owner, pending=c.transferRequest;
    if(action==='propose'){
      if(!grant.has('recruiter') || !grant.can('manage') || pending ||
        actual!==(a.user?.name || (by==='recruiter'?'Linh Pham':null))) deny();
    } else if(!grant.has('ta_manager') || !grant.can('ta')) deny();
    if(['approve','reject'].includes(action) &&
        (!pending || pending.by===by || pending.owner!==owner || pending.at!==requestAt || pending.from!==from)) deny();
    if(action!=='reject'){
      if(from!==undefined && actual!==from){
        skipped.push({id,reason:'owner'});
        continue;
      }
      const user=db.directory?.find(x=>x.name===owner);
      if(!current(c) || owner===actual || !roster(db,j).includes(owner) ||
        (user?!user.roles?.includes('recruiter'):owner==='TA Manager') ||
        (user?.roleProjects?.recruiter?.length && !user.roleProjects.recruiter.includes(j.project||j.client))){
        if(from===undefined) throw Error('Choose a recruiter.');
        skipped.push({id,reason:'ineligible'});
        continue;
      }
    }
    rows.push({c,owner,from:actual});
  }
  for(const {c,owner,from} of rows) {
    const event={from,owner,at,by,note:note.trim(),action};
    if(action==='propose') c.transferRequest=event;
    else {
      if(c.transferRequest){
        (c.transferReviews??=[]).push({request:c.transferRequest,decision:event});
        delete c.transferRequest;
      }
      if(action==='reject') continue;
      (c.ownerHistory??=[]).push(event);
      c.owner=owner;
      if(c.followUp && !c.followUp.done) c.followUp.owner=owner;
    }
  }
  db.transferEvent={changes,action,note:note.trim(),at,by,skipped};
  return skipped;
}
