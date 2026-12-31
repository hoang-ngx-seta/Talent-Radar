import { useListPage } from './ListPager.jsx';
import { seedTicket, ticketSamples } from './ticketSamples.js';
import { InviteActions } from './InviteActions.jsx';
import { HiringTools, sortJobs, useColumnSort } from './HiringTools.jsx';
import {hiddenReason} from './profilePolicy.js';
import { hiringSnapshot } from './hiringLimits.js';
import {ActualsPanel} from './ActualsPanel.jsx';
import { HiringReport } from './HiringReport.jsx';
import {Market,Coverage,HiringMilestones,FollowUps} from './Governance.jsx';
import { offerStatus, matchable, permitted } from './candidateFlow.js';
import { MatchingRules } from './MatchingRules.jsx';
import { ProjectHistory, historyPeople } from './ProjectHistory.jsx';
import { WorkforceDesk } from './WorkforceDesk.jsx';
import { Decisions } from './Decisions.jsx';
import { journal, decisionRows } from './journal.js';
import { usd } from './money.js';
import {requestApproval,scenario as hiringScenario} from './decision.js';
import {targetGM} from './approvalFinance.js';
import { gateLabel } from './workflow.js';
import { ConfirmHost, ask } from './Confirm.jsx';
import { Skills } from './Skills.jsx';
import { Logo } from './Logo.jsx';
import { Gate, signOut } from './Login.jsx';
import { JobSummary } from './JobSummary.jsx';
import { BenchProfile } from './Resources.jsx';
import { Resources } from './Resources.jsx';
import './resources.css';
import { Journey, Handoff } from './HiringSteps.jsx';
import { shortlisted } from './hiringSteps.js';
import { Retention, RoundSettings, ReminderSettings } from './ProfileDecisions.jsx';
import { visibleNextStep } from './hiringSteps.js';
import { ApprovalList, ExecutiveMonitor, ExecutiveDiscussion } from './requests/Approval.jsx';
import { pendingOffers } from './requests/OfferReview.jsx';
import { TAQueue, ReleaseTasks, TATasks } from './TA.jsx';
import OverviewCharts, { OverviewNav, ceoHome } from './OverviewCharts.jsx';
import HiringOverview from './HiringOverview.jsx';
import { Workspace, ReviewInbox, reviewable } from './requests/Workspace.jsx';
import { Report } from './Report.jsx';
import { teamMean } from './bi.js';
import { Recruiting, Pipeline } from './Recruiting.jsx';
import { startPool, talent, sourceCapacity } from './decision.js';
import { Bell, Lock } from 'lucide-react';
import { peoplePages, lockedPages as disabledPages } from './locks.js';
import { FilterDropdown, ListEmpty, addedFilters, useFilterTypes } from './filters.jsx';
import { Access, PrivateFields } from './Access.jsx';
import {StaffingReview} from './StaffingReview.jsx';
import { assertWrite, canCreateCandidate, policyFor, roleList, users } from './access.js';
import {
  ApplicantActions,
  InterviewActions,
  NewApplicant,
  NewRequest,
  RequestActions,
} from './Connected.jsx';
import {
  Analytics,
  Attention,
  attention,
  Board,
  Cards,
  JobPlan, jobOptions, HiringQuantities,
  Layout,
  Mobility,
  Profile,
  Verification,
} from './Flows.jsx';
import { Applicant, IntakeSettings } from './Intake.jsx';
import { Language, language, useLanguage } from './i18n.js';
import { historyEntry } from './evaluation.js';
import {canReview as canReviewChange} from './requestControls.js';
import {identityCheck} from './identityReview.js';
import { cardScore, readyForOffer, roundState, upgrade } from './model.js';
import {
  Action,
  Assignments,
  Capacity,
  Checklist,
  Field,
  Forecast,
  Levels,
  Offer,
  Onboarding,
} from './Planning.jsx';
import { Review, Rules } from './Review.jsx';
import { Lobby, Room } from './Rooms.jsx';
import { InterviewRounds } from './InterviewRounds.jsx';
import { Facts, Records } from './ProfileUI.jsx';
import { dayOf, due, Schedule, Views } from './Schedule.jsx';
import { Calendar } from './Week.jsx';

function LanguagePicker() {
  const { lang, change } = useLanguage();
  return (
    <fieldset className="languages" aria-label="Language / Ngôn ngữ">
      {['vi', 'en'].map((id) => (
        <button
          type="button"
          key={id}
          lang={id}
          aria-pressed={lang === id}
          onClick={() => change(id)}
        >
          {id === 'vi' ? 'VIE' : 'ENG'}
        </button>
      ))}
    </fieldset>
  );
}

import {
  ArrowRight,
  Bookmark,
  BriefcaseBusiness,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileCheck2,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Columns3,
  Target,
  UserCheck,
  UserRoundSearch,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { liveData, readProfile } from './live.js';
import {RoundCredit} from './ProfileDecisions.jsx';
import { payLevel, rejectDestinations, rejectTo, profileFit, stuck } from './candidateFlow.js';
import { AfterHire, CandidateTabs, FitReview, FitScore, JobPipeline } from './CandidateReview.jsx';
import {
  advance,
  allocate,
  available,
  coverage,
  date,
  dueLabel,
  eligible,
  gap,
  matchedSkills,
  roles,
  split,
  stages,
  allStages,
  outcomes,
  closed,
  stageKey,
  interviewRound,
} from './model.js';
import './style.css';
import './refinements.css';
import './components.css';
import './applications.css';

const pages = {
  overview: ['Overview', LayoutDashboard],
  demand: ['Business demand', Target],
  bench: ['Bench', UsersRound],
  mobility: ['Internal mobility', UserCheck],

  allocation: ['Allocation', CalendarRange],
  skills: ['Skills matrix', Layers],
  positions: ['Positions', BriefcaseBusiness],
  candidates: ['Candidates', Users],
  interviews: ['Interviews', CalendarDays],
  offers: ['Offers', FileCheck2],
  onboarding: ['Onboarding', UserCheck],
  talent: ['Talent pool', Bookmark],
  approvals: ['Approvals', Inbox],
  settings: ['Settings', Settings2],
};
const groups = [
  ['Workspace', 'overview', 'approvals'],
  ['Workforce', ...peoplePages],
  ['Recruitment', 'demand', 'positions', 'candidates', 'interviews', 'offers', 'onboarding', 'talent'],
  ['Administration', 'settings'],
];
const baseKey = 'seta-workforce-sandbox-v2';
const uid = () => crypto.randomUUID();
const sum = (a, k) => Math.round(a.reduce((n, x) => n + x[k], 0) * 100) / 100;
const initial = () => {
  const url = new URL(location.href);
  return {
    page: url.pathname === '/reports' ? 'overview' : url.pathname.split('/')[1] || 'overview',
    section: url.pathname === '/reports' ? 'hiring' : null,
    ...(url.pathname === '/attention' ? { page: 'overview', modal: 'notifications' } : {}),
    ...Object.fromEntries(url.searchParams),
  };
};
function avatar(name) {
  return (
    <span className={`avatar a${name.charCodeAt(0) % 5}`}>
      {name
        .split(' ')
        .map((s) => s[0])
        .slice(0, 2)
        .join('')}
    </span>
  );
}
function Tag({ children }) {
  const { tr } = useLanguage();
  return (
    <span className={`tag ${String(children).toLowerCase().replaceAll(' ', '-')}`}>
      {tr(children)}
    </span>
  );
}
// Name only: the row's other columns carry the role, project and source.
function Person({ p }) {
  return (
    <span className="person">
      {avatar(p.name)}
      <strong>{p.name}</strong>
    </span>
  );
}
function Title({ children, action }) {
  return (
    <div className="title">
      <h2>{children}</h2>
      {action}
    </div>
  );
}
function Meter({ a, b, c }) {
  const { staffing } = useLanguage();
  const total = a + b + c;
  return (
    <span className="meter" title={staffing(a, b, c)}>
      {[a, b, c].map(
        (v, i) =>
          v > 0 && (
            <i
              key={['staffed', 'potential', 'needed'][i]}
              className={`tone${i}`}
              style={{ width: `${(v / total) * 100}%` }}
            />
          ),
      )}
    </span>
  );
}
function JobTabs({ panes,initial,editOnly }) {
  const { lang } = useLanguage();
  const names = {
    request: lang === 'vi' ? 'Yêu cầu' : 'Request',
    people: lang === 'vi' ? 'Nhân sự' : 'People',
    manage: editOnly ? (lang === 'vi' ? 'Sửa JD và phỏng vấn' : 'Edit JD and interviews') : (lang === 'vi' ? 'Điều chỉnh' : 'Manage'),
    proposal: lang === 'vi' ? 'Đề xuất' : 'Proposal',
    pipeline: lang === 'vi' ? 'Ứng viên' : 'Candidates',
  };
  const shown = panes.filter(([, body]) => body);
  const [tab, set] = useState(initial||shown[0]?.[0]);
  const current = shown.some(([id]) => id === tab) ? tab : shown[0]?.[0];
  return (
    <>
      {shown.length > 1 && (
        <div className="jobTabs" role="tablist">
          {shown.map(([id]) => (
            <button
              type="button"
              key={id}
              role="tab"
              aria-selected={id === current}
              tabIndex={id === current ? 0 : -1}
              onClick={() => set(id)}
              onKeyDown={(event) => {
                const tabs = [...event.currentTarget.parentElement.children];
                const index = tabs.indexOf(event.currentTarget);
                const next = {
                  ArrowLeft: (index + tabs.length - 1) % tabs.length,
                  ArrowRight: (index + 1) % tabs.length,
                  Home: 0,
                  End: tabs.length - 1,
                }[event.key];
                if (next == null) return;
                event.preventDefault();
                set(shown[next][0]);
                tabs[next].focus();
              }}
            >
              {names[id]}
            </button>
          ))}
        </div>
      )}
      {shown.map(([id, body]) => (
        <div key={id} role="tabpanel" data-pane={id} aria-label={names[id]} hidden={id !== current}>
          {body}
        </div>
      ))}
    </>
  );
}

function Modal({ children, close, title, wide, workspace }) {
  const { tr } = useLanguage();
  const ref = React.useRef();
  React.useLayoutEffect(() => {
    const d = ref.current;
    const opener = document.activeElement;
    d.showModal();
    // The browser focuses the close button; a dialog can name a better first field.
    d.querySelector('[data-autofocus]')?.focus();
    return () => {
      d.close();
      if (opener?.isConnected && opener !== document.body)
        opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={workspace ? 'requestDialog' : wide ? 'wide' : ''}
      aria-label={tr(title)}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current && e.clientX < ref.current.getBoundingClientRect().left)
          close();
      }}
    >
      <div className="modalhead">
        <h2>{tr(title)}</h2>
        <button type="button" className="icon" aria-label={tr('Close')} onClick={close}>
          <X />
        </button>
      </div>
      <div className="inside">{children}</div>
    </dialog>
  );
}
function Table({ sorting, head, labels = {}, rows, open, expandedRows, region, empty = 'No results for these filters.' }) {
  const { tr, lang } = useLanguage();
  return rows.length ? (
    <div className="scroll" role={region ? "region" : undefined} tabIndex={region ? 0 : undefined} aria-label={region}>
      <table className="dataTable">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} data-col={h} aria-sort={sorting?.order?.key===h ? (sorting.order.dir===1?'ascending':'descending') : undefined}>
                {sorting ? <button type="button" className="sortColumn" onClick={()=>sorting.toggle(h)}>
                  {labels[h] || tr(h)}<span aria-hidden="true" />
                </button> : labels[h] || tr(h)}
              </th>
            ))}
            {open && <th data-col="open" aria-label={lang === 'vi' ? 'Mở' : 'Open'} />}
          </tr>
        </thead>
        <tbody>
          {rows.map(([id, ...cells]) => (
            <tr
              key={id}
              className={expandedRows?.has(id) ? 'interactive applicationChild' : open ? 'interactive' : ''}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && e.key === 'Enter') open?.(id);
              }}
              onClick={() => open?.(id)}
            >
              {cells.map((c, i) => (
                <td key={head[i]} data-label={i && typeof head[i] === 'string' ? labels[head[i]] || tr(head[i]) : undefined}>
                  {!i && open ? (
                    <button type="button" className="rowbutton" aria-expanded={c?.props?.['aria-expanded']}>
                      {c}
                    </button>
                  ) : (
                    c
                  )}
                </td>
              ))}
              {open && (
                <td>
                  <ChevronRight size={15} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="empty">{tr(empty)}</div>
  );
}
function App() {
  const [route, R] = useState(initial),
    [sample] = useState(() => !route.mode && ticketSamples.includes(route.sample) ? route.sample : ''),
    key = sample ? baseKey + '-' + sample : baseKey,
    [db, D] = useState(() => upgrade(JSON.parse(localStorage.getItem(key) || 'null') || seedTicket(sample))),
    [server, S] = useState(null),
    [err, E] = useState(''),
    [message, M] = useState(''),
    [menu, N] = useState(false),
    [rev, refresh] = useState(0);
  const lang = (route.lang || localStorage.getItem('seta-language')) === 'vi' ? 'vi' : 'en';
  const i18n = language(lang, (value) => {
    localStorage.setItem('seta-language', value);
    go({ lang: value }, true);
  });
  const { tr, event, result, locale } = i18n;
  const live = ['live', 'booking', 'operations'].includes(route.mode),
    access = live ? null : policyFor(db, route.role || 'ta_manager'),
    role = live ? server?.role : access.role;
  const [, tick] = useState(0);
  useEffect(() => {
    if (live || !['Recruiter', 'TA Manager'].includes(role)) return;
    const timer = setInterval(() => tick((x) => x + 1), 60000);
    return () => clearInterval(timer);
  }, [role, live]);
  const member = live ? role === 'Member' : access.member,
    hm = live ? role === 'Hiring Manager' : access.has('hiring_manager'),
    rec = role === 'Recruiter',
    admin = live ? role === 'Super Admin' : access.can('settings'),
    manage = !live && access.can('manage') && access.can('candidates'),
    plan = !live && access.can('plan') && (access.can('positions') || access.can('demand')),
    create = !live && access.can('create') && access.can('demand'),
    canAdd = !live && canCreateCandidate(access),
    canReview = (gate) =>
      !live &&
      access.can('approvals') &&
      access.can({ CPO: 'budget', CEO: 'exception', 'TA Manager': 'ta' }[gate]) &&
      (gate !== 'TA Manager' || access.field('offer') === 2) &&
      (gate !== 'CPO' || access.field('budget') === 2);
  const recruitmentOnly = peoplePages.every(k => disabledPages.has(k));
  const allowed = (k) => (!live || !!server) && !(peoplePages.includes(k) && disabledPages.has(k)) && (
    k === 'mobility'
      ? !live && access.can(k)
      : live
        ? k === 'overview' ||
          (k === 'settings'
            ? server.admin
            : k === 'approvals'
              ? server.approval
              : ['bench', 'allocation', 'skills'].includes(k)
                ? server.staff
                : ['positions', 'demand'].includes(k)
                  ? server.req
                  : server.hire)
        : access.can(k));
  // Members reach candidates only through the interviews they sit on.
  const lockedPages = live ? new Set([...disabledPages, "skills"]) : disabledPages;
  const hiringPage = k => k === 'positions' || k === 'demand';
  const defaultHiringPage = rec && allowed('positions') ? 'positions' : allowed('demand') ? 'demand' : 'positions';
  const inNav = (k) => allowed(k) && (!hiringPage(k) || k === defaultHiringPage) && !(member && !live && k === 'candidates');
  // Where someone lands when the overview, or the page they asked for, is not open to them.
  const home =
    groups.flatMap(([, ...items]) => items).find((k) => inNav(k) && !lockedPages.has(k)) ||
    'overview';
  const page =
    (!live || server) &&
    Object.hasOwn(pages, route.page) &&
    allowed(route.page) &&
    !lockedPages.has(route.page)
      ? route.page
      : home;
  // Only CPO and CEO approve there; for everyone else the same page is their list of requests.
  // A member sees only their own records, so the pages are named as theirs.
  const own = { overview: 'My work', skills: 'My skills', allocation: 'My project schedule' };
  const titleOf = (k) =>
    hiringPage(k) ? 'Business demand' : k === 'approvals' && !['CPO', 'CEO'].includes(role)
      ? 'Hiring requests'
      : (member && !live && own[k]) || pages[k][0];
  const pageTitle = tr(titleOf(page));
  // A page this role cannot open: say so and land on the overview, not on a silent swap.
  const blocked = (!live || server) && route.page && route.page !== page;
  useEffect(() => {
    if (!blocked) return;
    // Opening the app with no page asks for the overview; when that is locked, just land on home.
    if (route.page !== 'overview')
      M({
        error: lockedPages.has(route.page)
          ? lang === 'vi'
            ? 'Màn này đang tạm khoá.'
            : 'This screen is locked for now.'
          : home === 'overview'
            ? lang === 'vi'
              ? 'Bạn không có quyền mở trang này. Đã chuyển về Tổng quan.'
              : 'You cannot open that page. Showing the overview.'
            : lang === 'vi'
              ? 'Bạn không có quyền mở trang này.'
              : 'You cannot open that page.',
      });
    go(peoplePages.includes(route.page) ? { page: home, modal: null, id: null, section: null } : { page: home }, true);
  }, [blocked]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `${pageTitle} | Talent Radar`;
  }, [lang, pageTitle]);
  const go = (change, replace = false) => {
    const changingPanel = 'modal' in change || ('id' in change && change.id !== route.id);
    const data = { ...route, lang,
        ...(changingPanel ? { roundAction: null, focusRound: null, fromApplication: null } : {}),
        ...change },
      p = data.page;
    delete data.page;
    const q = new URLSearchParams(Object.entries(data).filter(([, v]) => v != null && v !== ''));
    history[replace ? 'replaceState' : 'pushState'](
      {},
      '',
      `/${p === 'overview' ? '' : p}${q.size ? `?${q}` : ''}`,
    );
    R(initial());
    N(false);
  };
  const nav = (page, opts = {}) => {
    go({
      page: lockedPages.has(page) ? home : page,
      event:null, raMonth: null, allocationJob: null, matchId: null,
      effort: null,
      appointment: null,
      sort: null,
      stage: null,
      q: null,
      source: null,
      skill: null,
      mine: null,
      job: null,
      modal: null,
      id: null,
      filter: null,
      layout: null,
      section: null,
      period: null,
      fromReport: null,
      updated: null,
      booked: null,
      slot: null,
      platform: null,
      calendars: null,
      ...addedFilters,
      ...opts,
    });
    if (page !== 'approvals' || route.page !== page) window.scrollTo(0, 0);
  };
  const open = (modal, id) =>
      go({
        modal,
        id,
        event:null, raMonth: null, allocationJob: null, matchId: null,
        effort: null,
        slot: null,
        platform: null,
        appointment: null,
      }),
    returnToRounds = (focusRound = route.appointment || route.id) =>
      go({ modal: 'candidate', id: route.id, appointment: null, focusRound }, true),
    close = () => route.fromApplication && route.modal === 'interview'
      ? go({ modal: 'candidate', appointment: null, fromApplication: null }, true)
      : route.roundAction && ['interview','schedule'].includes(route.modal)
      ? returnToRounds() :
      go({ modal: null, id: null, raMonth: null, allocationJob: null, matchId: null, effort: null, appointment: null }, true);
  useEffect(() => {
    const pop = () => R(initial()),
      sync = (e) => {
        if (e.key === key && e.newValue) D(upgrade(JSON.parse(e.newValue)));
      };
    window.addEventListener('popstate', pop);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('popstate', pop);
      window.removeEventListener('storage', sync);
    };
  }, []);
  useEffect(() => {
    let ok = true;
    S(null);
    E('');
    if (live)
      liveData(rev)
        .then((d) => {
          if (ok) S(d);
        })
        .catch((e) => {
          if (ok) E(e.message);
        });
    return () => {
      ok = false;
    };
  }, [live, rev]);
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => M(''), 3500);
      return () => clearTimeout(id);
    }
  }, [message]);
  useEffect(() => {
    const fn = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        open('search');
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  });
  if (live && !server)
    return (
      <Language.Provider value={i18n}>
        <div className="loading">
          <LanguagePicker />
          {event(err || 'Loading your workspace…')}
          {err && (
            <>
              <a href="http://localhost:5175/login">{tr('Sign in')}</a>
              <button type="button" onClick={() => refresh(rev + 1)}>
                {tr('Retry')}
              </button>
              <a href={`/?lang=${lang}`}>{tr('Open sample workspace')}</a>
            </>
          )}
        </div>
      </Language.Provider>
    );
  const visible = live ? server : access.data;
  // Command payloads are for write validation only. Notes may belong to another scope.
  const screenDb = live ? db : { ...db, ...visible, decisions: decisionRows(db,visible.jobs,access) };
  if (!live) for (const key of ['identityReviews','identityEvent','controlEvent','reopenEvent','recallEvent','cancelEvent','joiningEvent','creditEvent','transferEvent','profileEvent']) delete screenDb[key];
  const { people, candidates, jobs } = visible;
  const active = coverage(
    jobs.filter((j) =>
      ['Approved', 'Hiring Manager', 'TA Manager', 'CEO', 'CPO', 'HRM'].includes(j.gate),
    ),
    people,
  );
  const pending = jobs.filter(
    (j) =>
      !live && (j.cancelRequest||j.revisionRequest)
       ? (j.cancelRequest||j.revisionRequest).status==='pending' && canReviewChange(access,j,(j.cancelRequest||j.revisionRequest).reviewer)
       : (['TA Manager', 'CEO', 'CPO', 'HRM'].includes(j.gate) || j.changeSource || j.amendment) &&
      (live
        ? server.permissions.includes(
            j.gate === 'CEO' ? 'hiring.requisition.approve_ceo' : 'hiring.requisition.approve_hrm',
          )
        : canReview(j.amendment?.gate || j.changeSource?.gate || j.gate)),
  );
  const internal =
    live || !allowed('interviews')
      ? []
      : visible.moves
          .filter((m) => (member ? m.pid === access.person : jobs.some((j) => j.id === m.job)))
          .map((m) => ({
            ...m,
            internal: true,
            name: visible.people.find((p) => p.id === m.pid)?.name,
            title: visible.jobs.find((j) => j.id === m.job)?.title,
          }));
  const meetings = live
    ? server.meetings.map((m) => ({
        ...candidates.find((c) => c.id === m.application_id),
        id: m.id,
        app: m.application_id,
        name: m.candidate_name,
        title: m.requisition_title,
        meeting: m.scheduled_at,
        status: m.status,
        scheduledBy: m.scheduled_by_name,
        round: m.round,
        version: m.version,
        result: m.result,
        panel: m.panel,
        note: m.note,
        reason: m.outcome_reason,
        feedback: m.feedback_note,
        duration: m.duration_minutes,
        link: m.meeting_link,
        mode: m.mode,
        location: m.mode === 'onsite' ? m.note : null,
      }))
    : [...candidates, ...internal]
        .flatMap((c) => [
          ...(c.meeting ? [c] : []),
          ...(c.previousMeetings || []).map((m) => ({
            ...c, cards: null, feedback: null, scheduledBy: null, roomId: null, link: null,
            status: 'Scheduled', duration: 60, invitation: null,
            result: null, recommendation: null, reason: null, ...m, app: c.id,
          })),
        ])
        .filter((m) => !member || m.internal || m.panel?.some((p) => p.user_id === access.person))
        .map((m) =>
          member && m.internal
            ? {
                ...m,
                result: null,
                feedback: null,
                reason: null,
                cards: null,
                recommendation: null,
              }
            : m,
        );
  const position = (c) =>
    jobs.find((j) => j.id === c.job) || {
      title: c.title || tr('Unassigned'),
      client: '',
      skills: c.requirements?.map((s) => s.skill_name) || [],
      minimum: Object.fromEntries((c.requirements || []).map((s) => [s.skill_name, s.level])),
    };
  const jobBy = (id) => active.find((j) => j.id === id) || jobs.find((j) => j.id === id);
  const candidate = candidates.find((c) => c.id === route.id),
    job = jobBy(route.id),
    worker = people.find((p) => p.id === route.id);
  // Serialize the revision check and local commit across tabs where Web Locks are available.
  const write = (...args) => navigator.locks?.request
    ? navigator.locks.request(key,()=>commit(...args))
    : commit(...args);
  const commit = (msg, fn, after = close) => {
    if (live) return;
    try {
      const current = JSON.parse(localStorage.getItem(key) || 'null');
      if (current && (current.revision || 0) !== (db.revision || 0)) {
        D(upgrade(current));
        throw Error('Record changed or unavailable. Refresh and review.');
      }
      const next = structuredClone(db);
      fn(next);
      // A message can be worked out from the result, so it names what actually happened.
      if (typeof msg === 'function') msg = msg(next);
      const previous = new Map(db.candidates.map((c) => [c.id, c]));
      for (const c of next.candidates)
        if (
          !previous.has(c.id) ||
          JSON.stringify({ ...c, owner: null }) !==
            JSON.stringify({ ...previous.get(c.id), owner: null })
        )
          {
            const old=previous.get(c.id);
            c.updatedAt=Date.now();
            if(!old || ['stage','meeting','screen','offer','status','cards','job'].some(k=>JSON.stringify(old[k])!==JSON.stringify(c[k]))) c.activityAt=c.updatedAt;
            else c.activityAt=old.activityAt||old.updatedAt||Date.parse(old.since+'T00:00');
          }
      if (msg !== 'Sample restored' || !admin) assertWrite(db, next, access, { recruitmentOnly });

      if(msg !== 'Sample restored') journal(db,next,role,access.user?.name);
      upgrade(next);
      next.revision = (db.revision || 0) + 1;
      next.log.unshift({
        id: uid(),
        role: access.user?.name || role,
        msg,
        time: new Date().toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' }),
        timestamp: Date.now(),
      });
      localStorage.setItem(key, JSON.stringify(hiringSnapshot(next)));
      D(next);
      after();
      M(msg);
    } catch (e) {
      // Shown in the page, in the app's language.
      M({ error: tr(e.message) });
    }
  };
  const edit = (c, msg, fn, after) =>
    write(
      msg,
      (n) => {
        const x = (c.internal ? n.moves : n.candidates).find((v) => v.id === c.id);
        fn(x);
        x.events.unshift(msg);
      },
      after,
    );
  const search = (...fields) =>
    searchable(fields.flat().join(' ')).includes(searchable(route.q || ''));
  const filt = (k, v) => go({ [k]: v }, true);
  const query = (placeholder) => (
    <label className="search">
      <Search />
      <input
        aria-label={tr(placeholder)}
        value={route.q || ''}
        onChange={(e) => filt('q', e.target.value)}
        placeholder={tr(placeholder)}
      />
      {route.q && (
        <button
          type="button"
          className="icon"
          onClick={() => filt('q', '')}
          aria-label={tr('Clear search')}
        >
          <X />
        </button>
      )}
    </label>
  );
  const select = (k, label, options) => (
    <select aria-label={tr(label)} value={route[k] || ''} onChange={(e) => filt(k, e.target.value)}>
      <option value="">{tr(label)}</option>
      {options.map((o) => (
        <option key={o.id || o} value={o.id || o}>
          {['source', 'owner', 'level', 'recruiter', 'round'].includes(k) ? tr(o) : o.title || o}
        </option>
      ))}
    </select>
  );
  const reset = (
    <button
      type="button"
      className="link"
      onClick={() =>
        go(
          {
            q: null,
            filter: route.fromReport === 'hiring' ? 'includingRejected' : null,
            stage: null,
            mine: null,
            job: null,
            source: null,
            skill: null,
            calendars: null,
            ...addedFilters,
          },
          true,
        )
      }
    >
      {tr('Reset')}
    </button>
  );
  const connected = live && route.mode === 'operations';
  const permit = (k) => connected && server.permissions.includes(k);
  const canAllocate = !recruitmentOnly && (live
    ? permit('pm.project.manage') && permit('pm.project.read') && server.rosterReady
    : access.can('assign') && allowed('allocation'));
  const canBook = live
    ? (route.mode === 'booking' || connected) && server.canBook
    : access.can('schedule') && allowed('interviews');
  const data = {
    sample,lang,connected,recruitmentOnly,
    notifyUpdate: () => refresh((v) => v + 1),
    permit,
    canAllocate,
    saved: (target, opts = {}) => {
      if (target) nav(target, opts);
      else close();
      refresh((v) => v + 1);
      M('Saved');
    },
    canBook,
    returnToRounds: route.roundAction ? returnToRounds : null,
    scheduled: (start, booked) => {
      if (route.roundAction) returnToRounds(booked);
      else nav('interviews', {
        view: route.view,
        day: start.slice(0, 10),
        booked,
        month: null,
        span: route.span === 'work' ? 'week' : route.span,
      });
      refresh((v) => v + 1);
      M('Interview scheduled');
    },
    route,
    role,
    access,
    canReview,
    poolProfiles:
      live || !create
        ? []
        : db.candidates
            .filter(
              (c) =>
                c.pool && !hiddenReason(c,db.profilePolicy) &&
                matchable(c) &&
                (visible.candidates.some((x) => x.id === c.id) ||
                  (hm && (!access.user || access.user.scope === 'default'))),
            )
            .map(
              ({ id, name, skills, levels, experience, grade, seniority, years, available }) => ({
                id,
                name,
                skills,
                levels,
                experience,
                grade,
                seniority,
                years,
                available,
              }),
            ),
    talentMatches: (j) =>
      talent({...db,candidates:db.candidates.filter(c=>!hiddenReason(c,db.profilePolicy) && (
        visible.candidates.some(x=>x.id===c.id) ||
        (hm && access.can('create') && (!access.user || access.user.scope==='default'))
      ))},j)
        .map(({ name, id, skills, since, fit, grade, seniority, available }) => ({
          grade,
          seniority,
          available,
          fit,
          name: visible.candidates.some((x) => x.id === id)
            ? name
            : 'Talent Pool #' + id.slice(0, 6),
          id,
          skills,
          since,
        })),

    create,
    canAdd,
    // Level only, worked out on the full record: the screen's own copy has no rate or ceiling.
    payLevelOf: (id, salary) =>
      live ? null : payLevel(db, db.jobs.find((x) => x.id === id), salary),
    changeRole: (v) => changeRole(v),
    db: screenDb,
    checkIdentity:live?null:v=>identityCheck(db,visible.candidates,v),
    identityQueue:live||!access.has('ta_manager')||!access.can('ta')||access.field('contact')!==2?[]:
      (db.identityReviews||[]).filter(x=>!x.closed).map(x=>({id:x.id,matches:identityCheck(db,visible.candidates,x)?.matches||[]})),
    live,
    server,
    member,
    hm,
    rec,
    admin,
    manage,
    plan,
    visible,
    people,
    candidates,
    jobs,
    active,
    pending,
    offersPending: access ? pendingOffers({ candidates, access, allowed, live }) : [],
    internal,
    meetings,
    position,
    jobBy,
    candidate,
    job,
    worker,
    write,
    edit,
    search,
    filt,
    query,
    select,
    reset,
    go,
    nav,
    open,
    close,
    allowed,
    page,
  };
  const unread = live ? 0 : attention(data).filter((n) => !n.read).length;
  if (route.room && !live && allowed('interviews'))
    return (
      <Language.Provider value={i18n}>
        <Lobby d={data} />
      </Language.Provider>
    );
  const changeRole = (v) => {
    go({
      page: 'overview',
      role: v,
      access: null,
      mode: null,
      modal: null,
      id: null,
      q: null,
      mine: null,
      job: null,
      stage: null,
      source: null,
      skill: null,
      ...addedFilters,
      filter: null,
      layout: null,
      section: null,
      period: null,
      fromReport: null,
      updated: null,
      booked: null,
      slot: null,
      platform: null,
      calendars: null,
    });
    M('');
  };
  const action =
    page === 'overview' &&
    !live &&
    role === 'TA Manager' &&
    route.section !== 'mine' &&
    canReview('TA Manager')
      ? ['Review staffing requests', 'approvals']
      : page === 'overview' &&
          !live &&
          canAdd &&
          (rec || (role === 'TA Manager' && route.section === 'mine'))
        ? ['Add candidate', 'add']
        : page === 'allocation' && canAllocate
          ? ['New allocation', 'assign']
          : ['positions', 'demand'].includes(page) && permit('hiring.requisition.open')
            ? ['New demand', 'live-create']
            : page === 'candidates' && permit('hiring.candidate.create')
              ? ['Add candidate', 'live-add']
              : page === 'interviews' && canBook && route.view !== 'calendar'
                ? ['Schedule interview', 'schedule']
                : page === 'settings'
                  ? null
                  : page === 'candidates' && canAdd
                    ? ['Add candidate', 'add']
                    : ['demand', 'positions'].includes(page) && create
                      ? ['New demand', 'create']
                      : null;
  return (
    <Language.Provider value={i18n}>
      <div className={`app ${menu ? 'expanded' : ''}`}>
        {menu && (
          <button
            type="button"
            aria-label={tr('Dismiss navigation')}
            className="shade"
            onClick={() => N(false)}
          />
        )}
        <aside>
          <Logo className="brand" />
          <nav>
            {groups.map(
              ([name, ...items]) =>
                items.some(inNav) && (
                  <section key={name}>
                    <h4>{tr(name)}</h4>
                    {items.filter(inNav).map((k) => {
                      const [, Icon] = pages[k],
                        label = titleOf(k);
                      return (
                        <button
                          type="button"
                          key={k}
                          aria-current={(page === k || (hiringPage(page) && hiringPage(k))) && !lockedPages.has(k) ? 'page' : undefined}
                          disabled={lockedPages.has(k)}
                          title={lockedPages.has(k) ? tr('Locked for now') : undefined}
                          onClick={() => nav(k)}
                        >
                          <Icon />
                          <span className="navText">{tr(label)}</span>
                          {lockedPages.has(k) && <Lock className="navLock" aria-label={tr('Locked for now')} />}
                          {k === 'approvals' && pending.length + data.offersPending.length > 0 && (
                            <b>{pending.length + data.offersPending.length}</b>
                          )}
                        </button>
                      );
                    })}
                  </section>
                ),
            )}
          </nav>
          <div className="profile">
            {avatar(live ? server.name : access.user?.name || role)}
            <div>
              <strong title={live ? server.name : access.user?.name || tr(role)}>
                {live ? server.name : access.user?.name || tr(role)}
              </strong>
              <small>{tr(live ? role : 'Sample workspace')}</small>
            </div>
            <button type="button" className="icon signOut" aria-label={tr('Sign out')} title={tr('Sign out')} onClick={signOut}>
              <LogOut />
            </button>
          </div>
        </aside>
        <div className="workspace">
          <header>
            <button
              type="button"
              className="icon mobile"
              onClick={() => N(true)}
              aria-label={tr('Menu')}
            >
              <Menu />
            </button>
            <span className="crumb" />
            <LanguagePicker />
            {!live && historyPeople(access).length > 0 && (
              <button className="icon" type="button" aria-haspopup="dialog"
                title={lang === 'vi' ? 'Lịch sử dự án' : 'Project history'}
                aria-label={lang === 'vi' ? 'Lịch sử dự án' : 'Project history'}
                onClick={() => open('projects')}><BriefcaseBusiness /></button>
            )}
            {!live && (
              <button
                type="button"
                className="icon bell"
                aria-haspopup="dialog"
                aria-expanded={route.modal === 'notifications'}
                aria-label={tr('Notifications')}
                onClick={() => open('notifications')}
              >
                <Bell />
                {unread > 0 && <b>{unread}</b>}
              </button>
            )}
            <button type="button" className="cmd" onClick={() => open('search')}>
              <Search />
              {tr('Search')} <kbd>{tr('⌘ K')}</kbd>
            </button>
            <select
              className="mode"
              aria-label={tr('Workspace')}
              value={live ? route.mode : 'sample'}
              onChange={(e) => {
                location.href =
                  '/' +
                  (page === 'overview' ? '' : page) +
                  '?lang=' +
                  lang +
                  (e.target.value !== 'sample' ? `&mode=${e.target.value}` : '');
              }}
            >
              <option value="sample">{tr('Sample data')}{sample && ' / ' + sample}</option>
              <option value="operations">{tr('Edit live data')}</option>
              <option value="booking">{tr('Book live interviews')}</option>
              <option value="live">{tr('View live data')}</option>
            </select>
            {live ? (
              <button type="button" onClick={() => refresh(rev + 1)}>
                <RotateCcw />
                {tr('Refresh')}
              </button>
            ) : (
              <>
                <select
                  className="roles"
                  aria-label={tr('Test role')}
                  value={access.identity}
                  onChange={(e) => changeRole(e.target.value)}
                >
                  {roleList(db).map((r) => (
                    <option key={r.id} value={r.id}>
                      {tr(r.name)}
                    </option>
                  ))}
                  {!users(db).some((u) => u.name === 'Mai Tran') && (
                    <option value="sample-mai">Mai Tran</option>
                  )}
                  {users(db)
                    .filter((u) => !u.disabled)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  {!access.assigned.length && (
                    <option value={access.identity}>{tr('No access')}</option>
                  )}
                </select>
                {admin && (
                  <button
                    type="button"
                    className="icon"
                    title={tr('Reset sample data')}
                    aria-label={tr('Reset sample data')}
                    onClick={() => open('reset')}
                  >
                    <RotateCcw />
                  </button>
                )}
              </>
            )}
          </header>
          <main
            className={page === 'overview' && recruitmentOnly ? 'overviewPage' : page === 'interviews' && route.view === 'calendar' ? 'calendarPage' : (hiringPage(page) || ['candidates','talent','offers','onboarding','interviews'].includes(page)) ? 'listingPage' : ''}
          >
            <div className="pagehead">
              <div>
                <h1>
                  {tr(
                    page === 'overview'
                      ? member
                        ? 'My work'
                        : rec
                          ? live
                            ? 'Recruitment desk'
                            : 'My recruitment desk'
                          : !live && role === 'TA Manager'
                            ? 'Recruitment management'
                            : hm
                              ? 'Team staffing'
                              : admin
                                ? 'Workspace activity'
                                : 'Workforce overview'
                      : titleOf(page),
                  )}
                </h1>
              </div>
              {page === 'overview' && recruitmentOnly && !route.section && ['CEO','CPO'].includes(role) &&
                !ceoHome(data) && allowed('approvals') && pending.length + data.offersPending.length > 0 && (
                  <button className="primary" onClick={() => nav('approvals')}>
                    <Inbox />{lang === 'vi' ? 'Chờ duyệt' : 'Pending approvals'} ({pending.length + data.offersPending.length})
                  </button>
                )}
              {action && (
                <button
                  type="button"
                  className={hiringPage(page) ? 'primary hiringCreate' : 'primary'}
                  aria-label={tr(action[0])}
                  onClick={() =>
                    action[1] === 'approvals'
                      ? nav('approvals')
                      : action[1] === 'add' && route.section === 'mine'
                        ? go({ modal: 'add', mine: access.user?.name || 'TA Manager' })
                        : open(action[1])
                  }
                >
                  {action[1] === 'approvals' ? <Inbox /> : <Plus />}
                  <span>{tr(action[0])}</span>
                </button>
              )}
            </div>
            {page==='overview' && (recruitmentOnly || (!live && role === 'CPO' && allowed('approvals'))) && !lockedPages.has(page) && <OverviewNav d={data}/>}
            {live && server.errors.length > 0 && (
              <ul className="notice" role="alert">
                {[...new Set(server.errors.map(event))].map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            )}
            {live && (
              <p className="live">
                {tr(
                  connected
                    ? 'Changes are saved to the server.'
                    : route.mode === 'booking' && canBook
                      ? 'You can book live interviews.'
                      : 'Live data is read only.',
                )}{' '}
                <a
                  href={
                    'http://localhost:5175/' +
                    ([
                      'positions',
                      'candidates',
                      'interviews',
                      'offers',
                      'talent',
                      'approvals',
                      'settings',
                    ].includes(page)
                      ? page
                      : '')
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {tr('Open Hiring to make changes ↗')}
                </a>
              </p>
            )}
            {!live && !access.assigned.length ? (
              <p>{tr('No access')}</p>
            ) : lockedPages.has(page) ? (
              <p>{tr('The screens for this role are locked for now.')}</p>
            ) : page === 'overview' && route.section === 'decisions' && !live && role === 'CPO' && allowed('approvals') ? (
              <Decisions key={route.event || access.identity} d={data}/>
            ) : page === 'overview' && recruitmentOnly && !route.section && !ceoHome(data) ? (
              <OverviewCharts key={role} d={data} />
            ) : page === 'overview' && (!member || !live) ? (
              <Dashboard
                d={data}
                benchmark={
                  !live && rec && (!access.user || access.user.scope === 'default')
                    ? (range, demo) => teamMean(db, range, demo)
                    : null
                }
              />
            ) : (
              <Content {...data} />
            )}
          </main>
        </div>
        {route.modal && (
          <Panel
            key={[route.modal, route.id, route.role, db.accessHistory?.length].join('-')}
            {...data}
          />
        )}
        {message?.error ? (
          <div className="toast bad" role="alert">
            {message.error}
          </div>
        ) : (
          message && (
            <div className="toast" role="status">
              <Check />
              {result(message)}
            </div>
          )
        )}
        <ConfirmHost />
      </div>
    </Language.Provider>
  );
}
function inPeriod(c, period) {
  if (!['7', '30', '90', '365'].includes(period)) return true;
  const key = c.applied?.length === 10 ? c.applied : dayOf(c.applied);
  return key >= date(1 - Number(period)) && key <= date();
}
function Period({ d }) {
  const { tr, lang } = useLanguage();
  return (
    <select
      aria-label={tr('Application period')}
      value={d.route.period || ''}
      onChange={(e) => d.filt('period', e.target.value)}
    >
      <option value="">{tr('All application dates')}</option>
      {[7, 30, 90, 365].map((n) => (
        <option key={n} value={n}>
          {lang === 'vi' ? `Nộp trong ${n} ngày qua` : `Applied in last ${n} days`}
        </option>
      ))}
    </select>
  );
}
function ExecutiveWork({d}) {
  const {tr,lang}=useLanguage();
  const vi=lang==='vi';
  const offers=d.allowed('offers')?d.candidates.filter(c=>c.offer?.approver==='CEO'&&c.offer.decided).map(c=>({id:'offer-'+c.id,candidate:c.id,title:c.name,project:'Offer',time:c.offer.decided,gate:c.offer.state==='Returned'?'Returned':'Approved'})):[];
  const decisions=d.jobs.flatMap(j=>(j.history||[]).filter(h=>h.role==='CEO'&&!h.assignment&&!h.action).map((h,i)=>({...h,id:j.id+'-'+i,job:j.id,title:j.title,project:j.project||j.client}))).concat(offers).sort((a,b)=>new Date(b.time)-new Date(a.time));
  const tasks=attention(d).filter(n=>n.task && ![...d.pending,...d.offersPending].some(x=>x.id===(n.opts?.item||n.opts?.id)));
  const waiting=[...d.pending.map(j=>({j,id:j.id})),...d.offersPending.map(c=>({j:d.jobs.find(j=>j.id===c.job),id:c.id,c}))];
  return <div className="executiveWork">
    <section className="panel">
      <h2>{vi?'Chờ tôi duyệt':'Awaiting my approval'} <b>{waiting.length}</b></h2>
      {waiting.length===0&&<p>{vi?'Không còn mục chờ duyệt.':'No pending approvals.'}</p>}
      {waiting.map(({j,c,id})=>{
        const grant=j&&d.access.forJob(j);
        const rate=j?.amendment?.changes?.monthly??j?.monthly;
        const quantity=j?.amendment?.changes?.qty??j?.qty;
        const budget=j?.changeSource?.high??j?.amendment?.changes?.budget??j?.budget;
        const standard=!c&&!j.amendment&&!j.changeSource&&!j.cancelRequest&&!j.revisionRequest;
        const financial=standard&&['margin','budget','rate'].every(k=>grant.field(k)>0);
        const gm=financial?requestApproval(d.db,j).gm:null;
        const amount=financial?hiringScenario(j).revenue:rate*quantity*(j?.requiredPct??100)/100;
        const review=vi?'Xem và duyệt':'Review';
        return <button className="execReview" key={id} onClick={()=>standard&&j.workflow&&reviewable(d,j)?d.open('job',id):d.nav('approvals',{item:id})}>
          <span><strong>{c?c.name:j.title}</strong><small>{[c?'Offer · '+(j?.title||''):j?.project||j?.client,c?null:quantity+(vi?' người':' seats'),j?.due&&dueLabel(j.due)].filter(Boolean).join(' · ')}</small></span>
          {!c&&grant.field('rate')>0&&rate>0&&<span><small>{vi?'Doanh thu dự kiến/tháng':'Potential revenue/month'}</small><strong>{usd(amount)}</strong></span>}
          {!c&&grant.field('budget')>0&&budget>0&&<span><small>{vi?'Trần lương/người/tháng':'Salary cap/person/month'}</small><strong>{usd(budget)}</strong></span>}
          {Number.isFinite(gm)&&<span className={gm<targetGM(d.db)?'belowMargin':''}><small>{vi?'Biên gộp / mục tiêu':'Gross margin / target'}</small><strong>{+gm.toFixed(1)}% / {targetGM(d.db)}%</strong></span>}
          <b>{review} <ArrowRight size={16}/></b>
        </button>
      })}
      {tasks.map(n=><button key={n.id} className="workItem" onClick={()=>d.nav(n.page,n.opts)}>{tr(n.label)} · {n.name}<ArrowRight/></button>)}
    </section>
    <section className="panel">
      <h2>{vi?'Quyết định gần đây':'Recent decisions'}<button className="link" onClick={()=>d.nav('approvals',{section:'decisions'})}>{vi?'Lịch sử TA và CPO':'TA and CPO history'}</button></h2>
      {!decisions.length&&<p>{vi?'Chưa có quyết định nào.':'No decisions yet.'}</p>}
      {decisions.slice(0,8).map(e=><button className="workItem" key={e.id} onClick={()=>e.candidate?d.nav('offers',{modal:'candidate',id:e.candidate}):d.open('job',e.job)}><strong>{e.title} · {e.project}</strong><span>{e.gate==='Approved'?(vi?'Đã duyệt':'Approved'):tr(e.gate)} · {new Date(e.time).toLocaleDateString(vi?'vi-VN':'en-GB')}</span><ChevronRight/></button>)}
    </section>
    <FollowUps d={d}/><ActualsPanel d={d}/>
  </div>
}
function WorkQueue({ d }) {
  const { tr } = useLanguage();
  // Approvals belong here too, so this list agrees with the count on the menu.
  const tasks = attention(d).filter((n) => n.task);
  const [expanded, expand] = useState(false);
  return (
    <section
      className="panel hiringQueue"
      aria-hidden={d.route.modal === 'notifications' || undefined}
    >
      <h2>{tr('Action required')}</h2>
      {!tasks.length && <p>{tr('No outstanding items.')}</p>}
      {tasks.slice(0, expanded ? tasks.length : 5).map((n) => (
        <button key={n.id} type="button" className="workItem" onClick={() => d.nav(n.page, n.opts)}>
          <span>
            <b>{tr(n.label)}</b>
            <small>{n.name}</small>
          </span>
          <ArrowRight />
        </button>
      ))}
      {tasks.length > 5 && (
        <button className="link" onClick={() => expand(!expanded)}>
          {tr(expanded ? 'Show less' : 'Show all')}
        </button>
      )}
    </section>
  );
}
function Dashboard({ d, benchmark }) {
  const { tr, lang } = useLanguage();
  if (d.role === 'Hiring Manager' && !['bi', 'capacity', 'hiring'].includes(d.route.section))
    return <HiringOverview key={d.access?.identity || 'live'} d={d} />;
  const manager =
    !d.live && d.role === 'TA Manager' && d.access.can('ta') && d.allowed('approvals');
  const recruiting = (manager || (d.rec && !d.live)) && d.allowed('candidates');
  const analysis =
    !d.live &&
    ((d.member && !d.recruitmentOnly) ||
      (d.role === 'Super Admin'
        ? d.admin
        : d.allowed('candidates') &&
          ['Recruiter', 'TA Manager', 'Hiring Manager', 'CEO', 'CPO'].includes(d.role)));
  const reports = [
    ...(ceoHome(d) ? [['progress', lang === 'vi' ? 'Tiến độ và biên lợi nhuận' : 'Progress and margin']] : []),
    ...(analysis ? [['bi', lang === 'vi' ? 'Tình hình chung' : 'Summary']] : []),
    ...(!d.recruitmentOnly && d.allowed('demand') && !d.rec ? [['capacity', 'Staffing forecast']] : []),
    ...(!d.member && d.allowed('candidates') ? [['hiring', 'Hiring results']] : []),
  ];
  const work = [
    ['home', manager ? 'My team' : 'Summary'],
    ...(manager && recruiting ? [['mine', 'My work']] : []),
  ];
  const selected = [...work, ...reports].find(([key]) => key === d.route.section)?.[0] || 'home';
  const report = reports.some(([key]) => key === selected);
  const views = analysis || d.recruitmentOnly ? (report ? reports : work) : [...work, ...reports];
  if(d.recruitmentOnly && d.role==='CEO' && !d.live && !report && d.allowed('approvals')) return <ExecutiveWork d={d}/>;
  const apps = d.candidates.filter((c) => !c.pool && inPeriod(c, d.route.period));
  const sources = [...new Set(apps.map((c) => c.source))];
  const groups = [...new Set([...stages.slice(0, 6), ...apps.map((c) => c.stage)])];
  return (
    <>
      {analysis && !d.recruitmentOnly && (
        <div className="tabs dashboardTabs">
          <button
            type="button"
            aria-pressed={report}
            onClick={() => d.nav('overview', { section: 'bi' })}
          >
            {tr('Overview')}
          </button>
          <button
            type="button"
            aria-pressed={!report}
            onClick={() => d.nav('overview', { section: 'home' })}
          >
            {lang === 'vi' ? 'Công việc' : 'Work'}
          </button>
        </div>
      )}
      {views.length > 1 && (
        <div className={analysis ? 'viewOptions' : 'tabs dashboardTabs'}>
          {views.map(([k, label]) => (
            <button
              type="button"
              key={k}
              aria-pressed={selected === k}
              onClick={() => d.nav('overview', { section: k })}
            >
              {tr(label)}
            </button>
          ))}
        </div>
      )}
      {selected==='home' && !d.live && <><FollowUps d={d}/><Market d={d}/><HiringReport d={d}/><ActualsPanel d={d}/></>}
      {manager && selected === 'home' && <TATasks d={d} />}
      {!d.recruitmentOnly && d.hm && !d.live && d.allowed('demand') && <ReleaseTasks d={d} />}
      {selected === 'progress' ? (
        <OverviewCharts key={d.role} d={d} />
      ) : selected === 'bi' ? (
        <Report key={d.access.identity} d={d} benchmark={benchmark} />
      ) : selected === 'capacity' ? (
        <>
          {(manager || analysis) && <Outlook {...d} />}
          <Coverage d={d}/>
          <Forecast d={d} />
        </>
      ) : selected === 'hiring' ? (
        <>
          {!d.live && <HiringMilestones d={d}/>}
          <section className="panel tablepanel">
            <Title action={<Period d={d} />}>{tr('Recruitment by source')}</Title>
            <Table
              region={tr('Recruitment by source')}
              head={['Source', 'Applications', ...groups]}
              rows={[null, ...sources].map((source) => {
                const group = apps.filter((c) => source === null || source === c.source);
                return [
                  source ?? 'total',
                  <b key="label">{tr(source ?? 'All sources')}</b>,
                  ...['All', ...groups].map((stage) => {
                    const count = group.filter((c) => stage === 'All' || c.stage === stage).length;
                    return count ? (
                      <button
                        key={stage}
                        type="button"
                        className="metricLink"
                        aria-label={[tr(source ?? 'All sources'), tr(stage), count].join(', ')}
                        onClick={() =>
                          d.nav('candidates', {
                            source,
                            period: d.route.period,
                            fromReport: 'hiring',
                            stage: stage === 'All' ? null : stage,
                            filter: 'includingRejected',
                          })
                        }
                      >
                        {count}
                      </button>
                    ) : (
                      0
                    );
                  }),
                ];
              })}
            />
          </section>
          <Analytics d={d} apps={apps} Table={Table} />
        </>
      ) : recruiting ? (
        <Recruiting
          d={d}
          team={manager && selected === 'home'}
          key={d.access.identity + selected}
        />
      ) : (
        <Content {...d} />
      )}
    </>
  );
}

function Outlook({
  active,

  nav,
  people,
  pending,
  allowed,
  candidates,
  meetings,
}) {
  const { tr, fmt, lang, staffing } = useLanguage();
  const [hover, setHover] = useState(null);
  const [weeks, W] = useState(6);
  const [includeBench, setIncludeBench] = useState(true);
  const horizon = active.filter((j) => j.due && j.due <= date(weeks * 7));
  const jobs = includeBench ? horizon : horizon.map((j) => ({ ...j, missing: gap(j) }));
  const pendingSeats = sum(
    jobs.filter((j) => j.gate !== 'Approved'),
    'qty',
  );
  const total = sum(jobs, 'qty'),
    filled = sum(jobs, 'filled'),
    missing = sum(jobs, 'missing'),
    matches = Math.round((total - filled - missing) * 100) / 100;
  const timeline = Array.from({ length: weeks }, (_, i) => {
    const list = jobs.filter((j) => j.due && j.due <= date(7 * (i + 1)));
    return {
      dt: date(7 * (i + 1)),
      qty: sum(list, 'qty'),
      a: sum(list, 'filled'),
      c: sum(list, 'missing'),
    };
  });
  const peak = Math.max(4, ...timeline.map((x) => x.qty)),
    step = Math.ceil(peak / 4);
  const actions = [
    [pending.length, 'Approvals waiting', 'Review staffing requests', 'approvals', Inbox, {}],
    [
      active.filter((j) => j.gate === 'Approved' && j.missing && j.due && j.due <= date(14)).length,
      'Near-term gaps',
      'Uncovered positions due within 14 days',
      'demand',
      Clock3,
      { filter: 'urgent' },
    ],
    [
      people.filter(available).length,
      'Available talent',
      'Review internal matches',
      'bench',
      UserCheck,
      {},
    ],
    [
      meetings.filter((m) => due(m)).length,
      'Feedback due',
      'Past interviews without notes',
      'interviews',
      CalendarDays,
      { filter: 'due' },
    ],
    [
      candidates.filter((c) => c.stage === 'Attached').length,
      'New applications',
      'Start screening',
      'candidates',
      UserRoundSearch,
      { stage: 'Attached' },
    ],
  ];
  return (
    <div className="duo">
      <section className="panel outlook">
        <Title
          action={
            <div className="row">
              <label className="scenario">
                <input
                  type="checkbox"
                  checked={includeBench}
                  onChange={(e) => setIncludeBench(e.target.checked)}
                />
                {tr('Include bench')}
              </label>
              <select
                aria-label={tr('Forecast window')}
                value={weeks}
                onChange={(e) => {
                  setHover(null);
                  W(+e.target.value);
                }}
              >
                {[4, 6, 8].map((w) => (
                  <option key={w} value={w}>
                    {lang === 'vi' ? `${w} tuần tới` : `Next ${w} weeks`}
                  </option>
                ))}
              </select>
            </div>
          }
        >
          {tr('Staffing outlook')}
        </Title>
        {total ? (
          <section className="chart" aria-label={tr('Cumulative staffing by week')}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="gridline" style={{ bottom: `${i * 25}%` }}>
                <span>{step * i}</span>
              </div>
            ))}
            <svg
              className="forecast"
              viewBox="0 0 600 180"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {['total', 'internal', 'staffed'].map((series, index) => {
                const dx = 600 / (weeks - 1);
                const ys = timeline.map(
                  ({ qty, a, c }) => 180 - (180 * [qty, qty - c, a][index]) / (4 * step),
                );
                let line = `M0 ${ys[0]}`;
                for (let i = 1; i < weeks; i++) {
                  const mid = (i - 0.5) * dx;
                  line +=
                    ' C' +
                    mid +
                    ' ' +
                    ys[i - 1] +
                    ' ' +
                    mid +
                    ' ' +
                    ys[i] +
                    ' ' +
                    i * dx +
                    ' ' +
                    ys[i];
                }
                return (
                  <React.Fragment key={series}>
                    <path
                      d={`${line} V180 H0 Z`}
                      fill={['url(#shortfall)', 'var(--available)', 'var(--allocated)'][index]}
                    />
                    <path
                      d={line}
                      fill="none"
                      stroke={series === 'staffed' ? 'var(--primary)' : 'var(--accent)'}
                      strokeDasharray={series === 'staffed' ? undefined : '5 4'}
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                    />
                  </React.Fragment>
                );
              })}
              <defs>
                <pattern
                  id="shortfall"
                  width="7"
                  height="7"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(35)"
                >
                  <rect width="7" height="7" fill="var(--soft)" />
                  <path d="M0 0V7" stroke="#bac6d7" strokeWidth="2.4" />
                </pattern>
              </defs>
            </svg>
            {timeline.map(({ dt, qty, a, c }, i) => {
              const label = [fmt(dt), staffing(a, qty - a - c, c)].join(', ');
              return (
                <button
                  type="button"
                  className="point"
                  key={dt}
                  aria-label={label}
                  style={{ left: `${(i * 100) / (weeks - 1)}%`, width: `${90 / weeks}%` }}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => setHover(i)}
                >
                  <i style={{ bottom: `${(qty * 100) / (4 * step)}%` }} />
                  <small>{fmt(dt)}</small>
                  {hover === i && (
                    <span className={`tip ${i < weeks / 2 ? 'right' : 'left'}`}>{label}</span>
                  )}
                </button>
              );
            })}
          </section>
        ) : (
          <div className="empty">{tr('No demand in this period.')}</div>
        )}
        <div className="chartKey" aria-live="polite">
          {[
            [total, 'Requested headcount'],
            [filled, 'Staffed'],
            [matches, 'Internal matches'],
            [missing, 'Still needed'],
          ].map(([v, k], i) => (
            <span key={k}>
              {i > 0 && <i className={`dot tone${i - 1}`} />}
              {tr(k)}
              <b>{v}</b>
            </span>
          ))}
        </div>
        {active.some((j) => !j.due) && <small>{tr('Undated requests excluded.')}</small>}
        {jobs.length > 0 && (
          <details className="breakdown">
            <summary>
              <span className="breakdownTitle">
                <span>{tr('Show calculation by position')}</span>
                <span className="pendingSeats">
                  {pendingSeats
                    ? lang === 'vi'
                      ? `${pendingSeats} vị trí chờ duyệt`
                      : `${pendingSeats} ${pendingSeats === 1 ? 'position' : 'positions'} awaiting approval`
                    : tr('All positions approved')}
                </span>
              </span>
            </summary>
            <Table
              head={['Position', 'Requested', 'Assigned', 'Matches', 'Gap']}
              rows={jobs.map((j) => [
                j.id,
                <span key="title">
                  {j.title}
                  <small>
                    {j.client} <span className="metaValue">{tr(gateLabel(j))}</span>
                  </small>
                </span>,
                j.qty,
                j.filled,
                Math.round((j.qty - j.filled - j.missing) * 100) / 100,
                j.missing,
              ])}
              open={(id) => nav('demand', { modal: 'job', id })}
            />
          </details>
        )}
      </section>
      <section className="panel queue">
        <Title>{tr('Needs attention')}</Title>
        {actions
          .filter(([n, , , k]) => n && allowed(k))
          .slice(0, 4)
          .map(([n, t, desc, k, I, opts]) => (
            <button type="button" className="task" key={k} onClick={() => nav(k, opts)}>
              <span className={`taskicon ${k}`}>
                <I />
              </span>
              <span>
                <strong>{tr(t)}</strong>
                <small>{tr(desc)}</small>
              </span>
              <b>{n}</b>
              <ChevronRight />
            </button>
          ))}
        {!actions.some(([n, , , k]) => n && allowed(k)) && <p>{tr('No outstanding items.')}</p>}
      </section>
    </div>
  );
}

function JobTable({ rows, open, candidates, page, route, requestStatus }) {
  const { tr, lang } = useLanguage();
  const status = requestStatus ? (lang === 'vi' ? 'Trạng thái yêu cầu' : 'Request status')
    : page === 'positions' ? (lang === 'vi' ? 'Tình hình tuyển' : 'Hiring status') : 'Status';
  const statusText = j => j.gate !== 'Approved' ? gateLabel(j) : !gap(j) ? 'Filled'
    : j.missing===0 ? 'Internal matches available' : j.due && j.due<=date(14)
      ? j.due<date()?'Overdue':'Due soon' : 'Open';
  const applicants = j => candidates.filter(c=>c.job===j.id && !c.pool && !closed(c)).length;
  const sorting = useColumnSort(rows,(j,key)=>{
    switch(key){
      case 'Position': return j.title;
      case 'Project': return j.client;
      case 'Due date': return j.due;
      case 'Progress': return j.filled/j.qty;
      case 'Applicants': return applicants(j);
      case 'Recruiter': return j.rec || (j.owner && tr(j.owner));
      case 'Status': return requestStatus ? requestStatus(j).props.children.join('') : tr(statusText(j));
    }
  });
  const paged = ['demand', 'positions'].includes(page);
  const result = useListPage(sorting.sorted, sorting.order, j => j.id);
  return (<>
    <Table sorting={sorting}
      head={['Position', 'Project', 'Due date', 'Progress', 'Applicants', 'Recruiter', 'Status']}
      labels={{ Status: tr(status) }}
      rows={(paged ? result.items : sorting.sorted).map((j) => [
        j.id,
        <strong key="title">{j.title}</strong>,
        j.client,
        <span key="due" className="nowrap">
          {dueLabel(j.due)}
        </span>,
        <div key="meter" className="line">
          <Meter a={j.filled} b={j.options?.length || 0} c={j.missing ?? gap(j)} />
          <span>
            {j.filled}/{j.qty}
          </span>
        </div>,
        applicants(j),
        j.rec || (j.owner ? tr(j.owner) : '—'),
        requestStatus ? requestStatus(j) : <Tag key="status">
          {statusText(j)}
        </Tag>,
      ])}
      open={(id) => open('job', id)}
      empty={tr(
        page === 'approvals' && !route.q && !route.skill && !route.filter
          ? 'No requests awaiting your approval.'
          : 'No positions in this view.',
      )}
    />
    {paged && result.pager}
  </>);
}
function CandidateRows(d) {
  const { tr, fmt } = useLanguage();
  const {
    page,
    candidates,
    position,
    query,
    select,
    reset,
    route,
    open,
    filt,
    jobs,

    live,
  } = d;
  const list =
    page === 'talent'
      ? []
      : page === 'offers'
        ? ['Offer', 'Hired']
        : [
            ...new Set([
              ...allStages,
              ...candidates.filter((c) => !c.pool).map((c) => c.stage),
            ]),
          ].flatMap((s) => (s === 'Interview' ? ['Interview V1', 'Interview V2', 'Interview V3'] : [s]));
  const pool = candidates.filter(
    (c) =>
      (page === 'talent'
        ? c.pool && (c.origin === 'Contacted') === (route.group === 'contacted')
        : !c.pool && (list.includes(c.stage) || list.includes(stageKey(c)))) &&
      inPeriod(c, route.period),
  );
  const kept = (contacted) =>
    candidates.filter((c) => c.pool && (c.origin === 'Contacted') === contacted).length;
  const scopedPool = pool.filter((c) => matchesCandidate(c, d));
  const mainPool = scopedPool.filter(
    (c) => route.filter === 'includingRejected' || !outcomes.includes(c.stage),
  );
  const [compact, C] = useState(() => localStorage.getItem(`seta-compact-${d.role}`) === 'true');
  useEffect(() => {
    localStorage.setItem(`seta-compact-${d.role}`, String(compact));
  }, [compact, d.role]);
  const [columns, B] = useState(false);
  const [hidden, H] = useState(() =>
    JSON.parse(
      localStorage.getItem(`seta-columns-${d.role}`) || '["Source","Skills","Since"]',
    ),
  );
  const columnsList = page === 'offers'
    ? ['Position', 'Offer status', 'Valid until', 'Recruiter', 'Next action', 'Source', 'Since']
    : [
    'Position',
    'Stage',
    'Match score',
    'Rating',
    'Next action',
    'Applied',
    'Source',
    'Skills',
    'Since',
  ];
  const shown = columnsList.filter(
    (h, i) => i === 0 || i === 1 || (!hidden.includes(h) && !(compact && i >= 5)),
  );
  const setHidden = (items) => {
    localStorage.setItem(`seta-columns-${d.role}`, JSON.stringify(items));
    H(items);
  };
  const filtered = filterCandidates(d);
  const values = (pick) => [...new Set(pool.map(pick).filter(Boolean))].sort();
  const drop = (k) => () => route[k] && filt(k, null);
  const bar = useFilterTypes(page, d.role, [
    ...(list.length > 1 ? [{ key: 'stage', label: 'Status', clear: drop('stage') }] : []),
    { key: 'job', label: 'Position', clear: drop('job') },
    { key: 'source', label: 'Source', clear: drop('source') },
    { key: 'skill', label: 'Skills', clear: drop('skill') },
    { key: 'owner', label: 'Assigned recruiter', on: false, clear: drop('owner') },
    { key: 'level', label: 'Seniority', on: false, clear: drop('level') },
    { key: 'applied', label: 'Applied', on: false, clear: drop('applied') },
  ]);

  const keys = ['q','stage','job','source','skill','owner','level','applied','candidateLocation','candidateProject','candidateAction'];
  const active = keys.filter(k => route[k]);
  const storage = 'radar-views-' + page + '-' + (d.access?.identity || d.role);
  const [version, refresh] = useState(0);
  const views = JSON.parse(localStorage.getItem(storage) || '[]');
  const saveViews = next => {localStorage.setItem(storage, JSON.stringify(next)); refresh(version+1)};
  const { lang } = useLanguage();
  const txt = (vi,en) => lang === 'vi' ? vi : en;
  const scores = new Map();
  const fitFor = (c,j) => {
    if (!scores.has(c)) scores.set(c, profileFit(c, j));
    return scores.get(c);
  };
  const sorting = useColumnSort(filtered,(c,key)=>{
    const j = position(c);
    switch(key){
      case 'Candidate': return c.name;
      case 'Position': return j.title;
      case 'Stage': return shortlisted(c) ? txt('Đạt sơ tuyển','Shortlisted') : tr(stageKey(c));
      case 'Offer status': return d.access.field('offer')===0 ? null : tr(c.offer ? offerStatus(j,c.offer) : c.stage==='Hired'?'Hired':'Awaiting draft');
      case 'Valid until': return c.offer?.expires;
      case 'Recruiter': return tr(c.owner || j.owner || 'Unassigned');
      case 'Match score': return fitFor(c,j)?.score;
      case 'Rating': return c.rating ?? cardScore(c);
      case 'Next action': return tr(next(c,d));
      case 'Applied': return c.applied;
      case 'Source': return tr(c.source);
      case 'Skills': return c.skills.join(', ');
      case 'Since': return c.since;
    }
  });
  const rows = sorting.sorted;
  const [expanded,setExpanded]=useState({});
  const groups=new Map();
  for (const c of rows) {
    const key=page==='candidates' ? c.person || c.person_id || c.id : c.id;
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(c);
  }
  const entries = [...groups.entries()];
  const totals = <div className="result">
        <small>
          {groups.size<rows.length && <>{groups.size} {txt('ứng viên','candidates')} / </>}{rows.length} {tr(rows.length === 1 ? 'application' : 'applications')}
        </small>
      </div>;
  const result = useListPage(entries, sorting.order, ([key]) => key, totals);
  const paged = page === 'candidates' && route.layout !== 'board';
  const children=new Set();
  const toggleGroup=id=>setExpanded(prev=>({...prev,[id]:!prev[id]}));
  return (
    <section className={`panel tablepanel ${compact ? 'compact' : ''}`}>
      {route.fromReport === 'hiring' && route.filter === 'includingRejected' && !d.member && (
        <div className="reportReturn">
          <button
            type="button"
            className="link"
            onClick={() => d.nav('overview', { section: 'hiring', period: route.period })}
          >
            <ChevronLeft />
            {tr('Back to hiring results')}
          </button>
          <Period d={d} />
          <small>{tr('Includes rejected applications')}</small>
        </div>
      )}
      <div className="tools radarTools">
        {page === 'candidates' && <Layout d={d} />}
        {page === 'talent' && (
          <div className="switcher">
            {[
              [null, 'Talent Pool', kept(false)],
              ['contacted', tr('Contacted'), kept(true)],
            ].map(([key, name, n]) => (
              <button
                key={name}
                type="button"
                aria-pressed={(route.group || null) === key}
                onClick={() => d.go({ group: key }, true)}
              >
                {name} ({n})
              </button>
            ))}
          </div>
        )}
        {query('Name, position or skill')}
        {bar.has('job') && select('job', 'All positions', jobs)}
        <FilterDropdown active={active.length}>
        {bar.has('stage') && (
          <select
            className="filterSelect"
            aria-label={tr('Status')}
            value={route.stage || 'All'}
            onChange={(e) =>
              d.go({ stage: e.target.value === 'All' ? null : e.target.value, filter: route.filter }, true)
            }
          >
            {['All', ...list].map((t) => {
              const n = t === 'All' ? mainPool.length : scopedPool.filter((c) => stageKey(c) === t || c.stage === t).length;
              return (
                <option key={t} value={t} disabled={t !== 'All' && !n && route.stage !== t}>
                  {t === 'All'
                    ? tr(page === 'candidates' && route.filter !== 'includingRejected' ? 'Not rejected' : 'All')
                    : tr(t)}{' '}
                  ({n})
                </option>
              );
            })}
          </select>
        )}
        {bar.has('source') &&
          select('source', 'All sources', [...new Set(pool.map((c) => c.source))])}
        {bar.has('skill') &&
          select('skill', 'All skills', [...new Set(pool.flatMap((c) => c.skills))].sort())}
        {bar.has('owner') &&
          select('owner', 'All recruiters', values((c) => candidateOwner(c, position)))}
        {bar.has('level') && select('level', 'All levels', values(candidateLevel))}
        {bar.has('applied') && (
          <select
            aria-label={tr('Applied')}
            value={route.applied || ''}
            onChange={(e) => filt('applied', e.target.value)}
          >
            <option value="">{tr('Applied: any time')}</option>
            <option value="7">{tr('Applied in the last 7 days')}</option>
            <option value="30">{tr('Applied in the last 30 days')}</option>
          </select>
        )}
        {select('candidateProject',txt('Mọi dự án','All projects'),values(c=>position(c).client))}
        {select('candidateLocation',txt('Mọi địa điểm','All locations'),values(c=>c.city))}
        <select aria-label={tr('Next action')} value={route.candidateAction||''} onChange={e=>filt('candidateAction',e.target.value)}>
          <option value="">{tr('Next action')}</option>
          <option value="feedback">{tr('Feedback due')}</option>
          <option value="schedule">{tr('Arrange interview')}</option>
          {page === 'candidates' && <option value="shortlist">{txt('Danh sách rút gọn', 'Shortlist')}</option>}
          <option value="unassigned">{txt('Chưa có vị trí','No position')}</option>
        </select>
        {React.cloneElement(bar.chooser,{customize:true})}
        {views.map((v,i)=><div key={i} className="row">
          <button type="button" onClick={()=>d.go(v.values,true)}>{v.name}</button>
          <button type="button" aria-label={tr('Delete')+' '+v.name} onClick={()=>saveViews(views.filter(x=>x!==v))}><X size={14}/></button>
        </div>)}
        {!!active.length && <form onSubmit={e=>{
          e.preventDefault();
          const name=e.currentTarget.elements.viewName.value.trim();
          if(name) saveViews([...views.filter(v=>v.name!==name),{name,values:Object.fromEntries(keys.map(k=>[k,route[k]||null]))}]);
          e.currentTarget.reset();
        }}><input name="viewName" required maxLength={40} placeholder={txt('Tên bộ lọc','Filter name')} aria-label={txt('Tên bộ lọc','Filter name')}/><button>{tr('Save')}</button></form>}
        </FilterDropdown>
        <button type="button" title={tr('Columns')} aria-label={tr('Columns')} onClick={() => B(true)}>
          <Columns3 />
        </button>
        {columns && (
          <Modal title="Table columns" close={() => B(false)}>
            <label className="row">
              <input type="checkbox" checked={compact} onChange={(e) => C(e.target.checked)} />
              {tr('Compact view')}
            </label>
            {columnsList.slice(2).map((h, i) => (
              <label className="row" key={h}>
                <input
                  type="checkbox"
                  checked={shown.includes(h)}
                  onChange={(e) => {
                    if (i >= 3) C(false);
                    setHidden(e.target.checked ? hidden.filter((v) => v !== h) : [...hidden, h]);
                  }}
                />
                {tr(h)}
              </label>
            ))}
            <button type="button" className="primary" onClick={() => B(false)}>
              {tr('Done')}
            </button>
          </Modal>
        )}
        {(active.length>0 || route.filter || route.mine) && <div className="radarChips">
          {active.map(k=><button type="button" key={k} onClick={()=>filt(k,null)}>
            {k==='candidateAction'?({shortlist:txt('Danh sách rút gọn','Shortlist'),feedback:tr('Feedback due'),schedule:tr('Arrange interview'),unassigned:txt('Chưa có vị trí','No position')})[route[k]]:k==='job'?jobs.find(j=>j.id===route.job)?.title || route.job:k==='applied'?route[k]+txt(' ngày',' days'):tr(route[k])} <X size={13}/>
          </button>)}{reset}
        </div>}
      </div>
      {!paged && totals}
      {!rows.length ? (
        <ListEmpty noMatch="No matching applications. Try a different search or clear the filters."
          filtered={!!(active.length || route.mine || (route.filter && route.filter !== 'includingRejected'))} reset={reset}>
          {tr(page === 'talent' ? 'The talent pool is empty.' : page === 'offers' ? 'No offers yet.' : 'No applications yet.')}
        </ListEmpty>
      ) : page === 'candidates' && route.layout === 'board' ? (
        <Board d={d} rows={rows} />
      ) : (
        <Table
          sorting={sorting}
          head={['Candidate', ...shown]}
          expandedRows={children}
          rows={(paged ? result.items : entries).flatMap(([key, apps]) => {
            const groupId = 'group:' + key;
            const multi = apps.length > 1;
            const summary = multi
              ? [
                  [
                    groupId,
                    <span
                      key="summary"
                      aria-expanded={!!expanded[groupId]}
                      className="applicationSummary"
                    >
                      <ChevronRight size={16} />
                      <Person p={apps[0]} sub={null} />
                    </span>,
                    ...shown.map((h) =>
                      h === 'Position'
                        ? apps.filter((x) => x.job).length + ' ' + txt('vị trí', 'jobs')
                        : h === 'Stage'
                          ? txt('Xem từng đơn', 'View applications')
                          : h === 'Skills'
                            ? apps[0].skills.join(', ')
                            : null,
                    ),
                  ],
                ]
              : [];
            if (multi && !expanded[groupId]) return summary;
            return [
              ...summary,
              ...apps.map((c) => {
                const j = position(c);
                if (multi) children.add(c.id);
                const cells = {
                  Position: <>{j.title}</>,
                  Stage: <Tag>{shortlisted(c) ? txt('Đạt sơ tuyển', 'Shortlisted') : stageKey(c)}</Tag>,
                  'Offer status': d.access.field('offer') === 0 ? '—' : <Tag>{c.offer ? offerStatus(j,c.offer) : c.stage === 'Hired' ? 'Hired' : 'Awaiting draft'}</Tag>,
                  'Valid until': c.offer?.expires ? dueLabel(c.offer.expires) : '—',
                  Recruiter: tr(c.owner || j.owner || 'Unassigned'),
                  'Match score': (() => {
                    const fit = fitFor(c,j);
                    return fit ? (
                      <FitScore fit={fit} />
                    ) : (
                      '—'
                    );
                  })(),
                  Rating:
                    (c.rating ?? cardScore(c)) != null
                      ? `${c.rating ?? cardScore(c)}/5`
                      : tr('Unrated'),
                  'Next action': tr(next(c, d)),
                  Applied: c.applied?.startsWith(date()) ? tr('Today') : fmt(c.applied),
                  Source: tr(c.source),
                  Skills: c.skills.join(', ') || '—',
                  Since: c.since ? fmt(c.since) : '—',
                };
                return [
                  c.id,
                  multi ? (
                    <span key="job">{j.client || tr('Unassigned')}</span>
                  ) : (
                    <Person key="candidate" p={c} sub={null} />
                  ),
                  ...shown.map((h) => cells[h]),
                ];
              }),
            ];
          })}
          open={(id) => (String(id).startsWith('group:') ? toggleGroup(id) : open('candidate', id))}
        />
      )}
      {paged && result.pager}
    </section>
  );
}
// Due-date filter shared by the lists of positions: overdue, or due within so many days.
const dueWithin = (j, span) =>
  !span || (!!j.due && (span === 'overdue' ? j.due < date() : j.due <= date(+span)));
function DueSelect({ d }) {
  const { tr } = useLanguage();
  return (
    <select
      aria-label={tr('Due date')}
      value={d.route.dueIn || ''}
      onChange={(e) => d.filt('dueIn', e.target.value)}
    >
      <option value="">{tr('All deadlines')}</option>
      <option value="overdue">{tr('Overdue')}</option>
      <option value="7">{tr('Within 7 days')}</option>
      <option value="30">{tr('Within 30 days')}</option>
    </select>
  );
}
// Filters of the interviews list, after its view switch.
function InterviewFilters({ d }) {
  const { tr } = useLanguage();
  const { route, meetings, position, query, select, reset, filt } = d;
  const drop = (k) => () => route[k] && filt(k, null);
  const bar = useFilterTypes('interviews', d.role, [
    { key: 'filter', label: 'Interview status', clear: drop('filter') },
    { key: 'job', label: 'Position', on: false, clear: drop('job') },
    { key: 'round', label: 'Round', on: false, clear: drop('round') },
  ]);
  const jobs = [...new Map(meetings.map((m) => [position(m).id, position(m)])).values()].filter(
    (j) => j.id,
  );
  const rounds = [...new Set(meetings.map((m) => m.round).filter(Boolean))].sort();
  return (
    <>
      {query('Search interviews')}
      {bar.has('filter') && (
        <select
          aria-label={tr('Interview status')}
          value={route.filter || ''}
          onChange={(e) => filt('filter', e.target.value)}
        >
          <option value="">{tr('All interviews')}</option>
          <option value="future">{tr('Upcoming')}</option>
          <option value="due">{tr('Feedback due')}</option>
        </select>
      )}
      <FilterDropdown active={['filter', 'job', 'round', 'calendars'].filter(k => route[k]).length}>
        {bar.has('job') && select('job', 'All positions', jobs)}
        {bar.has('round') && select('round', 'All rounds', rounds)}
        {React.cloneElement(bar.chooser, { customize: true })}
        {(route.q || route.filter || route.calendars || route.job || route.round) && reset}
      </FilterDropdown>
    </>
  );
}
// Filters of the skills matrix.
function PeopleFilters({ d, skills }) {
  const { route, people, query, select, reset, filt } = d;
  const drop = (k) => () => route[k] && filt(k, null);
  const bar = useFilterTypes('skills', d.role, [
    { key: 'skill', label: 'Skills', clear: drop('skill') },
    { key: 'level', label: 'Seniority', on: false, clear: drop('level') },
  ]);
  return (
    <>
      {query('Name, skill or project')}
      {bar.has('skill') && select('skill', 'All skills', skills)}
      {bar.has('level') &&
        select('level', 'All levels', [...new Set(people.map((p) => p.grade).filter(Boolean))].sort())}
      {reset}
      {bar.chooser}
    </>
  );
}
// The bar of the positions, demand and approvals lists.
function JobFilters({ d, count }) {
  const { tr } = useLanguage();
  const { page, route, jobs, query, select, reset, filt } = d;
  const drop = (k) => () => route[k] && filt(k, null);
  const values = (pick) => [...new Set(jobs.map(pick).filter(Boolean))].sort();
  const bar = useFilterTypes(page, d.role, [
    { key: 'skill', label: 'Skills', clear: drop('skill') },
    { key: 'filter', label: 'Staffing status', clear: drop('filter') },
    { key: 'project', label: 'Project', on: false, clear: drop('project') },
    { key: 'recruiter', label: 'Recruiter', on: false, clear: drop('recruiter') },
    { key: 'dueIn', label: 'Due date', on: false, clear: drop('dueIn') },
  ]);
  return (
    <HiringTools d={d} count={count} chooser={bar.chooser} reset={reset}
      active={['skill','filter','project','recruiter','dueIn'].filter(k => route[k]).length}>
      {bar.has('skill') &&
        select('skill', 'All skills', [...new Set(jobs.flatMap((j) => j.skills))])}
      {bar.has('filter') && (
        <select
          aria-label={tr('Staffing status')}
          value={route.filter || ''}
          onChange={(e) => filt('filter', e.target.value)}
        >
          <option value="">{tr('All requests')}</option>
          <option value="gap">{tr('Unfilled positions')}</option>
          <option value="urgent">{tr('Gaps due within 14 days')}</option>
          {page !== 'approvals' && <option value="paused">{tr('Paused')}</option>}
          {page !== 'approvals' && <option value="cancelled">{tr('Cancelled')}</option>}
        </select>
      )}
      {bar.has('project') && select('project', 'All projects', values((j) => j.client))}
      {bar.has('recruiter') && select('recruiter', 'All recruiters', values((j) => j.owner))}
      {bar.has('dueIn') && <DueSelect d={d} />}
    </HiringTools>
  );
}
function searchable(value) {
  return value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}
const candidateOwner = (c, position) => c.owner || position(c).owner;
const candidateLevel = (c) => c.seniority || c.grade;
function matchesCandidate(c, { route: r, search, position }) {
  return (
    (!r.mine || position(c).owner === r.mine) &&
    (!r.job || r.job === c.job) &&
    (!r.skill || c.skills.includes(r.skill)) &&
    (!r.source || r.source === c.source) &&
    (!r.candidateLocation || c.city === r.candidateLocation) &&
    (!r.candidateProject || position(c).client === r.candidateProject) &&
    (r.candidateAction!=='shortlist'||shortlisted(c)) &&
    (r.candidateAction!=='feedback'||(c.stage==='Interview'&&c.meeting&&!c.feedback&&due(c))) &&
    (r.candidateAction!=='schedule'||(c.stage==='Interview'&&!c.meeting)) &&
    (r.candidateAction!=='unassigned'||!c.job) &&
    (!r.owner || candidateOwner(c, position) === r.owner) &&
    (!r.level || candidateLevel(c) === r.level) &&
    (!r.applied || inPeriod(c, r.applied)) &&
    search(c.name, c.skills, position(c).title, position(c).client)
  );
}
function filterCandidates(d) {
  const { route: r, page, candidates } = d;
  return candidates.filter(
    (c) =>
      inPeriod(c, r.period) &&
      (page === 'talent'
        ? c.pool
        : page === 'offers'
          ? ['Offer', 'Hired'].includes(c.stage)
          : !c.pool) &&
      (r.stage
        ? r.stage === c.stage || r.stage === stageKey(c)
        : r.filter === 'includingRejected' || !outcomes.includes(c.stage)) &&
      r.filter !== 'consent' &&
      matchesCandidate(c, d),
  );
}
function next(c, d) {
  if (!d.live && d.manage) return visibleNextStep(d, c, d.position(c));
  if (c.stage === 'Interview' && c.status === 'Cancelled') return 'Check schedule';
  if (c.stage === 'Interview')
    return c.feedback
      ? 'Review feedback'
      : c.meeting
        ? due(c)
          ? 'Feedback due'
          : 'View schedule'
        : 'Check schedule';
  if (!d.manage) return 'View profile';
  return {
    New: 'Review CV',
    Screening: 'Assess skills',
    Offer: 'Review offer',
    Hired: 'View hire',
    Rejected: 'View history',
    Pool: 'Review fit',
  }[c.stage];
}
function Content(d) {
  const l = useLanguage(),
    { tr, fmt, locale, event, dateTime, lang } = l;
  const {
    role,
    live,

    member,
    rec,
    page,
    active,
    jobs,
    candidates,
    people,
    meetings,
    pending,
    position,
    route,
    query,
    reset,
    search,
    select,
    nav,
    open,
    allowed,
    filt,
    db,
    server,
  } = d;
  const f = route.filter;
  if (page === 'approvals' && !live && role === 'TA Manager' && d.canReview('TA Manager'))
    return (
      role === 'CEO' && route.section === 'monitor' ? null :
      <ReviewInbox key={d.access.identity} d={d}>
        <TAQueue d={d} JobTable={JobTable} />
      </ReviewInbox>
    );

  if (page === 'approvals' && !live && ['CPO', 'CEO'].includes(role))
    return <>
      {role === 'CEO' && <ExecutiveMonitor d={d} l={l}/>}
      {role === 'CEO' && route.section==='decisions'?<Decisions key={route.event || d.access.identity} d={d}/>:
      role === 'CEO' && route.section === 'monitor' ? null :
      <ReviewInbox key={d.access.identity} d={d}>
        <ApprovalList d={d} Table={Table} l={l} />
      </ReviewInbox>}
    </>;
  if (page === 'mobility' && !live) return <Mobility d={d} />;
  if (page === 'onboarding') return <Onboarding d={d} />;
  if (page === 'overview') {
    if (live && !server.req && !server.hire && (!server.staff || d.recruitmentOnly))
      return <section className="panel">{tr('No workforce access for this account.')}</section>;
    if (live && !server.req)
      return <Content {...d} page={server.hire ? 'candidates' : 'allocation'} />;
    if (member && !live)
      return (
        <>
          {allowed('interviews') && <Content {...d} page="interviews" />}
          {allowed('skills') && (
            <section className="panel">
              <Title
                action={
                  <button type="button" className="link" onClick={() => nav('skills')}>
                    {tr('View skills')} <ArrowRight />
                  </button>
                }
              >
                {tr('My skills')}
              </Title>
              <div className="chips">
                {people.slice(0, 1).flatMap((p) => p.skills.map((s) => <span key={s}>{s}</span>))}
              </div>
            </section>
          )}
          {allowed('mobility') && db.moves.some((m) => m.pid === d.access.person) && (
            <section className="panel tablepanel">
              <Title
                action={
                  <button type="button" className="link" onClick={() => nav('mobility')}>
                    {tr('Internal mobility')} <ArrowRight />
                  </button>
                }
              >
                {lang === 'vi' ? 'Đơn điều chuyển của tôi' : 'My transfer requests'}
              </Title>
              <div className="scroll">
                <table className="dataTable">
                  <thead>
                    <tr>
                      <th>{tr('Position')}</th>
                      <th>{tr('Project')}</th>
                      <th>{lang === 'vi' ? 'Ngày nộp' : 'Applied'}</th>
                      <th>{tr('Status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {db.moves
                      .filter((m) => m.pid === d.access.person)
                      .map((m) => {
                        const j = db.jobs.find((x) => x.id === m.job);
                        return (
                          <tr key={m.id}>
                            <td data-label={tr('Position')}>{j?.title}</td>
                            <td data-label={tr('Project')}>{j?.client}</td>
                            <td data-label={lang === 'vi' ? 'Ngày nộp' : 'Applied'}>
                              {m.history[0] ? fmt(m.history[0].at) : '—'}
                            </td>
                            <td data-label={tr('Status')}>
                              <span className="tag">{tr(m.state)}</span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      );
    if (!live && !allowed('demand') && !allowed('candidates')) {
      const home = [
        'approvals',
        'positions',
        'interviews',
        'skills',
        'allocation',
        'bench',
        'offers',
        'onboarding',
        'talent',
        'mobility',
      ].find(allowed);
      return home ? (
        <Content {...d} page={home} />
      ) : (
        <p>{tr('No workforce access for this account.')}</p>
      );
    }
    if ((rec || !allowed('demand')) && allowed('candidates'))
      return (
        <>
          <Pipeline d={d} apps={candidates} />
          {allowed('interviews') && <Content {...d} page="interviews" />}
        </>
      );
    return (
      <>
        {live ? <Outlook {...d} /> : <WorkQueue d={d} />}
        {['CEO', 'CPO'].includes(role) && pending.length > 0 && allowed('approvals') && (
          <section className="panel tablepanel">
            <Title
              action={
                <button type="button" className="link" onClick={() => nav('approvals')}>
                  {tr('All approvals')} <ArrowRight />
                </button>
              }
            >
              {role === 'CEO' ? tr('Final sign-off') : tr('Workforce review')}
            </Title>
            <JobTable {...d} rows={pending.slice(0, 3)} />
          </section>
        )}
        <section className="panel tablepanel">
          <Title
            action={
              <button type="button" className="link" onClick={() => nav('demand')}>
                {tr('All demand')} <ArrowRight />
              </button>
            }
          >
            {tr('Upcoming demand')}
          </Title>
          <JobTable {...d} rows={active.filter(gap).slice(0, 6)} />
        </section>
      </>
    );
  }
  if (page === 'demand' && !live && ['CEO','CPO','TA Manager'].includes(role))
    return d.recruitmentOnly ? <TAQueue d={d} JobTable={JobTable} /> : <WorkforceDesk key={d.access.identity} d={d}><TAQueue d={d} JobTable={JobTable} /></WorkforceDesk>;
  if (page === 'demand' && !live)
    return (
      <>
        <StaffingReview d={d}/>
        {!d.recruitmentOnly && d.hm && <ReleaseTasks d={d} />}
        <TAQueue d={d} JobTable={JobTable} />
      </>
    );
  if (['positions', 'demand', 'approvals'].includes(page)) {
    const list = sortJobs((
      page === 'approvals'
        ? pending
        : page === 'positions'
          ? jobs.filter((j) => ['Approved', 'Paused', 'Cancelled','Cancellation Pending'].includes(j.gate))
          : jobs
    )
      .map((j) => d.jobBy(j.id))
      .filter(
        (j) =>
          search(j.client, j.title, j.skills) &&
          (!route.skill || j.skills.includes(route.skill)) &&
          (!route.project || j.client === route.project) &&
          (!route.recruiter || j.owner === route.recruiter) &&
          dueWithin(j, route.dueIn) &&
          (f === 'urgent'
            ? j.gate === 'Approved' && j.missing && j.due && j.due <= date(14)
            : f === 'gap'
              ? gap(j)
              : f === 'paused'
                ? j.gate === 'Paused'
                : f === 'cancelled'
                  ? j.gate === 'Cancelled'
                  : true),
      ), route);
    return (
      <section className="panel tablepanel">
        <JobFilters d={d} count={list.length} />
        {!list.length ? (
          <ListEmpty filtered={!!(route.q || route.skill || route.filter || route.project || route.recruiter || route.dueIn)} reset={d.reset}>
            {tr(page === 'approvals' ? 'No outstanding items.' : 'No positions in this view.')}
          </ListEmpty>
        ) : ['positions','demand'].includes(page) && route.layout === 'board' ? (
          <Board d={d} rows={list} positions />
        ) : (
          <JobTable {...d} rows={list} />
        )}
      </section>
    );
  }
  if (['candidates', 'talent', 'offers'].includes(page)) return <CandidateRows {...d} />;
  if (page === 'interviews') {
    const list = meetings
      .filter(
        (m) =>
          search(
            m.name,
            m.invitation?.subject,
            m.title,
            position(m).title,
            m.panel?.map((p) => p.display_name),
          ) &&
          (!route.job || position(m).id === route.job) &&
          (!route.round || m.round === route.round) &&
          (f === 'due'
            ? due(m)
            : f === 'future'
              ? Date.parse(m.meeting) >= Date.now() && (!m.status || m.status === 'Scheduled')
              : true),
      )
      .sort((a, b) => Date.parse(a.meeting) - Date.parse(b.meeting));
    const selectInterview = (id) => {
      const m = list.find((x) => x.id === id);
      if (route.view==='calendar' && d.canBook && !live && !m.feedback && !m.result &&
          (!m.status || m.status==='Scheduled') && !m.recommendation &&
          (m.internal || ['Attached','Screening','Interview'].includes(m.stage))) {
        d.go({modal:'schedule',id:m.app || id,appointment:id,slot:null,booked:null});
        return;
      }
      d.go({ modal: 'interview', id: m.app || id, appointment: id, booked: null });
    };
    const booking = route.booked && meetings.find((m) => (live ? m.id : m.roomId) === route.booked);
    return (
      <section className="panel tablepanel interviewPanel">
        {booking && (
          <section className="confirmation">
            <div className="row">
              <strong>
                {booking.status === 'Cancelled' ? (l.lang==='vi'?'Đã hủy lịch phỏng vấn':'Interview cancelled') : tr(route.updated ? 'Interview rescheduled' : 'Interview scheduled')}
                <br />
                {booking.name}{' '}
                <span className="metaValue">
                  {new Date(booking.meeting).toLocaleString(locale, {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </span>
              </strong>
              <button
                type="button"
                onClick={() =>
                  d.go({
                    modal: 'interview',
                    id: booking.app || booking.id,
                    appointment: booking.id,
                    booked: null,
                  })
                }
              >
                {tr('View interview')}
              </button>
              <button type="button" aria-label={tr('Dismiss')} onClick={() => filt('booked', null)}>
                <X />
              </button>
            </div>
            {!live && d.canBook && <InviteActions key={booking.id+'-'+booking.invitation?.sequence} booking={booking} vi={l.lang==='vi'}/>}
            <Room roleId={route.role} m={booking} detail hideDownload={!live && d.canBook && !!booking.invitation?.subject} />
          </section>
        )}
        <div className="tools radarTools">
          <Views d={d} />
          <InterviewFilters d={d} />
        </div>
        {route.view !== 'calendar' && <div className="result">
          <small>{list.length} {l.lang === 'vi' ? 'buổi phỏng vấn' : list.length === 1 ? 'interview' : 'interviews'}</small>
        </div>}
        {route.view === 'calendar' ? (
          <Calendar booking={booking} list={list} d={d} select={selectInterview} />
        ) : !list.length ? (
          <ListEmpty filtered={!!(route.q || route.filter || route.job || route.round || route.calendars)} reset={d.reset}>
            {tr('No interviews in this view.')}
          </ListEmpty>
        ) : (
          <Table
            head={['Candidate', 'Position', 'Date', 'Time', 'Room', 'Status']}
            rows={list.map((m) => [
              m.id,
              <Person key="person" p={m} sub={tr(m.source)} />,
              m.title || position(m).title,
              fmt(dayOf(m.meeting)),
              dateTime(m.meeting).slice(-5),
              <Room roleId={route.role} key="room" m={m} />,
              <Tag key="status">
                {(() => {
                  const state = roundState(m, due(m));
                  return /^\d/.test(state)
                    ? state + (l.lang === 'vi' ? ' phiếu đã nộp' : ' scorecards in')
                    : state;
                })()}
              </Tag>,
            ])}
            open={selectInterview}
            empty={tr('No interviews in this view.')}
          />
        )}
      </section>
    );
  }
  if (['bench', 'allocation'].includes(page))
    return <Resources key={page + (d.access?.identity || d.role)} d={d} />;
  if (page === 'skills' && member && !live && people[0]) {
    const p = people[0];
    return (
      <section className="panel tablepanel">
        <div className="tools ownSkills">
          {p.proposal ? (
            <span className="tag wait">
              {lang === 'vi' ? 'Đề xuất đang chờ xác nhận' : 'Proposal awaiting review'}
            </span>
          ) : (
            <span />
          )}
          <button type="button" className="primary" onClick={() => open('worker', p.id)}>
            {lang === 'vi' ? 'Cập nhật kỹ năng' : 'Update my skills'}
          </button>
        </div>
        <div className="scroll">
          <table className="dataTable ownSkillTable">
            <thead>
              <tr>
                <th>{tr('Skill')}</th>
                <th>{lang === 'vi' ? 'Mức đã xác nhận' : 'Verified level'}</th>
                {p.proposal && <th>{lang === 'vi' ? 'Mức đề xuất' : 'Proposed level'}</th>}
              </tr>
            </thead>
            <tbody>
              {[...new Set([...p.skills, ...Object.keys(p.proposal?.levels || {})])].map((s) => (
                <tr key={s}>
                  <td>{s}</td>
                  <td>{p.levels?.[s] ? p.levels[s] + '/5' : '—'}</td>
                  {p.proposal && (
                    <td>{p.proposal.levels[s] ? p.proposal.levels[s] + '/5' : '—'}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }
  if (page === 'skills') {
    const list = people.filter(
      (p) =>
        search(p.name, p.title, p.project, p.skills) &&
        (!route.skill || p.skills.includes(route.skill)) &&
        (!route.level || p.grade === route.level),
    );
    const skills = [...new Set(people.flatMap((p) => p.skills))].sort();
    return (
      <section className="panel tablepanel">
        <div className="tools">
          <PeopleFilters d={d} skills={skills} />
          <small>
            {list.length} {tr('people')}
          </small>
        </div>
        <Skills d={d} list={list} people={people} selected={route.skill} />
      </section>
    );
  }
  return (
    <section className="panel">
      {live && <Title>{tr('Workspace access')}</Title>}
      {!live && (
        <>
          {/* One real tab per settings area, so nothing hides at the bottom of another. */}
          <div className="jobTabs settingsTabs" role="tablist">
            {[
              ['access', lang === 'vi' ? 'Người dùng và phân quyền' : 'Users and access'],
              ['policies', lang === 'vi' ? 'Chính sách tuyển dụng' : 'Recruitment policies'],
              ['rules', lang === 'vi' ? 'Quy tắc phê duyệt' : 'Approval rules'],
              ['matching', lang === 'vi' ? 'Đánh giá nhân sự' : 'Internal matching'],
              ['catalog', lang === 'vi' ? 'Danh mục' : 'Catalogues'],
              ['log', tr('Activity log')],
            ].map(([id, label]) => (
              <button
                type="button"
                role="tab"
                key={id}
                aria-selected={(route.tab || 'access') === id}
                onClick={() => d.go({ tab: id === 'access' ? undefined : id }, true)}
              >
                {label}
              </button>
            ))}
          </div>
          {(route.tab || 'access') === 'access' && <Access d={d} />}
          {route.tab === 'policies' && d.access.can('settings') && (
            <section className="accessPanel">
              <Retention d={d} />
              <RoundSettings d={d} />
              <ReminderSettings d={d} />
            </section>
          )}
          {route.tab === 'rules' && <Rules d={d} />}
          {route.tab === 'matching' && <MatchingRules d={d} />}
          {route.tab === 'catalog' && <IntakeSettings d={d} />}
          {route.tab === 'log' && (
            <>
              <Table
                head={['When', 'Role', 'Action']}
                rows={db.log.map((l) => [
                  l.id,
                  l.timestamp ? dateTime(l.timestamp) : l.time,
                  tr(l.role),
                  event(l.msg),
                ])}
                empty={tr('No changes yet.')}
              />
              <button type="button" onClick={() => open('reset')}>
                <RotateCcw />
                {tr('Reset sample data')}
              </button>
            </>
          )}
        </>
      )}
      {live && <a href="http://localhost:5175/settings">{tr('Open hiring settings')}</a>}
    </section>
  );
}

function Feedback({ meeting, hasCards = false }) {
  if (!meeting.feedback) return null;
  const scores = meeting.panel?.flatMap((p) => meeting.cards?.[p.user_id]?.scores || []) || [];
  if (meeting.status === 'Completed' && scores.length) {
    if (hasCards) return null;
    return (
      <span className="scoreEvidence">
        {scores.map((score, i) => (
          <span key={occurrence(scores, i)}>{score.evidence}</span>
        ))}
      </span>
    );
  }
  return <span>{meeting.feedback}</span>;
}
function noteRow(note, tr) {
  if (typeof note !== 'string') return [tr(note.author), note.text];
  const role = roles.find(r => note.startsWith(r + ' \u00b7 '));
  return role ? [tr(role), note.slice(role.length + 3)] : ['—', note];
}
function occurrence(items, index) {
  const text = items[index];
  return JSON.stringify([text, items.slice(0, index).filter((x) => x === text).length]);
}
function Panel(d) {
  const { tr, fmt, fullDate, locale, event, lang, dateTime } = useLanguage();
  const {
    role,
    live,

    hm,
    member,
    plan,
    manage,
    admin,

    open,
    close,
    nav,
    route,
    active,
    jobs,
    candidates,
    people,
    position,
    worker,
    job,
    candidate,
    write,
    edit,
    go,
    allowed,
  } = d;
  const applicantDirty = React.useRef(false);
  const m = route.modal,
    [q, Q] = useState(''),
    [profile, P] = useState(null);
  useEffect(() => {
    let ok = true;
    if (live && candidate?.person)
      readProfile(candidate.person)
        .then((p) => {
          if (ok) P(p);
        })
        .catch(() => {
          if (ok) P({ error: true });
        });
    return () => {
      ok = false;
    };
  }, [live, candidate?.person]);
  const panel = (title, children) => (
    <Modal
      workspace={m === 'add'}
      wide={['create', 'candidate', 'job', 'live-create', 'live-add'].includes(m)}
      close={close}
      title={title}
    >
      {children}
    </Modal>
  );
  const form = (label, fn, body) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        fn(Object.fromEntries(new FormData(e.currentTarget)));
      }}
    >
      {body}
      <button type="submit" className="primary">
        {tr(label)}
        <ArrowRight />
      </button>
    </form>
  );
  const field = (label, name, type = 'text', value = '', extra = {}) => (
    <label>
      {tr(label)}
      <input
        name={name}
        type={type}
        required
        defaultValue={value}
        {...(type === 'text' ? { pattern: '.*\\S.*', maxLength: 110 } : {})}
        {...extra}
      />
    </label>
  );
  if (
    !live &&
    (!allowed(route.page) ||
      !d.access.assigned.length ||
      {
        candidate:
          !allowed('candidates') &&
          !(
            (candidate?.pool && allowed('talent')) ||
            (['Offer', 'Hired'].includes(candidate?.stage) && allowed('offers'))
          ),
        interview:
          !allowed('interviews') ||
          !d.meetings.some(
            (i) =>
              (i.app || i.id) === route.id && (!route.appointment || route.appointment === i.id),
          ),
        job: !['demand', 'positions', 'approvals'].some(allowed),
        worker: !['skills', 'allocation', 'bench'].some(allowed),
        reset: !admin,
        add: !d.canAdd,
        create: !d.create,
        assign: !d.canAllocate,
        schedule: !d.canBook,
      }[m])
  )
    return panel('Unavailable', <p>{tr('Access denied.')}</p>);
  if (m === 'projects' && !live && historyPeople(d.access).length)
    return panel(lang === 'vi' ? 'Lịch sử dự án' : 'Project history', <ProjectHistory d={d} />);
  if (m === 'notifications' && !live) return <Attention d={d} />;
  if (m === 'access' && !live && (hm || role === 'CPO'))
    return panel('Account access', <Attention d={d} access />);
  if (m === 'assign' && d.canAllocate) return panel('New allocation', <Capacity d={d} />);
  if (m === 'onboard' && allowed('onboarding') && candidate?.stage === 'Hired')
    return panel('Onboarding', <Checklist d={d} c={candidate} />);
  if (m === 'live-create' && d.permit('hiring.requisition.open'))
    return panel('New business demand', <NewRequest d={d} />);
  if (m === 'live-add' && d.permit('hiring.candidate.create'))
    return panel('Add candidate', <NewApplicant d={d} />);
  if (m === 'schedule' && d.canBook) return panel(route.appointment && !d.returnToRounds ? (lang==='vi'?'Sửa lịch phỏng vấn':'Edit interview') : 'Schedule interview', <Schedule d={d} />);
  const selected = d.meetings.find(
    (i) => i.id === route.appointment && (i.app || i.id) === route.id,
  );
  const interview = selected?.internal
    ? { ...d, candidate: d.internal.find((i) => i.id === route.id) }
    : d;
  const applicant = member && selected?.internal;
  if (m === 'interview' && selected)
    return panel(
      'Interview',
      <>
        {route.fromApplication && <button type="button" className="link" onClick={close}>← {tr('Back to application')}</button>}
        <Person p={selected} />
        <dl className="jobFacts factGrid candidateFacts">
          {[
            [tr('Position'), selected.title || position(selected).title],
            [tr('Round'), selected.round && tr(selected.round)],
            [
              lang === 'vi' ? 'Thời gian' : 'Time',
              dateTime(new Date(selected.meeting).getTime()),
            ],
            [lang === 'vi' ? 'Thời lượng' : 'Duration', (selected.duration || 60) + ' ' + tr('min')],
            [tr('Interview panel'), selected.panel?.map((p) => p.display_name).join(', ')],
            [
              tr('Contact person'),
              selected.invitation &&
                [selected.invitation.contact, selected.invitation.phone].filter(Boolean).join(', '),
            ],
            [tr('Interview message'), selected.invitation?.message],
          ]
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        {!route.roundAction && <Room roleId={route.role} detail m={selected} />}
        {!live && !route.roundAction && d.canBook && selected.status==='Cancelled' &&
          <InviteActions booking={selected} vi={lang==='vi'} />}
        {!route.roundAction && selected.invitation && (
          <>
            {manage && d.canBook && (
              <small>
                {Object.entries({
                  reserve: 'Reserve room',
                  invite: 'Invite candidate',
                  notifyPanel: 'Invite panel',
                  survey: 'Candidate survey',
                  scorecard: 'Send evaluation form',
                })
                  .filter(([k]) => selected.invitation[k])
                  .map(([, v]) => tr(v))
                  .join(', ')}
              </small>
            )}
          </>
        )}
        {!live && !applicant && (!route.roundAction || route.roundAction === 'score') &&
          <Cards d={interview} m={selected} />}
        {!applicant && route.roundAction !== 'score' && route.roundAction !== 'feedback' &&
          <InterviewActions key={selected.id} d={interview} m={selected} />}
        {selected.result && <strong>{tr(selected.result)}</strong>}
        {selected.reason && (
          <p>
            <strong>{tr('Reason')}</strong>
            <br /> {selected.reason}
          </p>
        )}
        <Feedback meeting={selected} hasCards={!live && !applicant} />
        {!live &&
          !applicant &&
          (!route.roundAction || route.roundAction === 'feedback') &&
          (member || hm || (manage && route.roundAction === 'feedback')) &&
          d.access.can('feedback') &&
          (!selected.status || selected.status === 'Scheduled') &&
          (
            // Kept folded so the scorecard stays the one main action of this drawer.
            <details className="sideForm" open={route.roundAction === 'feedback' || undefined}>
              <summary>{tr('Panel feedback')}</summary>
              {form(
                'Save feedback',
                (v) =>
                  edit(interview.candidate, 'Feedback recorded', (x) => {
                    const target = selected.app
                      ? x.previousMeetings.find((i) => i.id === selected.id)
                      : x;
                    target.feedback = v.feedback;
                  }),
                <label>
                  {tr('Panel feedback')}
                  <textarea name="feedback" defaultValue={selected.feedback} required />
                </label>,
              )}
            </details>
          )}
        {candidate && (
          <button type="button" onClick={() => open('candidate', candidate.id)}>
            {tr('View profile')}
          </button>
        )}
      </>,
    );
  if (m === 'search') {
    const ok = (...x) => searchable(x.flat().join(' ')).includes(searchable(q));
    return panel(
      'Search workspace',
      <>
        <input
          data-autofocus
          className="searchBox"
          aria-label={tr('Search workspace')}
          placeholder={tr('Find a page, person or position')}
          value={q}
          onChange={(e) => Q(e.target.value)}
          onKeyDown={(e) => {
            // Enter opens the first result, so the mouse is not needed.
            if (e.key !== 'Enter') return;
            e.preventDefault();
            e.currentTarget.parentElement.querySelector('button.pick')?.click();
          }}
        />
        <p className="searchNone">
          {lang === 'vi'
            ? `Không tìm thấy kết quả cho "${q}".`
            : `No results for "${q}".`}
        </p>
        {Object.entries(pages)
          .filter(([k, [title]]) => allowed(k) && ok(title, tr(title)))
          .map(([k, [title, I]]) => (
            <button type="button" className="pick" key={k} onClick={() => nav(k)}>
              <I />
              {tr(title)}
              <ChevronRight />
            </button>
          ))}
        {q && (
          <>
            {jobs
              .filter(
                (j) =>
                  !member &&
                  ['demand', 'positions', 'approvals'].some(allowed) &&
                  ok(j.client, j.title),
              )
              .slice(0, 6)
              .map((j) => (
                <button type="button" className="pick" key={j.id} onClick={() => open('job', j.id)}>
                  {j.title} ({j.client})
                  <ChevronRight />
                </button>
              ))}
            {people
              .filter(
                (p) => ['skills', 'allocation', 'bench'].some(allowed) && ok(p.name, p.skills),
              )
              .slice(0, 6)
              .map((p) => (
                <button
                  type="button"
                  className="pick"
                  key={p.id}
                  onClick={() => open('worker', p.id)}
                >
                  <Person p={p} />
                  <ChevronRight />
                </button>
              ))}
            {candidates
              .filter((c) => allowed('candidates') && ok(c.name, position(c).title))
              .slice(0, 6)
              .map((c) => (
                <button
                  type="button"
                  className="pick"
                  key={c.id}
                  onClick={() => open('candidate', c.id)}
                >
                  <Person p={c} sub={position(c).title} />
                  <ChevronRight />
                </button>
              ))}
          </>
        )}
      </>,
    );
  }
  if (m === 'reset' && !live && admin)
    return panel(
      'Reset sample data?',
      <>
        <p>
          {tr(
            'This resets all seven sample roles in this browser, including their applications, placements and feedback.',
          )}
        </p>
        <button
          type="button"
          className="primary"
          onClick={() =>
            write(
              'Sample restored',
              (n) => {
                for (const k of ['accessRoles', 'accessHistory', 'organization', 'directory', 'catalog'])
                  delete n[k];
                Object.assign(n, seedTicket(d.sample));
                delete n.rules;
                delete n.matchingRules;
                delete n.targets; delete n.market; delete n.marketSources;
              },
              () => {
                for (const k of Object.keys(localStorage))
                  if (!d.sample && k.startsWith('seta-inbox-v2-')) localStorage.removeItem(k);
                // Restoring from Settings keeps the admin there.
                if (route.page === 'settings') close();
                else nav('overview');
              },
            )
          }
        >
          {tr('Reset sample data')}
        </button>
        <button type="button" onClick={close}>
          {tr('Cancel')}
        </button>
      </>,
    );
  const editRequest =
    m === 'job' &&
    !live &&
    !member &&
    ((job?.revisionRequest || (job?.cancelRequest && job.cancelRequest.status!=='completed') || job?.returnedTo) ||
    job?.workflow &&
    (((job.gate==='Hiring Manager'||(job.gate==='TA Manager' && job.submittedBy && job.hmConfirmed===false &&
      job.requesterId!==job.submittedBy)) && d.create && job.requesterId===d.access.identity) ||
      reviewable(d, job)));
  if ((m === 'create' && d.create) || editRequest) {
    const original = editRequest ? job : null;
    return (
      <Modal workspace close={close} title={original ? 'Staffing request' : 'New business demand'}>
        <Workspace
          key={
            d.page === 'approvals' && reviewable(d, original)
              ? d.access.identity
              : [original?.id, original?.gate, d.access.identity].join('/')
          }
          d={d}
          original={original}
        />
      </Modal>
    );
  }

  if (m === 'add' && d.canAdd) {
    // JDs still awaiting approval can take candidates; screening opens once approved.
    const targets = active.filter(
      (j) =>
        j.gate !== 'Declined' &&
        gap(j) >= 1 &&
        (!route.mine || j.owner === route.mine) &&
        (live || j.gate !== 'Approved' || sourceCapacity(j)),
    );
    if (route.id && !targets.some((j) => j.id === route.id))
      return panel(
        'Add candidate',
        <p>
          {tr(
            'No openings remain for new candidates. Use the approved shortlist or ask TA to change the source.',
          )}
        </p>,
      );
    const closeApplicant = async () => {
      if (!applicantDirty.current || await ask(
        lang === 'vi' ? 'Bỏ thay đổi chưa lưu trong hồ sơ ứng viên?' : 'Discard unsaved candidate changes?',
        lang === 'vi' ? 'Bỏ thay đổi' : 'Discard changes',
      )) close();
    };
    return (
      <Modal workspace title="Add candidate" close={closeApplicant}>
        <Applicant d={d} targets={targets} onEdit={() => { applicantDirty.current = true; }} />
      </Modal>
    );
  }
  if (m === 'job' && job && (!member || (live && d.server.req))) {
    const j = job,
      found = people
        .filter((p) => available(p) && matchedSkills(p, j).length)
        .sort((a, b) => matchedSkills(b, j).length - matchedSkills(a, j).length);
    const options = !live && jobOptions(d, j);
    const decide = (gate, why = '') =>
      write([j.title, gate], (n) => {
        const record = n.jobs.find((v) => v.id === j.id);
        if (record?.gate !== j.gate) throw Error('Access denied.');
        const before = { ...record };
        if (gate === 'TA Manager') {
          record.workflow = true;
          record.hmInternal ??= [];
          record.hmTalent ??= [];
          record.demandType ??= 'Confirmed';
          record.hmRate ??= record.monthly;
          delete record.taAccepted;
          record.delegate = null;
        }
        record.gate = gate;
        record.history = [...(record.history || []),
          historyEntry(before, record, d.role, d.access.user?.name || d.role, why)];
      });
    return panel(
      'Staffing request',
      <div className="staffingDetail">
        <h2>{j.title}</h2>
        {!live && d.role === 'CEO' && <ExecutiveDiscussion key={j.id} d={d} j={j}/>}
        <JobTabs editOnly={options?.editOnly} initial={j.revisionRequest||j.cancelRequest||j.returnedTo?'manage':route.tab === 'external' ? 'pipeline' : route.tab}
          panes={[
            [
              'request',
              <>
                <JobSummary j={j} d={d} staffing />
                {!live && d.db.moves.filter(m => m.job === j.id).map(m => (
                  <p key={m.id}>{d.db.people.find(p => p.id === m.pid)?.name} ({tr(m.state)})</p>
                ))}
                {!live && <Handoff d={d} j={j} />}
                {j.reason && (
                  <p>
                    <strong>{tr('Reason')}</strong>
                    <br /> {j.reason}
                  </p>
                )}
              </>,
            ],
            [
              'people',
              !d.recruitmentOnly && found.length > 0 && d.canAllocate && j.gate === 'Approved' && gap(j) >= 1 && <details>
                  <summary>{tr('Internal options')}</summary>
                  {found.map((p) => (
                    <div className="option" key={p.id}>
                      <button type="button" className="link" onClick={() => open('worker', p.id)}>
                        <Person p={p} />
                      </button>
                      {eligible(p, j, d.jobs) && j.gate === 'Approved' && gap(j) >= 1 && d.canAllocate ? (
                        <button
                          type="button"
                          onClick={() =>
                            write(
                              `${p.name} assigned to ${j.client}`,
                              (n) => allocate(n, j.id, p.id),
                              () => {},
                            )
                          }
                        >
                          {tr('Allocate')}
                        </button>
                      ) : (
                        <Tag>
                          {eligible(p, j, d.jobs) ? 'Matched' : p.free > j.due ? 'Later' : 'Partial'}
                        </Tag>
                      )}
                    </div>
                  ))}
                </details>,
            ],
            [
              'pipeline',
              allowed('candidates') && (
                <>
                {!live && j.gate === 'Approved' && <HiringQuantities job={j} db={d.db}/>}
                <JobPipeline key={j.id} d={d} j={j}
                  actions={<>
                    <button type="button" className="link" onClick={() => nav('candidates', { job: j.id })}>
                      {tr('Open filtered pipeline')} <ArrowRight />
                    </button>
                    {d.canAdd && (live || sourceCapacity(j)) && gap(j) >= 1 && j.gate === 'Approved' && (
                      <button type="button" onClick={() => open('add', j.id)}>
                        <Plus />{tr('Add candidate')}
                      </button>
                    )}
                  </>}
                />
                </>
              ),
            ],
            [
              // Changing the position itself, kept apart from the people filling it.
              'manage',
              options && (
                <>
                  <JobPlan d={d} j={j} options={options} />
                  <div className="jobActions">
                {d.connected && <RequestActions d={d} j={j} />}
                {options.assign && (
                  <button type="button" onClick={() => open('assign', j.id)}>
                    {tr('New allocation')}
                  </button>
                )}
                {options.changeState && (
                    <button
                      type="button"
                      onClick={async () => {
                        // Pausing stops recruiters mid-work, so it always records why.
                        if (j.gate !== 'Approved')
                          return decide(j.gate === 'Declined' ? 'TA Manager' : 'Approved');
                        const why = await ask(
                          lang === 'vi'
                            ? 'Vì sao tạm dừng tuyển vị trí này?'
                            : 'Why pause hiring for this position?',
                          tr('Pause hiring'),
                          true,
                        );
                        if (why) decide('Paused', why);
                      }}
                    >
                      {tr(
                        j.gate === 'Approved'
                          ? 'Pause hiring'
                          : j.gate === 'Declined'
                            ? 'Submit for review'
                            : 'Resume hiring',
                      )}
                    </button>
                  )}
                  </div>
                </>
              ),
            ],
            [
              'proposal',
              !live && j.workflow && (
                <Review d={d} j={j} key={j.id + j.gate + d.access.identity} />
              ),
            ],
          ]}
        />
      </div>,
    );
  }
  if (!d.recruitmentOnly && m === 'worker' && worker) {
    const p = worker;
    return panel(
      'Employee profile',
      <>
        <Person p={p} />
        {!live && <PrivateFields d={d} person={p} />}
        <dl className="jobFacts factGrid candidateFacts">
          {[
            [tr('Position'), p.title],
            [tr('Grade'), p.grade],
            [lang === 'vi' ? 'Dự án hiện tại' : 'Current project', p.project || tr('No active assignment')],
            [
              lang === 'vi' ? 'Đã phân bổ' : 'Allocated',
              p.load == null ? tr('Unknown') : p.load + '%',
            ],
            [tr('Starts'), p.start && fmt(p.start)],
          ]
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        {p.movements?.map((h) => (
          <p key={h.move}>
            <time>{fmt(h.start)}</time> {h.from} {h.fromGrade} → {h.to} {h.grade}{' '}
            {h.released && (
              <>
                <br /> {tr('Released')} {fmt(h.released)}
              </>
            )}
          </p>
        ))}
        <div className="chips">
          {p.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        {/* The same sections whichever list the profile was opened from. */}
        {allowed('bench') && !member && <BenchProfile d={d} p={p} />}
        {!allowed('bench') && available(p) && !member && (
          <>
            <Title>{tr('Eligible openings')}</Title>
            {active
              .filter((j) => gap(j) && eligible(p, j, d.jobs))
              .map((j) => (
                <button type="button" className="pick" key={j.id} onClick={() => open('job', j.id)}>
                  {j.title} ({j.client})
                  <ChevronRight />
                </button>
              ))}
            {!active.some((j) => gap(j) && eligible(p, j, d.jobs)) && (
              <p>{tr('No exact matches yet.')}</p>
            )}
          </>
        )}
        <Levels d={d} p={p} />
        {!live && d.allowed('skills') && <Verification d={d} p={p} />}
        {allowed('allocation') && <Assignments d={d} p={p} />}
      </>,
    );
  }
  if ((m === 'candidate' || m === 'interview') && candidate) {
    const c = candidate,
      j = position(c),
      hasJD = c.job && j.skills.length > 0,
      appointments = d.meetings.filter((i) => (i.app || i.id) === c.id),
      list = filterCandidates(d).sort((a, b) =>
        route.sort === 'name' ? a.name.localeCompare(b.name) : 0,
      ),
      idx = list.findIndex((x) => x.id === c.id),
      // A position is only needed for the offer, so an open application can always be worked.
      movable = manage && !c.standby && !c.reconfirm && !closed(c) && (!live || (j.gate === 'Approved' && gap(j) >= 1));
    const t = (vi, en) => (lang === 'vi' ? vi : en);
    const rating = cardScore(c) ?? c.rating;
    const interviewRating = !member && (rating == null ? tr('Unrated') : Math.round(rating*20)+' / 100');
    const meta = [
      [t('Phụ trách','Recruiter'), !member && c.owner],
      [tr('Applied'), fullDate(c.applied)],
      [tr('In stage since'), fullDate(c.since)],
    ];
    const canRead = field => !live && d.access.field(field) > 0;
    const notes = [...(c.notes || []), ...(profile?.applications || [])
      .filter(a => a.application_id === c.id && a.note).map(a => a.note)];
    const selectedRound = appointments.find(i => i.id === route.focusRound);
    const canSchedule = d.canBook && (live ? c.active && c.stage !== 'Offer' :
      movable && !c.pool && matchable(c) && ['Attached','Screening','Interview'].includes(c.stage));
    const openRound = (i, roundAction) => go({
      modal: roundAction === 'book' ? 'schedule' : 'interview',
      id: c.id, appointment: i?.id || null, roundAction, slot: null, platform: null,
    });
    const showJourney = !live && manage && d.allowed('candidates') && !c.pool && !outcomes.includes(c.stage);
    const move = (s) => write(`${c.name} moved to ${s}`, (n) => advance(n, c.id, s));
    const stuckAlert = !live && manage ? stuck(d.db).find((x) => x.c.id === c.id) : null;
    const rejectForm = (
                <Action
                  label="Confirm decline"
                  danger
                  run={async (v) => {
                    return write(['Rejected', c.name], (n) => {
                      rejectTo(n, c.id, v.reason, v.destination);
                      const x = n.candidates.find((a) => a.id === c.id);
                      if (x.destination !== 'Close application') x.tags = split(v.tags || v.reason);
                    });
                  }}
                >
                  <Field label="Reason" name="reason" />
                  <label>
                    {t('Chuyển hồ sơ đến', 'Move the profile to')}
                    <select name="destination" required defaultValue="">
                      <option value="" disabled>
                        —
                      </option>
                      {rejectDestinations.filter(k=>k==='Close application'||permitted(c,k==='Contacted'?'contact':'future')).map((k) => (
                        <option key={k} value={k}>
                          {tr(k)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Field label="Rejection tags" name="tags" required={false} />
                </Action>
    );
    return panel(
      'Application details',
      <>
        {idx >= 0 && list.length > 1 && (
          <div className="row candidatePager">
            <button
              type="button"
              aria-label={tr('Previous')}
              disabled={!idx}
              onClick={() => go({ id: list[idx - 1].id }, true)}
            >
              <ChevronLeft />
            </button>
            {idx + 1} {tr('of')} {list.length}
            <button
              type="button"
              aria-label={tr('Next')}
              disabled={idx === list.length - 1}
              onClick={() => go({ id: list[idx + 1].id }, true)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
        <div className="option candidateHead">
          <Person p={c} />
          <Tag>{stageKey(c)}</Tag>
        </div>
        {c.requiresJobDecision && d.hm && <p className="notice">
          {t('Đơn đã đổi vị trí. Xem phiếu phỏng vấn và chốt lại kết quả cho JD này.', 'Position changed. Review the scorecards and decide for this position.')}
        </p>}
        {c.reviewVersion && <p className="notice">JD v{c.reviewVersion} · {t('Cần rà soát lại','Review required')}
          {((c.decisions?.length || c.cards && Object.keys(c.cards).length) ? d.hm && d.access.identity===(j?.requesterId||'hiring_manager') : d.access.can('manage')) && <button type="button" onClick={()=>write('JD',db=>{
            const x=db.candidates.find(x=>x.id===c.id);
            x.events.unshift('JD v'+x.reviewVersion+' · '+d.access.identity);
            delete x.reviewVersion;
          },()=>{})}>{tr('Confirm')}</button>}
        </p>}
        {c.standby && <p className="notice">Standby · {c.standby.followUp.join(' · ')}</p>}
        {c.reconfirm && manage && <button type="button" onClick={()=>write('Confirmed',db=>{
          const x=db.candidates.find(x=>x.id===c.id);
          if(!matchable(x)) throw Error('Consent required');
          if (x.job && !db.jobs.some(job=>job.id===x.job && job.gate==='Approved' && gap(job)>0))
            throw Error('This application is no longer open.');
          delete x.reconfirm;
          x.events.unshift('Interest reconfirmed');
        },()=>{})}>{t('Đã xác nhận lại nguyện vọng','Confirm continued interest')}</button>}
        {c.stage === 'Paused' && (
          <p className="notice">
            {t('Tạm dừng vì ứng viên đang có offer ở vị trí khác.', 'Paused while this person has an offer on another job.')}
          </p>
        )}
        {stuckAlert && (
          <p className="notice warn">
            {t(
              `Đứng yên ${stuckAlert.days} ngày ở bước này, đã báo ${stuckAlert.to}.`,
              `No movement for ${stuckAlert.days} days, ${stuckAlert.to} notified.`,
            )}
          </p>
        )}
        <CandidateTabs
          key={c.id}
          initial={route.focusRound ? 'interviews' : ['Offer', 'Hired'].includes(c.stage) ? 'offer' : 'info'}
          panes={[
            [
              'info',
              <>
        {showJourney && (
          <Journey key={c.id} d={d} c={c} j={j} rejectForm={rejectForm} />
        )}
        {hasJD ? (
          <FitReview c={c} j={j} meta={meta} rating={interviewRating}
            showPay={canRead('expected')} showBudget={canRead('budget')} />
        ) : c.skills.length > 0 && (
          <section className="candidateSkills"><strong>{tr('Skills')}</strong>
            <div className="chips">{c.skills.map(s => <span key={s}>{s}</span>)}</div>
          </section>
        )}
        <Facts title={t('Hồ sơ ứng tuyển','Application profile')} rows={[
          [tr('Source'),tr(c.source)],
          ...(!hasJD ? [...meta,[t('Điểm phỏng vấn','Interview rating'),interviewRating]] : []),
          [tr('Position'),j.id ? <button type="button" className="link" onClick={()=>open('job',j.id)}>{j.title}</button> : c.title],
          [tr('Project'), j.client],
          [t('Giá bán cho khách mỗi tháng','Monthly client rate'),canRead('rate') && j.monthly>0 && usd(j.monthly)],
          [t('Trần lương tháng','Monthly salary ceiling'),canRead('budget') && canRead('margin') && j.budget>0 && usd(j.budget)],
          [t('Lương offer mỗi tháng','Monthly offer'),canRead('offer') && c.offer && usd(c.offer.salary)],
          [t('Trạng thái offer','Offer status'),canRead('offer') && c.offer && tr(offerStatus(j,c.offer))],
          [t('Biên lợi nhuận của offer','Offer margin'),canRead('margin') && c.offer?.margin != null &&
            c.offer.margin.toLocaleString(locale,{maximumFractionDigits:1})+'%'],
        ]}/>
        {c.rejection && (
          <dl className="jobFacts factGrid candidateFacts">
            {[
              [tr('Reason'), c.rejection],
              [t('Hồ sơ chuyển đến', 'Profile moved to'), c.destination && tr(c.destination)],
              [t('Dừng ở bước', 'Stopped at'), c.rejectedAt && tr(c.rejectedAt)],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
        )}
        {!live && (
          <>
            <RoundCredit d={d} c={c}/>
            <Profile d={d} c={c} />
            <PrivateFields d={d} candidate={c} />
          </>
        )}
        {d.connected && <ApplicantActions d={d} c={c} />}
        {live && movable &&
          c.stage !== 'Offer' &&
          !(c.consent === 'Pending' && c.stage === 'Screening') && (
            <div className="row">
              <button
                type="button"
                className="primary"
                disabled={c.stage === 'Interview' && !readyForOffer(c, j)}
                aria-describedby={c.stage === 'Interview' && !readyForOffer(c, j) ? 'offerRequirements' : undefined}
                onClick={() => move(stages[stages.indexOf(c.stage) + 1])}
              >
                {c.stage === 'Offer'
                  ? tr('Mark hired')
                  : tr('Move to ') + tr(stages[stages.indexOf(c.stage) + 1])}
                <ArrowRight />
              </button>
              {/* A locked button says why, right beside it. */}
              {c.stage === 'Interview' && !readyForOffer(c, j) && (
                <small id="offerRequirements" className="lockNote">
                  {tr('Pass every round with complete scorecards and a final hire recommendation.')}
                </small>
              )}
              <details>
                <summary>{tr('Reject')}</summary>
                <Action
                  label="Confirm decline"
                  danger
                  run={async (v) => {
                    return write(['Rejected', c.name], (n) => {
                      rejectTo(n, c.id, v.reason, v.destination);
                      const x = n.candidates.find((a) => a.id === c.id);
                      if (x.destination !== 'Close application') x.tags = split(v.tags || v.reason);
                    });
                  }}
                >
                  <Field label="Reason" name="reason" />
                  <label>
                    {t('Chuyển hồ sơ đến', 'Move the profile to')}
                    <select name="destination" required defaultValue="">
                      <option value="" disabled>
                        —
                      </option>
                      {rejectDestinations.filter(k=>k==='Close application'||permitted(c,k==='Contacted'?'contact':'future')).map((k) => (
                        <option key={k} value={k}>
                          {tr(k)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Field label="Rejection tags" name="tags" required={false} />
                </Action>
              </details>
            </div>
          )}
        {manage &&
          c.pool &&
          form(
            'Create application',
            (v) =>
              write(
                `Application created for ${c.name}`,
                (n) => startPool(n, v.job, c.id),
                () => nav('candidates', { stage: 'Attached' }),
              ),
            <label>
              {tr('New application')}
              <select required name="job">
                {active
                  .filter(
                    (g) =>
                      g.gate === 'Approved' &&
                      gap(g) >= 1 &&
                      (live || sourceCapacity(g) || g.talentIds?.includes(c.id)) &&
                      !candidates.some(
                        (a) => a.name === c.name && !a.pool && a.job === g.id,
                      ),
                  )
                  .map((g) => (
                    <option value={g.id} key={g.id}>
                      {g.title} ({g.client})
                    </option>
                  ))}
              </select>
            </label>,
          )}
              </>,
            ],
            [
              'interviews',
              allowed('interviews') && (
                <InterviewRounds appointments={appointments} role={route.role} initial={selectedRound?.id}
                  booking={(round) => canSchedule && <button type="button" onClick={() => openRound(round,'book')}>
                    {t('+ Đặt lịch', '+ Schedule interview')}
                  </button>}
                  canBook={canSchedule}
                  canManage={live ? d.permit('hiring.candidate.manage') : manage}
                  canFeedback={!live && d.access.can('feedback') && (member || hm || manage)}
                  canScore={(i) => !live && d.access.can('feedback') &&
                    i.panel?.some(p => manage || p.user_id === d.access.person)}
                  live={live} openRound={openRound}
                />
        )],
        ['history', <>
        {profile?.error && <p>{tr('Profile unavailable.')}</p>}
        {c.history?.length>0 && <Records title={t('Lịch sử chuyển bước','Stage history')}
          columns={[t('Ngày','Date'),t('Bước tuyển dụng','Stage')]}
          rows={c.history.slice().reverse().map(h=>[fullDate(h.at), tr(h.stage)])}/>}
        <Records title={tr('Activity')} columns={[t('Thứ tự','Order'),t('Hoạt động','Activity')]}
          rows={[...(c.events || []),...(profile?.timeline || []).map(e=>
            e.summary.replace(/requisition [a-f0-9-]{36}/gi,tr('a position')))]
            .map((e,i)=>[i+1,event(e)])} className="profileActivity"/>
        {live && (
          <a href={`http://localhost:5175/candidates/${c.person}`}>{tr('Open full profile ↗')}</a>
        )}
              </>,
            ],
            [
              'notes',
              !member && (
                <>
        <div className="profileNotes">
          <h3>{t('Đánh giá tổng thể','Overall rating')}</h3>
          {movable ? form(
            'Save rating',
            v => edit(c,'Rating updated',x=>{ x.rating = Number(v.rating)/20; },()=>{}),
            <label>{t('Điểm trên thang 100','Score out of 100')}
              <select name="rating" key={c.rating} defaultValue={c.rating == null ? '' : c.rating*20} required>
                <option value="" disabled>{tr('Unrated')}</option>
                {[0,20,40,60,80,100].map(n=><option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          ) : <Facts rows={[[t('Điểm','Score'), c.rating == null ? tr('Unrated') : c.rating*20+' / 100']]}/>}
          {notes.length ? <Records title={tr('Team notes')} columns={[t('Người ghi','Author'),t('Ghi chú','Note')]}
            rows={notes.map(s=>noteRow(s,tr))} className="profileJournal"/> :
            <p>{t('Chưa có ghi chú nội bộ','No team notes yet')}</p>}
          {(manage || hm) && form('Add note',
            v => edit(c,'Note added',x=>{ (x.notes ??= []).push({author:role,text:v.note}); },()=>{}),
            <label>{tr('Team note')}<textarea key={notes.length} name="note" aria-label={tr('Team note')} required /></label>)}
        </div>
                </>
              ),
            ],
            [
              'offer',
              !live && (c.offer || c.origin === 'Internal' || ['Offer', 'Hired'].includes(c.stage)) && (
                <>
        {!live &&
          allowed('offers') &&
          d.access.field('offer') > 0 &&
          (((j.gate === 'Approved'||['Sent','Accepted'].includes(c.offer?.state)) && c.stage === 'Offer') || (c.stage === 'Hired' && c.offer)) && (
            <Offer d={d} c={c} />
          )}
                  <AfterHire d={d} c={c} j={j} write={write} manage={manage} />
                </>
              ),
            ],
          ]}
        />
      </>,
    );
  }
  return panel('Unavailable', <p>{tr('This item is outside the current view.')}</p>);
}

export { App };

if (document.getElementById('root'))
  createRoot(document.getElementById('root')).render(
    <Gate>
      <App />
    </Gate>,
  );
