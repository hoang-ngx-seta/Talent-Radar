import { Resources } from './Resources.jsx';
import './resources.css';
import { Journey, Handoff } from './HiringSteps.jsx';
import { nextStep } from './hiringSteps.js';
import { ApprovalList } from './requests/Approval.jsx';
import { TAQueue, ReleaseTasks, TATasks } from './TA.jsx';
import { Workspace, ReviewInbox, reviewable } from './requests/Workspace.jsx';
import { Report } from './Report.jsx';
import { teamMean } from './bi.js';
import { Recruiting, Pipeline } from './Recruiting.jsx';
import { startPool, band, talent, sourceCapacity } from './decision.js';
import { Bell } from 'lucide-react';
import { Access, PrivateFields } from './Access.jsx';
import { assertWrite, policyFor, roleList, users } from './access.js';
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
  CapacityPlan,
  Cards,
  JobPlan,
  Layout,
  Mobility,
  Profile,
  Shortfall,
  Verification,
} from './Flows.jsx';
import { Applicant, IntakeSettings } from './Intake.jsx';
import { Language, language, useLanguage } from './i18n.js';
import { loadOn, readyForOffer, upgrade } from './model.js';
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
import { dayOf, due, Schedule, Views } from './Schedule.jsx';
import { loadTone } from './tones.js';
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
  Menu,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  SlidersHorizontal,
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
import {
  advance,
  allocate,
  available,
  coverage,
  date,
  eligible,
  gap,
  matchedSkills,
  roles,
  seed,
  split,
  stages,
} from './model.js';
import './style.css';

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
  ['Workforce', 'demand', 'bench', 'allocation', 'skills', 'mobility'],
  ['Recruitment', 'positions', 'candidates', 'interviews', 'offers', 'onboarding', 'talent'],
  ['Administration', 'settings'],
];
const key = 'seta-workforce-sandbox-v2';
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
function Person({ p, sub }) {
  return (
    <span className="person">
      {avatar(p.name)}
      <span>
        <strong>{p.name}</strong>
        <small>{sub || p.title}</small>
      </span>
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
function Modal({ children, close, title, wide, workspace }) {
  const { tr } = useLanguage();
  const ref = React.useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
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
        <LanguagePicker />
        <button type="button" className="icon" aria-label={tr('Close')} onClick={close}>
          <X />
        </button>
      </div>
      <div className="inside">{children}</div>
    </dialog>
  );
}
function Table({ head, rows, open, empty = 'No results for these filters.' }) {
  const { tr, lang } = useLanguage();
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{tr(h)}</th>
            ))}
            {open && <th aria-label={lang === 'vi' ? 'Mở' : 'Open'} />}
          </tr>
        </thead>
        <tbody>
          {rows.map(([id, ...cells]) => (
            <tr
              key={id}
              className={open ? 'interactive' : ''}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && e.key === 'Enter') open?.(id);
              }}
              onClick={() => open?.(id)}
            >
              {cells.map((c, i) => (
                <td key={head[i]}>
                  {!i && open ? (
                    <button type="button" className="rowbutton">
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
    [db, D] = useState(() => upgrade(JSON.parse(localStorage.getItem(key) || 'null') || seed())),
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
  const { tr, event, locale } = i18n;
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
    canAdd = manage && access.field('contact') === 2,
    canReview = (gate) =>
      !live &&
      access.can('approvals') &&
      access.can({ CPO: 'budget', CEO: 'exception', 'TA Manager': 'ta' }[gate]) &&
      (gate !== 'TA Manager' || access.field('offer') === 2) &&
      (gate !== 'CPO' || access.field('budget') === 2);
  const allowed = (k) =>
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
        : access.can(k);
  const page =
    (!live || server) && Object.hasOwn(pages, route.page) && allowed(route.page)
      ? route.page
      : 'overview';
  const pageTitle = tr(pages[page][0]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `${pageTitle} | SETA`;
  }, [lang, pageTitle]);
  const go = (change, replace = false) => {
    const data = { ...route, lang, ...change },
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
      page,
      allocationJob: null,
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
      ...opts,
    });
    window.scrollTo(0, 0);
  };
  const open = (modal, id) =>
      go({
        modal,
        id,
        allocationJob: null,
        effort: null,
        slot: null,
        platform: null,
        appointment: null,
      }),
    close = () =>
      go({ modal: null, id: null, allocationJob: null, effort: null, appointment: null }, true);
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
  const { people, candidates, jobs } = visible;
  const active = coverage(
    jobs.filter((j) =>
      ['Approved', 'Hiring Manager', 'TA Manager', 'CEO', 'CPO', 'HRM'].includes(j.gate),
    ),
    people,
  );
  const pending = jobs.filter(
    (j) =>
      (['TA Manager', 'CEO', 'CPO', 'HRM'].includes(j.gate) || j.changeSource || j.amendment) &&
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
          ...(c.previousMeetings || []).map((m) => ({ ...c, ...m, app: c.id })),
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
  const write = (msg, fn, after = close) => {
    if (live) return;
    try {
      const current = JSON.parse(localStorage.getItem(key) || 'null');
      if (current && (current.revision || 0) !== (db.revision || 0)) {
        D(upgrade(current));
        throw Error('Record changed or unavailable. Refresh and review.');
      }
      const next = structuredClone(db);
      fn(next);
      const previous = new Map(db.candidates.map((c) => [c.id, c]));
      for (const c of next.candidates)
        if (
          !previous.has(c.id) ||
          JSON.stringify({ ...c, owner: null }) !==
            JSON.stringify({ ...previous.get(c.id), owner: null })
        )
          c.updatedAt = Date.now();
      if (msg !== 'Sample restored' || !admin) assertWrite(db, next, access);

      upgrade(next);
      next.revision = (db.revision || 0) + 1;
      next.log.unshift({
        id: uid(),
        role: access.user?.name || role,
        msg,
        time: new Date().toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' }),
        timestamp: Date.now(),
      });
      localStorage.setItem(key, JSON.stringify(next));
      D(next);
      after();
      M(msg);
    } catch (e) {
      window.alert(tr(e.message));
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
          {k === 'source' ? tr(o) : o.title || o}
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
  const canAllocate = live
    ? permit('pm.project.manage') && permit('pm.project.read') && server.rosterReady
    : access.can('assign') && allowed('allocation');
  const canBook = live
    ? (route.mode === 'booking' || connected) && server.canBook
    : access.can('schedule') && allowed('interviews');
  const data = {
    connected,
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
    scheduled: (start, booked) => {
      nav('interviews', {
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
    rateBand: (id, high) => band(db.jobs.find((j) => j.id === id) || {}, high, db.rules),
    poolProfiles:
      live || !create
        ? []
        : db.candidates
            .filter(
              (c) =>
                c.stage === 'Pool' &&
                c.consent === 'Granted' &&
                (!c.retainUntil || c.retainUntil >= date()) &&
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
      talent(db, j)
        .filter(
          (c) =>
            visible.candidates.some((x) => x.id === c.id) ||
            (hm && access.can('create') && (!access.user || access.user.scope === 'default')),
        )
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
    changeRole: (v) => changeRole(v),
    db: live ? db : { ...db, ...visible },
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
          : ['overview', 'positions', 'demand'].includes(page) && permit('hiring.requisition.open')
            ? ['New demand', 'live-create']
            : page === 'candidates' && permit('hiring.candidate.create')
              ? ['Add candidate', 'live-add']
              : page === 'interviews' && canBook && route.view !== 'calendar'
                ? ['Schedule interview', 'schedule']
                : page === 'settings'
                  ? null
                  : page === 'candidates' && canAdd
                    ? ['Add candidate', 'add']
                    : ['overview', 'demand', 'positions'].includes(page) && create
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
          <div className="brand">
            <svg viewBox="0 0 36 36" aria-hidden="true">
              <path fill="#252832" d="M1 23L12 4h10L11 23zM14 23L25 4h10L24 23z" />
              <path fill="#211e32" d="m1 32 4-7h20l-4 7z" />
            </svg>
            SETA <span>{tr('Workforce')}</span>
          </div>
          <nav>
            {groups.map(
              ([name, ...items]) =>
                items.some(allowed) && (
                  <section key={name}>
                    <h4>{tr(name)}</h4>
                    {items.filter(allowed).map((k) => {
                      const [label, Icon] = pages[k];
                      return (
                        <button
                          type="button"
                          key={k}
                          aria-current={page === k ? 'page' : undefined}
                          onClick={() => nav(k)}
                        >
                          <Icon />
                          {tr(label)}
                          {k === 'approvals' && !!pending.length && <b>{pending.length}</b>}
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
              <strong>{live ? server.name : access.user?.name || tr(role)}</strong>
              <small>{tr(live ? role : 'Sample workspace')}</small>
            </div>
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
            <span className="crumb">
              SETA International <ChevronRight />
              {tr(pages[page][0])}
            </span>
            <LanguagePicker />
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
              <option value="sample">{tr('Sample data')}</option>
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
            className={page === 'interviews' && route.view === 'calendar' ? 'calendarPage' : ''}
          >
            <div className="pagehead">
              <div>
                <h1>
                  {tr(
                    page === 'overview'
                      ? member
                        ? 'My interviews'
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
                      : pages[page][0],
                  )}
                </h1>
              </div>
              {action && (
                <button
                  type="button"
                  className="primary"
                  onClick={() =>
                    action[1] === 'approvals'
                      ? nav('approvals')
                      : action[1] === 'add' && route.section === 'mine'
                        ? go({ modal: 'add', mine: access.user?.name || 'TA Manager' })
                        : open(action[1])
                  }
                >
                  {action[1] === 'approvals' ? <Inbox /> : <Plus />}
                  {tr(action[0])}
                </button>
              )}
            </div>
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
        {message && (
          <div className="toast" role="status">
            <Check />
            {event(message)}
          </div>
        )}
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
function WorkQueue({ d }) {
  const { tr } = useLanguage();
  const tasks = attention(d).filter((n) => n.task && n.page !== 'approvals');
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
  const manager =
    !d.live && d.role === 'TA Manager' && d.access.can('ta') && d.allowed('approvals');
  const recruiting = (manager || (d.rec && !d.live)) && d.allowed('candidates');
  const analysis =
    !d.live &&
    (d.member ||
      (d.role === 'Super Admin'
        ? d.admin
        : d.allowed('candidates') &&
          ['Recruiter', 'TA Manager', 'Hiring Manager', 'CEO', 'CPO'].includes(d.role)));
  const reports = [
    ...(analysis ? [['bi', lang === 'vi' ? 'Tình hình chung' : 'Summary']] : []),
    ...(d.allowed('demand') && !d.rec ? [['capacity', 'Staffing forecast']] : []),
    ...(!d.member && d.allowed('candidates') ? [['hiring', 'Hiring results']] : []),
  ];
  const work = [
    ['home', manager ? 'My team' : 'Summary'],
    ...(manager && recruiting ? [['mine', 'My work']] : []),
  ];
  const selected = [...work, ...reports].find(([key]) => key === d.route.section)?.[0] || 'home';
  const report = reports.some(([key]) => key === selected);
  const views = analysis ? (report ? reports : work) : [...work, ...reports];
  const apps = d.candidates.filter((c) => c.stage !== 'Pool' && inPeriod(c, d.route.period));
  const sources = [...new Set(apps.map((c) => c.source))];
  const groups = [...new Set([...stages.slice(0, 6), ...apps.map((c) => c.stage)])];
  const hired = apps.filter((c) => c.stage === 'Hired').length;
  return (
    <>
      {analysis && (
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
      {manager && selected === 'home' && <TATasks d={d} />}
      {d.hm && !d.live && d.allowed('demand') && <ReleaseTasks d={d} />}
      {selected === 'bi' ? (
        <Report key={d.access.identity} d={d} benchmark={benchmark} />
      ) : selected === 'capacity' ? (
        <>
          {(manager || analysis) && <Outlook {...d} />}
          <Forecast d={d} />
        </>
      ) : selected === 'hiring' ? (
        <>
          <section className="panel tablepanel">
            <Title action={<Period d={d} />}>{tr('Recruitment by source')}</Title>
            <div className="reportIntro">
              <strong>
                {lang === 'vi'
                  ? hired
                    ? `Đã tuyển ${hired} người từ ${apps.length} hồ sơ`
                    : apps.length
                      ? `${apps.length} hồ sơ, chưa có ai được tuyển`
                      : 'Chưa có hồ sơ trong kỳ này'
                  : [hired, 'hires from', apps.length, 'applications'].join(' ')}
              </strong>
              <p>
                {tr(
                  'Each application counts once at its current stage. Select a number to see the applications.',
                )}
              </p>
            </div>
            <Table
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
      candidates.filter((c) => c.stage === 'New').length,
      'New applications',
      'Start screening',
      'candidates',
      UserRoundSearch,
      { stage: 'New' },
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
        <div className="chartKey">
          {[
            [total, 'Seats requested'],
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
        {jobs.length > 0 && (
          <div className="caption" aria-live="polite">
            {lang === 'vi' ? (
              <>
                Đến {fmt(date(weeks * 7))},{' '}
                {missing ? (
                  <>
                    còn thiếu{' '}
                    <strong>
                      {missing.toLocaleString('vi-VN')}{' '}
                      {Number.isInteger(missing) ? 'vị trí' : 'FTE'}
                    </strong>
                  </>
                ) : (
                  'đã đủ người'
                )}
                {includeBench && matches > 0
                  ? ` nếu điều chuyển được ${matches} người`
                  : !includeBench
                    ? ' nếu chưa điều chuyển nội bộ'
                    : ''}
                .
              </>
            ) : (
              <>
                By {fmt(date(weeks * 7))},{' '}
                {missing ? (
                  <>
                    <strong>
                      {missing}{' '}
                      {Number.isInteger(missing)
                        ? missing === 1
                          ? 'position'
                          : 'positions'
                        : 'FTE'}
                    </strong>{' '}
                    {missing === 1 ? 'remains' : 'remain'} open
                  </>
                ) : (
                  'all positions are covered'
                )}
                {includeBench && matches > 0
                  ? ` if ${matches} ${matches === 1 ? 'person transfers' : 'people transfer'} internally`
                  : !includeBench
                    ? ' before internal transfers'
                    : ''}
                .
              </>
            )}
          </div>
        )}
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
                    {j.client} <span className="metaValue">{tr(j.gate)}</span>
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

function JobTable({ rows, open, candidates, page, route }) {
  const { tr, fmt } = useLanguage();
  return (
    <Table
      head={['Position', 'Due date', 'Coverage', 'Unfilled', 'Applicants', 'Status']}
      rows={rows.map((j) => [
        j.id,
        <>
          <strong>{j.title}</strong>
          <small>
            {j.client} {j.requestGroup && '#' + j.requestGroup.slice(0, 8)}
          </small>
        </>,
        fmt(j.due),
        <div key="meter" className="line">
          <Meter a={j.filled} b={j.options?.length || 0} c={j.missing ?? gap(j)} />
          <span>
            {j.filled}/{j.qty}
          </span>
        </div>,
        gap(j),
        candidates.filter((c) => c.job === j.id && !['Hired', 'Pool', 'Rejected'].includes(c.stage))
          .length,
        <Tag key="status">
          {j.gate !== 'Approved'
            ? {
                'TA Manager': 'TA review',
                CPO: 'Awaiting CPO approval',
                CEO: 'Awaiting CEO approval',
              }[j.gate] || j.gate
            : !gap(j)
              ? 'Filled'
              : j.missing === 0
                ? 'Internal matches available'
                : j.due && j.due <= date(14)
                  ? j.due < date()
                    ? 'Overdue'
                    : 'Due soon'
                  : 'Open'}
        </Tag>,
      ])}
      open={(id) => open('job', id)}
      empty={tr(
        page === 'approvals' && !route.q && !route.skill && !route.filter
          ? 'No requests awaiting your approval.'
          : 'No positions in this view.',
      )}
    />
  );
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
      ? ['Pool']
      : page === 'offers'
        ? ['Offer', 'Hired']
        : [
            ...new Set([
              ...stages.slice(0, 6),
              ...candidates.filter((c) => c.stage !== 'Pool').map((c) => c.stage),
            ]),
          ];
  const pool = candidates.filter((c) => list.includes(c.stage) && inPeriod(c, route.period));
  const scopedPool = pool.filter((c) => matchesCandidate(c, d));
  const mainPool = scopedPool.filter(
    (c) => route.filter === 'includingRejected' || c.stage !== 'Rejected',
  );
  const consent = mainPool.filter(consentDue);
  const tabsPool = route.filter === 'consent' ? consent : scopedPool;
  const [compact, C] = useState(() => localStorage.getItem(`seta-compact-${d.role}`) === 'true');
  useEffect(() => {
    localStorage.setItem(`seta-compact-${d.role}`, String(compact));
  }, [compact, d.role]);
  const [columns, B] = useState(false);
  const [hidden, H] = useState(() =>
    JSON.parse(
      localStorage.getItem(`seta-columns-${d.role}`) || '["Source","Skills","Since","Consent"]',
    ),
  );
  const columnsList = [
    'Position',
    'Stage',
    'Skill fit',
    'Rating',
    'Next action',
    'Applied',
    'Source',
    'Skills',
    'Since',
    ...(!live && d.manage ? ['Consent'] : []),
  ];
  const shown = columnsList.filter(
    (h, i) => i === 0 || i === 1 || (!hidden.includes(h) && !(compact && i >= 5)),
  );
  const setHidden = (items) => {
    localStorage.setItem(`seta-columns-${d.role}`, JSON.stringify(items));
    H(items);
  };
  const filtered = filterCandidates(d);

  const sort = route.sort === 'name',
    U = (v) => filt('sort', v ? 'name' : null);
  const rows = sort ? [...filtered].sort((a, b) => a.name.localeCompare(b.name)) : filtered;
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
      {!live &&
        d.manage &&
        page === 'candidates' &&
        !route.fromReport &&
        (consent.length > 0 || route.filter === 'consent') && (
          <div className="consent">
            <Clock3 size={16} /> {consent.length} {tr('awaiting consent for 7+ days')}{' '}
            <button
              type="button"
              className="link"
              onClick={() =>
                d.go({ stage: null, filter: route.filter === 'consent' ? null : 'consent' }, true)
              }
            >
              {route.filter === 'consent' ? tr('Clear consent filter') : tr('Review list')}{' '}
              <ArrowRight />
            </button>
          </div>
        )}
      {list.length > 1 && (
        <div className="tabs">
          {['All', ...list].map((t) => (
            <button
              type="button"
              key={t}
              aria-pressed={(route.stage || 'All') === t}
              onClick={() =>
                d.go(
                  {
                    stage: t === 'All' ? null : t,
                    filter: route.filter,
                  },
                  true,
                )
              }
            >
              {tr(
                t === 'All' && page === 'candidates' && route.filter !== 'includingRejected'
                  ? 'Not rejected'
                  : t,
              )}
              <b>
                {t === 'All'
                  ? (route.filter === 'consent' ? consent : mainPool).length
                  : tabsPool.filter((c) => c.stage === t).length}
              </b>
            </button>
          ))}
        </div>
      )}
      <div className="tools">
        {page === 'candidates' && <Layout d={d} />}
        {query('Name, position or skill')}
        {select('job', 'All positions', jobs)}
        {select('source', 'All sources', [...new Set(pool.map((c) => c.source))])}
        {select('skill', 'All skills', [...new Set(pool.flatMap((c) => c.skills))].sort())}
        {reset}
        <button type="button" onClick={() => B(true)}>
          <SlidersHorizontal />
          {tr('Columns')}
        </button>
        {columns && (
          <Modal title="Table columns" close={() => B(false)}>
            <p>
              {tr('Candidate, position and stage stay visible. Choices are saved for')} {tr(d.role)}
              .
            </p>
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
      </div>
      <div className="result">
        <small>
          {rows.length} {tr(rows.length === 1 ? 'application' : 'applications')}
          {route.filter === 'consent' ? ` (${tr('Consent overdue')})` : ''}
        </small>
        <button type="button" className="link" onClick={() => U(!sort)}>
          {sort ? tr('Default order') : tr('Sort by name')}
        </button>
      </div>
      {!rows.length ? (
        <div className="empty">
          {tr(
            route.q ||
              route.stage ||
              route.job ||
              route.skill ||
              route.source ||
              route.filter ||
              route.period
              ? 'No matching applications. Try a different search or clear the filters.'
              : page === 'talent'
                ? 'The talent pool is empty.'
                : page === 'offers'
                  ? 'No offers yet.'
                  : 'No applications yet.',
          )}
        </div>
      ) : page === 'candidates' && route.layout === 'board' ? (
        <Board d={d} rows={rows} />
      ) : (
        <Table
          head={['Candidate', ...shown]}
          rows={rows.map((c) => {
            const j = position(c);
            const cells = {
              Position: (
                <>
                  {j.title}
                  <small>{j.client}</small>
                </>
              ),
              Stage: <Tag>{c.stage}</Tag>,
              'Skill fit': j.skills.length ? (
                <span className="fit">
                  <i
                    aria-hidden="true"
                    style={{
                      '--match': `${(matchedSkills(c, j).length / j.skills.length) * 100}%`,
                    }}
                  />
                  {matchedSkills(c, j).length} / {j.skills.length}
                </span>
              ) : (
                '—'
              ),
              Rating: c.rating != null ? `${c.rating}/5` : tr('Unrated'),
              'Next action': tr(next(c, d)),
              Applied: c.applied?.startsWith(date()) ? tr('Today') : fmt(c.applied),
              Source: tr(c.source),
              Skills: c.skills.join(', ') || '—',
              Since: c.since ? fmt(c.since) : '—',
              Consent: tr(c.consent),
            };
            return [
              c.id,
              <Person key="candidate" p={c} sub={tr(c.source)} />,
              ...shown.map((h) => cells[h]),
            ];
          })}
          open={(id) => open('candidate', id)}
        />
      )}
    </section>
  );
}
function searchable(value) {
  return value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}
const consentDue = (c) => c.consent === 'Pending' && c.applied <= date(-7);
function matchesCandidate(c, { route: r, search, position }) {
  return (
    (!r.mine || position(c).owner === r.mine) &&
    (!r.job || r.job === c.job) &&
    (!r.skill || c.skills.includes(r.skill)) &&
    (!r.source || r.source === c.source) &&
    search(c.name, c.skills, position(c).title, position(c).client)
  );
}
function filterCandidates(d) {
  const { route: r, page, candidates } = d;
  return candidates.filter(
    (c) =>
      inPeriod(c, r.period) &&
      (page === 'talent'
        ? c.stage === 'Pool'
        : page === 'offers'
          ? ['Offer', 'Hired'].includes(c.stage)
          : c.stage !== 'Pool') &&
      (r.stage
        ? r.stage === c.stage
        : r.filter === 'includingRejected' || c.stage !== 'Rejected') &&
      (r.filter !== 'consent' || (consentDue(c) && c.stage !== 'Rejected')) &&
      matchesCandidate(c, d),
  );
}
function next(c, d) {
  if (!d.live && d.manage) return nextStep(c, d.position(c));
  if (c.stage === 'Interview' && c.status === 'cancelled') return 'Check schedule';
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
    { tr, fmt, locale, event } = l;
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
      <ReviewInbox key={d.access.identity} d={d}>
        <TAQueue d={d} />
      </ReviewInbox>
    );

  if (page === 'approvals' && !live && ['CPO', 'CEO'].includes(role))
    return (
      <ReviewInbox key={d.access.identity} d={d}>
        <ApprovalList d={d} Table={Table} l={l} />
      </ReviewInbox>
    );
  if (page === 'mobility' && !live) return <Mobility d={d} />;
  if (page === 'onboarding') return <Onboarding d={d} />;
  if (page === 'overview') {
    if (live && !server.req && !server.hire && !server.staff)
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
  if (['positions', 'demand', 'approvals'].includes(page)) {
    const list = (
      page === 'approvals'
        ? pending
        : page === 'positions'
          ? jobs.filter((j) => ['Approved', 'Paused', 'Cancelled'].includes(j.gate))
          : jobs
    )
      .map((j) => d.jobBy(j.id))
      .filter(
        (j) =>
          search(j.client, j.title, j.skills) &&
          (!route.skill || j.skills.includes(route.skill)) &&
          (f === 'urgent'
            ? j.gate === 'Approved' && j.missing && j.due && j.due <= date(14)
            : f === 'gap'
              ? gap(j)
              : true),
      );
    return (
      <section className="panel tablepanel">
        {page === 'demand' && !live && d.hm && <ReleaseTasks d={d} />}
        {page === 'demand' && d.create && <Shortfall d={d} />}
        <div className="tools">
          {page === 'positions' && <Layout d={d} />}
          {query('Find a position or account')}
          {select('skill', 'All skills', [...new Set(jobs.flatMap((j) => j.skills))])}
          <select
            aria-label={tr('Staffing status')}
            value={f || ''}
            onChange={(e) => filt('filter', e.target.value)}
          >
            <option value="">{tr('All requests')}</option>
            <option value="gap">{tr('Unfilled seats')}</option>
            <option value="urgent">{tr('Gaps due within 14 days')}</option>
          </select>
          {reset}
        </div>
        {page === 'positions' && list.length > 0 && route.layout === 'board' ? (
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
            m.title,
            position(m).title,
            m.panel?.map((p) => p.display_name),
          ) &&
          (f === 'due'
            ? due(m)
            : f === 'future'
              ? Date.parse(m.meeting) >= Date.now() && (!m.status || m.status === 'scheduled')
              : true),
      )
      .sort((a, b) => Date.parse(a.meeting) - Date.parse(b.meeting));
    const selectInterview = (id) => {
      const m = list.find((x) => x.id === id);
      d.go({ modal: 'interview', id: m.app || id, appointment: id, booked: null });
    };
    const booking = route.booked && meetings.find((m) => (live ? m.id : m.roomId) === route.booked);
    return (
      <section className="panel tablepanel interviewPanel">
        {booking && (
          <section className="confirmation">
            <div className="row">
              <strong>
                {tr(route.updated ? 'Interview rescheduled' : 'Interview scheduled')}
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
            <Room roleId={route.role} m={booking} detail />
          </section>
        )}
        <div className="tools">
          <Views d={d} />
          {query('Search interviews')}
          <select
            aria-label={tr('Interview status')}
            value={f || ''}
            onChange={(e) => filt('filter', e.target.value)}
          >
            <option value="">{tr('All interviews')}</option>
            <option value="future">{tr('Upcoming')}</option>
            <option value="due">{tr('Feedback due')}</option>
          </select>
          {(route.q || route.filter || route.calendars) && reset}
        </div>
        {route.view === 'calendar' ? (
          <Calendar booking={booking} list={list} d={d} select={selectInterview} />
        ) : (
          <Table
            head={['Candidate', 'Position', 'Date', 'Time', 'Room', 'Status']}
            rows={list.map((m) => [
              m.id,
              <Person key="person" p={m} sub={tr(m.source)} />,
              m.title || position(m).title,
              fmt(dayOf(m.meeting)),
              new Date(m.meeting).toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
              }),
              <Room roleId={route.role} key="room" m={m} />,
              <Tag key="status">
                {m.feedback
                  ? 'Reviewed'
                  : m.status && m.status !== 'scheduled'
                    ? m.status
                    : due(m)
                      ? 'Feedback due'
                      : 'Scheduled'}
              </Tag>,
            ])}
            open={selectInterview}
            empty={tr('No interviews in this view.')}
          />
        )}
      </section>
    );
  }
  if (!live && ['bench', 'allocation'].includes(page))
    return <Resources key={page + d.access.identity} d={d} />;
  if (['bench', 'skills', 'allocation'].includes(page)) {
    const list = people.filter(
      (p) =>
        (page !== 'bench' || available(p)) &&
        search(p.name, p.title, p.project, p.skills) &&
        (!route.skill || p.skills.includes(route.skill)),
    );
    const skills = [...new Set(people.flatMap((p) => p.skills))].sort();
    return (
      <section className="panel tablepanel">
        <div className="tools">
          {query('Name, skill or project')}
          {select('skill', 'All skills', skills)}
          {reset}
          <small>
            {list.length} {tr('people')}
          </small>
        </div>
        {page === 'bench' && <CapacityPlan d={d} list={list} />}
        {page === 'skills' ? (
          <Table
            head={['Employee', ...skills]}
            rows={list.map((p) => [
              p.id,
              <Person key="person" p={p} />,
              ...skills.map((s) =>
                p.skills.includes(s) ? (
                  <span key={s} className="tick" title={s}>
                    {p.levels?.[s] ? `${p.levels[s]}/5` : <Check size={16} />}
                  </span>
                ) : (
                  '—'
                ),
              ),
            ])}
            open={(id) => open('worker', id)}
          />
        ) : page === 'bench' ? (
          <Table
            head={['Employee', 'Skills', 'Available', 'Matching roles']}
            rows={list.map((p) => [
              p.id,
              <Person key="person" p={p} />,
              p.skills.join(', '),
              p.free <= date() ? tr('Now') : fmt(p.free),
              active.filter((j) => gap(j) && eligible(p, j, d.jobs)).length,
            ])}
            open={(id) => open('worker', id)}
            empty={tr('No confirmed availability in this view.')}
          />
        ) : (
          <Table
            head={[
              'Employee',
              'Project',
              'Load',
              ...(live ? ['Status'] : Array.from({ length: 6 }, (_, i) => fmt(date(i * 7)))),
            ]}
            rows={list.map((p) => [
              p.id,
              <Person key="person" p={p} />,
              p.project || '—',
              <span key="load" className="week" data-load={p.over ? 'over' : loadTone(p.load)}>
                {p.load === null ? tr('Unknown') : `${p.load}%`}
              </span>,
              ...(live
                ? [
                    p.over
                      ? tr('Overallocated')
                      : available(p)
                        ? tr('Bench')
                        : p.load
                          ? tr('Assigned')
                          : tr('Unconfirmed'),
                  ]
                : Array.from({ length: 6 }, (_, i) => {
                    const day = date(i * 7);
                    const load = loadOn(p, day);
                    const later = !load && p.ready > day;
                    return (
                      <span
                        key={day}
                        className="week"
                        data-load={later ? 'unknown' : loadTone(load)}
                      >
                        {load ? `${load}%` : later ? tr('Busy') : tr('Free')}
                      </span>
                    );
                  })),
            ])}
            open={(id) => open('worker', id)}
          />
        )}
      </section>
    );
  }
  return (
    <section className="panel">
      {live && <Title>{tr('Workspace access')}</Title>}
      {live && <p>{tr('Access follows your signed-in account.')}</p>}
      {!live && (
        <>
          <Access d={d} />
          <Rules d={d} />
          <IntakeSettings d={d} />
          <Title>{tr('Activity log')}</Title>
          <Table
            head={['When', 'Role', 'Action']}
            rows={db.log.map((l) => [
              l.id,
              l.timestamp
                ? new Date(l.timestamp).toLocaleString(locale, {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })
                : l.time,
              tr(l.role),
              event(l.msg),
            ])}
            empty={tr('No changes yet.')}
          />
          <p>{tr('Changes are shared across the seven sample roles in this browser.')}</p>
          <button type="button" onClick={() => open('reset')}>
            <RotateCcw />
            {tr('Reset sample data')}
          </button>
        </>
      )}
      {live && <a href="http://localhost:5175/settings">{tr('Open hiring settings')}</a>}
    </section>
  );
}

function Feedback({ meeting, hasCards = false }) {
  if (!meeting.feedback) return null;
  const scores = meeting.panel?.flatMap((p) => meeting.cards?.[p.user_id]?.scores || []) || [];
  if (meeting.status === 'completed' && scores.length) {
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
function legacyNote(s, tr) {
  const role = roles.find((r) => s.startsWith(`${r} \u00b7 `));
  return role ? (
    <>
      <strong>{tr(role)}</strong>
      <br />
      {s.slice(role.length + 3)}
    </>
  ) : (
    s
  );
}
function occurrence(items, index) {
  const text = items[index];
  return JSON.stringify([text, items.slice(0, index).filter((x) => x === text).length]);
}
function Panel(d) {
  const { tr, fmt, locale, event } = useLanguage();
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
      wide={['create', 'add', 'job', 'live-create', 'live-add'].includes(m)}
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
            (candidate?.stage === 'Pool' && allowed('talent')) ||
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
  if (m === 'schedule' && d.canBook) return panel('Schedule interview', <Schedule d={d} />);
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
        <Person p={selected} sub={selected.title || position(selected).title} />
        <p>
          {new Date(selected.meeting).toLocaleString(locale, {
            dateStyle: 'short',
            timeStyle: 'short',
          })}{' '}
          ({selected.duration || 60} {tr('min')})
        </p>
        <p>
          <strong>{tr('Interview panel')}</strong>
          <br /> {selected.panel?.map((p) => p.display_name).join(', ') || '—'}
        </p>
        <Room roleId={route.role} detail m={selected} />
        {selected.invitation && (
          <>
            <p>
              {selected.invitation.position} ({tr(selected.invitation.type)})
            </p>
            <p>
              {selected.invitation.contact}{' '}
              {selected.invitation.phone && `(${selected.invitation.phone})`}
            </p>
            <p>{selected.invitation.message}</p>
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
        {!live && !applicant && <Cards d={interview} m={selected} />}
        {!applicant && <InterviewActions d={interview} m={selected} />}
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
          (member || hm) &&
          d.access.can('feedback') &&
          (!selected.status || selected.status === 'scheduled') &&
          form(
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
          aria-label={tr('Search workspace')}
          placeholder={tr('Find a page, person or position')}
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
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
                for (const k of ['accessRoles', 'accessHistory', 'organization', 'directory'])
                  delete n[k];
                Object.assign(n, seed());
                delete n.rules;
                delete n.targets;
              },
              () => {
                for (const k of Object.keys(localStorage))
                  if (k.startsWith('seta-inbox-v2-')) localStorage.removeItem(k);
                nav('overview');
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
    job?.workflow &&
    ((job.gate === 'Hiring Manager' && d.create && job.requesterId === d.access.identity) ||
      reviewable(d, job));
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
    const targets = active.filter(
      (j) =>
        j.gate === 'Approved' &&
        gap(j) >= 1 &&
        (!route.mine || j.owner === route.mine) &&
        (live || sourceCapacity(j)),
    );
    if (route.id && !targets.some((j) => j.id === route.id))
      return panel(
        'Add candidate',
        <p>
          {tr(
            'No unrestricted openings. Use the approved shortlist or ask TA to change the source.',
          )}
        </p>,
      );
    return panel('Add candidate', <Applicant d={d} targets={targets} />);
  }
  if (m === 'job' && job && (!member || (live && d.server.req))) {
    const j = job,
      canApprove = !live && !j.workflow && d.canReview(j.gate),
      found = people
        .filter((p) => available(p) && matchedSkills(p, j).length)
        .sort((a, b) => matchedSkills(b, j).length - matchedSkills(a, j).length);
    const decide = (gate) =>
      write([j.title, gate], (n) => {
        n.jobs.find((v) => v.id === j.id).gate = gate;
      });
    return panel(
      'Staffing request',
      <>
        <div>
          <Tag>{j.gate}</Tag>
          <h2>{j.title}</h2>
          {j.requestGroup && <small>#{j.requestGroup.slice(0, 8)}</small>}
          <dl className="jobFacts">
            <div>
              <dt>{tr('Client or project')}</dt>
              <dd>{j.client}</dd>
            </div>
            <div>
              <dt>{tr('Required by')}</dt>
              <dd>{fmt(j.due)}</dd>
            </div>
            <div>
              <dt>{tr(Number.isInteger(gap(j)) ? 'Vacancies' : 'Unfilled FTE')}</dt>
              <dd>
                {gap(j).toLocaleString(locale)} / {j.qty}
              </dd>
            </div>
          </dl>
          {j.reference && <small>{j.reference}</small>}
        </div>
        <div className="chips">
          {j.skills.map((s) => (
            <span key={s}>
              {s}
              {j.minimum?.[s] ? ` ≥ ${j.minimum[s]}/5` : ''}
            </span>
          ))}
        </div>
        {!live && <Handoff d={d} j={j} />}
        {!live && j.workflow && <Review d={d} j={j} key={j.id + j.gate + d.access.identity} />}
        {!live && <JobPlan d={d} j={j} />}
        {d.connected && <RequestActions d={d} j={j} />}
        {d.canAllocate && j.gate === 'Approved' && gap(j) > 0 && (
          <button type="button" onClick={() => open('assign', j.id)}>
            {tr('New allocation')}
          </button>
        )}
        {!live &&
          !j.amendment &&
          !j.changeSource &&
          plan &&
          !hm &&
          ['Approved', 'Paused', 'Declined'].includes(j.gate) && (
            <button
              type="button"
              onClick={() =>
                decide(
                  j.gate === 'Approved'
                    ? 'Paused'
                    : j.gate === 'Declined'
                      ? j.workflow
                        ? 'TA Manager'
                        : 'CPO'
                      : 'Approved',
                )
              }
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
        {j.reason && (
          <p>
            <strong>{tr('Reason')}</strong>
            <br /> {j.reason}
          </p>
        )}
        {canApprove && (
          <div className="row">
            <Action
              label={j.gate === 'CPO' ? 'Send to CEO' : 'Approve position'}
              run={(v) =>
                write([j.title, j.gate === 'CPO' ? 'CEO' : 'Approved'], (n) => {
                  const record = n.jobs.find((r) => r.id === j.id);
                  if (record.gate !== j.gate) throw Error('Access denied.');
                  if (j.gate === 'CPO') {
                    record.budget = Number(v.budget);
                    record.funded = Number(v.funded);
                    if (
                      !Number.isInteger(record.funded) ||
                      record.funded < record.qty ||
                      record.funded > (record.kind === 'backfill' ? 1 : 100)
                    )
                      throw Error('Outside funded headcount.');
                  }
                  record.gate = j.gate === 'CPO' ? 'CEO' : 'Approved';
                })
              }
            >
              {j.gate === 'CPO' ? (
                <>
                  <Field
                    label="Funded seats"
                    type="number"
                    name="funded"
                    min={j.qty}
                    max={j.kind === 'backfill' ? 1 : 100}
                    defaultValue={j.funded || j.qty}
                  />
                  <Field
                    type="number"
                    label="Budget"
                    name="budget"
                    defaultValue={j.salary || ''}
                    min={1}
                  />
                </>
              ) : (
                <p>
                  <strong>{tr('Budget')}</strong> {j.budget || '—'} USD
                </p>
              )}
            </Action>

            <details>
              <summary>{tr('Decline')}</summary>
              <Action
                danger
                label="Confirm decline"
                run={(v) =>
                  write(['Declined', j.title], (n) =>
                    Object.assign(
                      n.jobs.find((x) => x.id === j.id),
                      { gate: 'Declined', reason: v.reason },
                    ),
                  )
                }
              >
                <Field name="reason" label="Reason" />
              </Action>
            </details>
          </div>
        )}
        <section>
          <Title>{tr('Internal options')}</Title>
          <p>
            {tr(
              'Matches use recorded skills and availability by the requested date. Each placement uses one full seat.',
            )}
          </p>
          {found.map((p) => (
            <div className="option" key={p.id}>
              <button type="button" className="link" onClick={() => open('worker', p.id)}>
                <Person
                  p={p}
                  sub={
                    matchedSkills(p, j).length +
                    '/' +
                    j.skills.length +
                    tr(' skills, ') +
                    (p.free <= date() ? tr('Available now') : fmt(p.free))
                  }
                />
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
          {!found.length && <p>{tr('No available employees with overlapping skills.')}</p>}
        </section>
        {allowed('candidates') && (
          <section>
            <Title
              action={
                d.canAdd &&
                (live || sourceCapacity(j)) &&
                gap(j) >= 1 &&
                j.gate === 'Approved' && (
                  <button type="button" onClick={() => open('add', j.id)}>
                    <Plus />
                    {tr('Add')}
                  </button>
                )
              }
            >
              {tr('External candidates')}
            </Title>
            {candidates
              .filter((c) => c.job === j.id && c.stage !== 'Pool')
              .map((c) => (
                <button
                  type="button"
                  className="pick"
                  key={c.id}
                  onClick={() => open('candidate', c.id)}
                >
                  <Person p={c} sub={tr(c.stage)} />
                  <ChevronRight />
                </button>
              ))}
            <button type="button" className="link" onClick={() => nav('candidates', { job: j.id })}>
              {tr('Open filtered pipeline')} <ArrowRight />
            </button>
          </section>
        )}
      </>,
    );
  }
  if (m === 'worker' && worker) {
    const p = worker;
    return panel(
      'Employee profile',
      <>
        <Person p={p} />
        {!live && <PrivateFields d={d} person={p} />}
        {p.grade && (
          <small>
            {tr('Grade')} {p.grade}
          </small>
        )}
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
        <p>
          {p.project || tr('No active assignment')}
          <br /> {p.load ?? tr('Unknown')}
          {p.load != null ? tr('% assigned') : ''}
          {p.start ? `, ${tr('Starts')} ${fmt(p.start)}` : ''}
        </p>
        <div className="chips">
          {p.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        {!live &&
          d.access.can('verify') &&
          allowed('skills') &&
          form(
            'Update skills',
            (v) =>
              write(`Skills updated for ${p.name}`, (n) => {
                const x = n.people.find((x) => x.id === p.id);
                x.skills = split(v.skills);
                x.levels = Object.fromEntries(x.skills.map((s) => [s, x.levels?.[s] || null]));
              }),
            field('Recorded skills', 'skills', 'text', p.skills.join(', ')),
          )}
        {available(p) && !member && (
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
      panelAccess = !member || live || c.panel?.some((p) => p.user_id === d.access?.person),
      j = position(c),
      matched = matchedSkills(c, j),
      missing = j.skills.filter((skill) => !matched.includes(skill)),
      appointments = d.meetings.filter((i) => (i.app || i.id) === c.id),
      list = filterCandidates(d).sort((a, b) =>
        route.sort === 'name' ? a.name.localeCompare(b.name) : 0,
      ),
      idx = list.findIndex((x) => x.id === c.id),
      movable =
        manage &&
        j.gate === 'Approved' &&
        gap(j) >= 1 &&
        !['Rejected', 'Hired', 'Pool'].includes(c.stage);
    const move = (s) => write(`${c.name} moved to ${s}`, (n) => advance(n, c.id, s));
    return panel(
      'Application details',
      <>
        {idx >= 0 && list.length > 1 && (
          <div className="row">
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
          <Person p={c} sub={`${j.title} (${j.client})`} />
          <Tag>{c.stage}</Tag>
        </div>
        {!live && manage && d.allowed('candidates') && !['Pool', 'Rejected'].includes(c.stage) && (
          <Journey key={c.id} d={d} c={c} j={j} />
        )}
        <dl className="jobFacts">
          <div>
            <dt>{tr('Source')}</dt>
            <dd>{tr(c.source)}</dd>
          </div>
          <div>
            <dt>{tr('Applied')}</dt>
            <dd>{fmt(c.applied)}</dd>
          </div>
          {c.since && (
            <div>
              <dt>{tr('In stage since')}</dt>
              <dd>{fmt(c.since)}</dd>
            </div>
          )}
        </dl>
        <div className="chips">
          {c.skills.map((s) => (
            <span
              key={s}
              className={
                matched.some((skill) => skill.toLowerCase() === s.toLowerCase())
                  ? 'matchedSkill'
                  : ''
              }
            >
              {matched.some((skill) => skill.toLowerCase() === s.toLowerCase()) && (
                <Check size={13} aria-hidden="true" />
              )}
              {s}
            </span>
          ))}
        </div>
        {j.skills.length > 0 && (
          <p>
            <strong>
              {tr('Skill fit')} {matched.length}/{j.skills.length}
            </strong>
            {missing.length > 0 && (
              <>
                <small>{tr('Skills to verify')}</small>
                <span>{missing.join(', ')}</span>
              </>
            )}
          </p>
        )}
        {!live && manage && (
          <div className="option">
            <span>
              {tr('Data consent')} <small>{tr(c.consent)}</small>
            </span>
            {c.consent === 'Pending' && (
              <button
                type="button"
                onClick={() =>
                  edit(
                    c,
                    'Sample consent recorded',
                    (x) => {
                      x.consent = 'Granted';
                      x.consentLog = {
                        source: role,
                        at: new Date().toISOString(),
                        policy: 'Demo v1',
                      };
                    },
                    () => {},
                  )
                }
              >
                {tr('Record sample consent')}
              </button>
            )}
          </div>
        )}
        {c.rejection && (
          <p>
            <strong>{tr('Reason')}</strong>
            <br /> {c.rejection}
          </p>
        )}
        {!live && (
          <>
            <PrivateFields d={d} candidate={c} />
            <Profile d={d} c={c} />
          </>
        )}
        {d.connected && <ApplicantActions d={d} c={c} />}
        {!live &&
          allowed('offers') &&
          d.access.field('offer') > 0 &&
          ((j.gate === 'Approved' && c.stage === 'Offer') || (c.stage === 'Hired' && c.offer)) && (
            <Offer d={d} c={c} />
          )}
        {movable && c.stage === 'Interview' && !readyForOffer(c, j) && (
          <p>{tr('Complete all interview scorecards first.')}</p>
        )}
        {movable &&
          c.stage !== 'Offer' &&
          !(c.consent === 'Pending' && c.stage === 'Screening') && (
            <div className="row">
              <button
                type="button"
                className="primary"
                disabled={c.stage === 'Interview' && !readyForOffer(c, j)}
                onClick={() => move(stages[stages.indexOf(c.stage) + 1])}
              >
                {c.stage === 'Offer'
                  ? tr('Mark hired')
                  : tr('Move to ') + tr(stages[stages.indexOf(c.stage) + 1])}
                <ArrowRight />
              </button>
              <details>
                <summary>{tr('Reject')}</summary>
                <Action
                  label="Confirm decline"
                  danger
                  run={(v) =>
                    write(['Rejected', c.name], (n) => {
                      advance(n, c.id, 'Rejected');
                      Object.assign(
                        n.candidates.find((a) => a.id === c.id),
                        { rejection: v.reason, tags: split(v.tags || v.reason) },
                      );
                    })
                  }
                >
                  <Field label="Reason" name="reason" />
                  <Field label="Rejection tags" name="tags" required={false} />
                </Action>
              </details>
            </div>
          )}
        {manage &&
          c.stage === 'Pool' &&
          form(
            'Create application',
            (v) =>
              write(
                `Application created for ${c.name}`,
                (n) => startPool(n, v.job, c.id),
                () => nav('candidates', { stage: 'New' }),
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
                        (a) => a.name === c.name && a.stage !== 'Pool' && a.job === g.id,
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
        {movable
          ? form(
              'Save rating',
              (v) => edit(c, 'Rating updated', (x) => (x.rating = +v.rating)),
              field('Rating out of 5', 'rating', 'number', c.rating ?? '', { min: 0, max: 5 }),
            )
          : !member && (
              <p>
                {tr('Rating')} {c.rating == null ? tr('Unrated') : `${c.rating}/5`}
              </p>
            )}
        {allowed('interviews') && (
          <section>
            <Title>{tr('Interviews & feedback')}</Title>
            {!appointments.length && <p>{tr('No interviews scheduled.')}</p>}
            {appointments.map((i) => (
              <div key={i.id} className="appointmentRow">
                <button
                  className="link"
                  type="button"
                  onClick={() => d.go({ modal: 'interview', appointment: i.id, id: c.id })}
                >
                  {tr('View interview')}{' '}
                  {new Date(i.meeting).toLocaleString(locale, {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </button>
                <span>
                  {i.duration || 60} {tr('min')}
                </span>
                {(!i.status || i.status === 'scheduled') && <Tag>scheduled</Tag>}
                <Room roleId={route.role} detail m={i} />
                {(live ||
                  i.app ||
                  !(member || hm || manage) ||
                  (i.status && i.status !== 'scheduled')) && <Feedback meeting={i} />}
              </div>
            ))}
            {!live && (
              <>
                {movable &&
                  d.canBook &&
                  c.consent !== 'Pending' &&
                  ['New', 'Screening', 'Interview'].includes(c.stage) && (
                    <button type="button" onClick={() => open('schedule', c.id)}>
                      {tr('Schedule interview')}
                    </button>
                  )}
                {panelAccess &&
                  d.access.can('feedback') &&
                  allowed('interviews') &&
                  c.meeting &&
                  (!c.status || c.status === 'scheduled') &&
                  (member || hm || manage) &&
                  form(
                    'Save feedback',
                    (v) => edit(c, 'Feedback recorded', (x) => (x.feedback = v.feedback)),
                    <label>
                      {tr('Panel feedback')}
                      <textarea name="feedback" defaultValue={c.feedback} required />
                    </label>,
                  )}
              </>
            )}
          </section>
        )}
        {!member && (
          <>
            <Title>{tr('Team notes')}</Title>
            {[
              ...c.notes,
              ...(profile?.applications || [])
                .filter((a) => a.application_id === c.id && a.note)
                .map((a) => a.note),
            ].map((s, i, notes) => (
              <p key={occurrence(notes, i)}>
                {typeof s === 'string' ? (
                  legacyNote(s, tr)
                ) : (
                  <>
                    <strong>{tr(s.author)}</strong>
                    <br />
                    {s.text}
                  </>
                )}
              </p>
            ))}
            {(manage || hm) &&
              form(
                'Add note',
                (v) => edit(c, 'Note added', (x) => x.notes.push({ author: role, text: v.note })),
                <textarea name="note" aria-label={tr('Team note')} required />,
              )}
          </>
        )}
        <Title>{tr('Activity')}</Title>
        {profile?.error && <p>{tr('Profile unavailable.')}</p>}
        {[
          ...c.events,
          ...(profile?.timeline || []).map((e) =>
            e.summary.replace(/requisition [a-f0-9-]{36}/gi, tr('a position')),
          ),
        ].map((e, i, items) => (
          <p key={occurrence(items, i)}>{event(e)}</p>
        ))}
        {live && (
          <a href={`http://localhost:5175/candidates/${c.person}`}>{tr('Open full profile ↗')}</a>
        )}
      </>,
    );
  }
  return panel('Unavailable', <p>{tr('This item is outside the current view.')}</p>);
}

export { App };

if (document.getElementById('root')) createRoot(document.getElementById('root')).render(<App />);
