import React from 'react';
import { createRoot } from 'react-dom/client';
import { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Users,
  UserRoundSearch,
  CalendarDays,
  Inbox,
  FileCheck2,
  Settings2,
  BarChart3,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Plus,
  Search,
  X,
  Check,
  Clock3,
  CalendarRange,
  Layers,
  Menu,
  SlidersHorizontal,
  RotateCcw,
  Target,
  Bookmark,
  UsersRound,
  UserCheck,
} from 'lucide-react';
import {
  seed,
  roles,
  scoped,
  coverage,
  fit,
  eligible,
  available,
  gap,
  advance,
  allocate,
  date,
  fmt,
  stages,
  split,
} from './model.js';
import { liveData, readProfile } from './live.js';
import './style.css';
const pages = {
  overview: ['Overview', LayoutDashboard],
  demand: ['Business demand', Target],
  bench: ['Bench', UsersRound],
  allocation: ['Allocation', CalendarRange],
  skills: ['Skills matrix', Layers],
  positions: ['Positions', BriefcaseBusiness],
  candidates: ['Candidates', Users],
  interviews: ['Interviews', CalendarDays],
  offers: ['Offers', FileCheck2],
  talent: ['Talent pool', Bookmark],
  approvals: ['Approvals', Inbox],
  reports: ['Reports', BarChart3],
  settings: ['Settings', Settings2],
};
const groups = [
  ['Workspace', 'overview', 'approvals', 'reports'],
  ['Workforce', 'demand', 'bench', 'allocation', 'skills'],
  ['Recruitment', 'positions', 'candidates', 'interviews', 'offers', 'talent'],
  ['Administration', 'settings'],
];
const roleIds = [
  'ceo',
  'cpo',
  'ta_manager',
  'recruiter',
  'hiring_manager',
  'super_admin',
  'member',
];
const key = 'seta-workforce-previous';
const uid = () => crypto.randomUUID();
const sum = (a, k) => a.reduce((n, x) => n + x[k], 0);
const initial = () => {
  let url = new URL(location.href);
  return {
    page: url.pathname.split('/')[1] || 'overview',
    ...Object.fromEntries(url.searchParams),
  };
};
function avatar(name) {
  return (
    <span className={'avatar a' + (name.charCodeAt(0) % 5)}>
      {name
        .split(' ')
        .map((s) => s[0])
        .slice(0, 2)
        .join('')}
    </span>
  );
}
function Tag({ children }) {
  return (
    <span className={'tag ' + String(children).toLowerCase().replaceAll(' ', '-')}>{children}</span>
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
  const total = a + b + c;
  return (
    <span className="meter" title={a + ' staffed, ' + b + ' potential matches, ' + c + ' unfilled'}>
      {[a, b, c].map(
        (v, i) =>
          v > 0 && <i key={i} className={'tone' + i} style={{ width: (v / total) * 100 + '%' }} />,
      )}
    </span>
  );
}
function Modal({ children, close, title, wide }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current && e.clientX < ref.current.getBoundingClientRect().left)
          close();
      }}
    >
      <div className="modalhead">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <div className="inside">{children}</div>
    </dialog>
  );
}
function Table({ head, rows, open, empty = 'No results for these filters.' }) {
  return rows.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
            {open && <th aria-label="Open" />}
          </tr>
        </thead>
        <tbody>
          {rows.map(([id, ...cells]) => (
            <tr key={id} className={open ? 'interactive' : ''} onClick={() => open?.(id)}>
              {cells.map((c, i) => (
                <td key={head[i]}>{!i && open ? <button className="rowbutton">{c}</button> : c}</td>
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
    <div className="empty">{empty}</div>
  );
}
function App() {
  const [route, R] = useState(initial),
    [db, D] = useState(() => JSON.parse(localStorage.getItem(key) || 'null') || seed()),
    [server, S] = useState(null),
    [err, E] = useState(''),
    [message, M] = useState(''),
    [menu, N] = useState(false),
    [rev, refresh] = useState(0);
  const live = route.mode === 'live',
    role = live ? server?.role : roles[roleIds.indexOf(route.role)] || 'TA Manager';
  const go = (change, replace = false) => {
    const data = { ...route, ...change },
      p = data.page;
    delete data.page;
    const q = new URLSearchParams(Object.entries(data).filter(([, v]) => v != null && v !== ''));
    history[replace ? 'replaceState' : 'pushState'](
      {},
      '',
      '/' + (p === 'overview' ? '' : p) + (q.size ? '?' + q : ''),
    );
    R(initial());
    N(false);
  };
  const nav = (page, opts = {}) => {
    go({
      page,
      sort: null,
      stage: null,
      q: null,
      source: null,
      skill: null,
      job: null,
      modal: null,
      id: null,
      filter: null,
      ...opts,
    });
    window.scrollTo(0, 0);
  };
  const open = (modal, id) => go({ modal, id }),
    close = () => go({ modal: null, id: null }, true);
  useEffect(() => {
    const pop = () => R(initial()),
      sync = (e) => {
        if (e.key === key && e.newValue) D(JSON.parse(e.newValue));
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
      liveData()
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
      <div className="loading">
        {err || 'Loading your workspace…'}
        {err && (
          <>
            <a href="http://localhost:5175/login">Sign in</a>
            <button onClick={() => refresh(rev + 1)}>Retry</button>
            <a href="/">Open sample workspace</a>
          </>
        )}
      </div>
    );
  const member = role === 'Member',
    hm = role === 'Hiring Manager',
    rec = role === 'Recruiter',
    admin = role === 'Super Admin',
    manage = !live && ['TA Manager', 'Recruiter', 'Super Admin'].includes(role),
    plan = !live && ['TA Manager', 'CPO', 'Super Admin', 'Hiring Manager'].includes(role);
  const visible = live ? server : scoped(db, role);
  const { people, candidates, jobs } = visible;
  const allowed = (k) =>
    live
      ? k === 'overview' ||
        k === 'reports' ||
        (k === 'settings'
          ? server.admin
          : k === 'approvals'
            ? server.approval
            : ['bench', 'allocation', 'skills'].includes(k)
              ? server.staff
              : ['positions', 'demand'].includes(k)
                ? server.req
                : server.hire)
      : member
        ? ['overview', 'candidates', 'interviews', 'skills', 'allocation'].includes(k)
        : k === 'settings'
          ? admin
          : k === 'approvals'
            ? ['CEO', 'CPO', 'TA Manager', 'Super Admin'].includes(role)
            : hm
              ? !['offers', 'talent'].includes(k)
              : true;
  const page = Object.hasOwn(pages, route.page) && allowed(route.page) ? route.page : 'overview';
  const active = coverage(
    jobs.filter((j) => j.gate === 'Approved' || (!live && ['CEO', 'CPO'].includes(j.gate))),
    people,
  );
  const pending = jobs.filter(
    (j) => ['CEO', 'CPO'].includes(j.gate) && (!['CEO', 'CPO'].includes(role) || j.gate === role),
  );
  const meetings = live
    ? server.meetings.map((m) => ({
        ...candidates.find((c) => c.id === m.application_id),
        id: m.id,
        app: m.application_id,
        name: m.candidate_name,
        title: m.requisition_title,
        meeting: m.scheduled_at,
        status: m.status,
        feedback: m.feedback_note,
      }))
    : candidates.filter((c) => c.meeting);
  const position = (c) =>
    jobs.find((j) => j.id === c.job) || { title: c.title || 'Unassigned', client: '', skills: [] };
  const jobBy = (id) => active.find((j) => j.id === id) || jobs.find((j) => j.id === id);
  const candidate = candidates.find((c) => c.id === route.id),
    job = jobBy(route.id),
    worker = people.find((p) => p.id === route.id);
  const write = (msg, fn, after = close) => {
    if (live) return;
    try {
      const next = structuredClone(db);
      fn(next);
      next.log.unshift({ id: uid(), role, msg, time: new Date().toLocaleString() });
      localStorage.setItem(key, JSON.stringify(next));
      D(next);
      after();
      M(msg);
    } catch (e) {
      window.alert(e.message);
    }
  };
  const edit = (c, msg, fn) =>
    write(msg, (n) => {
      const x = n.candidates.find((v) => v.id === c.id);
      fn(x);
      x.events.unshift(msg);
    });
  const search = (...fields) =>
    fields
      .flat()
      .join(' ')
      .toLowerCase()
      .includes(route.q?.trim().toLowerCase() || '');
  const filt = (k, v) => go({ [k]: v }, true);
  const query = (placeholder) => (
    <label className="search">
      <Search />
      <input
        aria-label={placeholder}
        value={route.q || ''}
        onChange={(e) => filt('q', e.target.value)}
        placeholder={placeholder}
      />
      {route.q && (
        <button className="icon" onClick={() => filt('q', '')} aria-label="Clear search">
          <X />
        </button>
      )}
    </label>
  );
  const select = (k, label, options) => (
    <select aria-label={label} value={route[k] || ''} onChange={(e) => filt(k, e.target.value)}>
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o.id || o} value={o.id || o}>
          {o.title || o}
        </option>
      ))}
    </select>
  );
  const reset = (
    <button className="link" onClick={() => nav(page)}>
      Reset
    </button>
  );
  const data = {
    route,
    role,
    db,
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
  const changeRole = (v) => {
    go({
      page: 'overview',
      role: v,
      mode: null,
      modal: null,
      id: null,
      q: null,
      job: null,
      stage: null,
      source: null,
      skill: null,
      filter: null,
    });
    M('');
  };
  const action =
    page === 'settings'
      ? null
      : page === 'candidates' && manage
        ? ['Add candidate', 'add']
        : ['overview', 'demand', 'positions'].includes(page) && plan
          ? ['New demand', 'create']
          : null;
  return (
    <div className={'app ' + (menu ? 'expanded' : '')}>
      {menu && (
        <button aria-label="Dismiss navigation" className="shade" onClick={() => N(false)} />
      )}
      <aside>
        <div className="brand">
          <svg viewBox="0 0 36 36" width="32" height="32" aria-hidden>
            <path fill="#8ba9ff" d="M1 11 19 1l16 8-18 10z" />
            <path fill="#fff" d="M1 19l7-4 9 5 11-6 7 4-18 10z" />
            <path fill="#50d9bc" d="m1 27 7-4 9 5 11-6 7 4-18 10z" />
          </svg>
          SETA <span>Workforce</span>
        </div>
        <nav>
          {groups.map(
            ([name, ...items]) =>
              items.some(allowed) && (
                <section key={name}>
                  <h4>{name}</h4>
                  {items.filter(allowed).map((k) => {
                    const [label, Icon] = pages[k];
                    return (
                      <button
                        key={k}
                        aria-current={page === k ? 'page' : undefined}
                        onClick={() => nav(k)}
                      >
                        <Icon />
                        {label}
                        {k === 'approvals' && !!pending.length && <b>{pending.length}</b>}
                      </button>
                    );
                  })}
                </section>
              ),
          )}
        </nav>
        <div className="profile">
          {avatar(live ? server.name : role)}
          <div>
            <strong>{live ? server.name : role}</strong>
            <small>{live ? role : 'Sample workspace'}</small>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <button className="icon mobile" onClick={() => N(true)} aria-label="Menu">
            <Menu />
          </button>
          <span className="crumb">
            SETA International <ChevronRight />
            {pages[page][0]}
          </span>
          <button className="cmd" onClick={() => open('search')}>
            <Search />
            Search <kbd>⌘ K</kbd>
          </button>
          <select
            className="mode"
            aria-label="Workspace"
            value={live ? 'live' : 'sample'}
            onChange={(e) => {
              location.href =
                '/' +
                (page === 'overview' ? '' : page) +
                (e.target.value === 'live' ? '?mode=live&design=previous' : '?design=previous');
            }}
          >
            <option value="sample">Sample data</option>
            <option value="live">Live · Read only</option>
          </select>
          {live ? (
            <button onClick={() => refresh(rev + 1)}>
              <RotateCcw />
              Refresh
            </button>
          ) : (
            <>
              <select
                className="roles"
                aria-label="Test role"
                value={roleIds[roles.indexOf(role)]}
                onChange={(e) => changeRole(e.target.value)}
              >
                {roles.map((r, i) => (
                  <option key={r} value={roleIds[i]}>
                    {r}
                  </option>
                ))}
              </select>
              <button
                className="icon"
                title="Reset sample data"
                aria-label="Reset sample data"
                onClick={() => open('reset')}
              >
                <RotateCcw />
              </button>
            </>
          )}
        </header>
        <main>
          <div className="pagehead">
            <div>
              <h1>
                {page === 'overview'
                  ? member
                    ? 'My interviews'
                    : rec
                      ? 'Recruitment desk'
                      : hm
                        ? 'Team staffing'
                        : admin
                          ? 'Workspace activity'
                          : 'Workforce overview'
                  : pages[page][0]}
              </h1>
              <p>
                {page === 'overview'
                  ? new Date().toLocaleDateString('en-GB', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    }) +
                    ' · ' +
                    role
                  : descriptions[page]}
              </p>
            </div>
            {action && (
              <button className="primary" onClick={() => open(action[1])}>
                <Plus />
                {action[0]}
              </button>
            )}
          </div>
          {live && server.errors.length > 0 && (
            <p className="notice">{server.errors.join(' / ')}</p>
          )}
          {live && (
            <p className="live">
              Live data · Read only.{' '}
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
                    'reports',
                  ].includes(page)
                    ? page
                    : '')
                }
                target="_blank"
                rel="noreferrer"
              >
                Open Hiring to make changes ↗
              </a>
            </p>
          )}
          <Content {...data} />
        </main>
      </div>
      {route.modal && <Panel key={route.modal + route.id} {...data} />}
      {message && (
        <div className="toast" role="status">
          <Check />
          {message}
        </div>
      )}
    </div>
  );
}
const descriptions = {
  demand: 'Staff each request from available capacity or open a recruiting search.',
  positions: 'Approved roles, open seats and recruiting progress.',
  bench: 'Available employees and upcoming availability.',
  skills: 'Recorded capabilities across the workforce.',
  allocation: 'Current assignments and planned start dates.',
  candidates: 'Review applications and follow each hiring stage.',
  talent: 'Past applicants available for another conversation.',
  interviews: 'Interview schedule and panel feedback.',
  offers: 'Applications at offer and accepted hires.',
  reports: 'Staffing coverage and recruitment outcomes.',
  approvals: 'Requests awaiting a decision.',
  settings: 'Workspace permissions and recent activity.',
};

function Outlook({
  active,
  open,
  nav,
  people,
  pending,
  allowed,
  candidates,
  meetings,
  role,
  live,
}) {
  const [weeks, W] = useState(6);
  const [includeBench, setIncludeBench] = useState(true);
  const horizon = active.filter((j) => j.due && j.due <= date(weeks * 7));
  const jobs = includeBench ? horizon : horizon.map((j) => ({ ...j, missing: gap(j) }));
  const potential = sum(horizon, 'qty') - sum(horizon, 'filled') - sum(horizon, 'missing');
  const total = sum(jobs, 'qty'),
    filled = sum(jobs, 'filled'),
    missing = sum(jobs, 'missing'),
    matches = total - filled - missing;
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
      meetings.filter(
        (m) => m.meeting < date() && !m.feedback && (!m.status || m.status === 'scheduled'),
      ).length,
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
                Include bench
              </label>
              <select
                aria-label="Forecast window"
                value={weeks}
                onChange={(e) => W(+e.target.value)}
              >
                {[4, 6, 8].map((w) => (
                  <option key={w} value={w}>
                    Next {w} weeks
                  </option>
                ))}
              </select>
            </div>
          }
        >
          Staffing outlook
        </Title>
        <div className="numbers">
          {[
            [total, 'Seats requested'],
            [filled, 'Staffed'],
            [matches, 'Internal matches'],
            [missing, 'Still needed'],
          ].map(([v, k], i) => (
            <div key={k}>
              <strong>{v}</strong>
              <small>
                {i > 0 && <i className={'dot tone' + (i - 1)} />}
                {k}
              </small>
            </div>
          ))}
        </div>
        {total ? (
          <div className="chart" aria-label="Cumulative staffing by week">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="gridline" style={{ bottom: i * 25 + '%' }}>
                <span>{step * i}</span>
              </div>
            ))}
            {timeline.map(({ dt, qty, a, c }) => (
              <div
                className="barcol"
                key={dt}
                title={
                  fmt(dt) +
                  ' · ' +
                  a +
                  ' staffed, ' +
                  (qty - a - c) +
                  ' internal matches, ' +
                  c +
                  ' still needed'
                }
              >
                <div className="stack" style={{ height: (qty / (step * 4)) * 100 + '%' }}>
                  {[a, qty - a - c, c].map(
                    (v, i) =>
                      v > 0 && (
                        <i className={'tone' + i} key={i} style={{ flex: v }}>
                          {v / (step * 4) > 0.118 ? v : ''}
                        </i>
                      ),
                  )}
                </div>
                <small>{fmt(dt)}</small>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">No demand in this period.</div>
        )}
        <small className="caption" aria-live="polite">
          {potential > 0
            ? 'Internal matches could cover ' +
              potential +
              ' of ' +
              (total - filled) +
              ' open seats.'
            : 'No confirmed internal matches for the open seats.'}{' '}
          {active.some((j) => !j.due) ? 'Undated requests excluded.' : ''}
          {jobs.some((j) => j.gate !== 'Approved') ? ' Includes pending requests.' : ''}
        </small>
      </section>
      <section className="panel queue">
        <Title>Needs attention</Title>
        {actions
          .filter(([n, , , k]) => n && allowed(k))
          .slice(0, 4)
          .map(([n, t, desc, k, I, opts]) => (
            <button className="task" key={k} onClick={() => nav(k, opts)}>
              <span className={'taskicon ' + k}>
                <I />
              </span>
              <span>
                <strong>{t}</strong>
                <small>{desc}</small>
              </span>
              <b>{n}</b>
              <ChevronRight />
            </button>
          ))}
        {!actions.some(([n, , , k]) => n && allowed(k)) && <p>No outstanding items.</p>}
      </section>
    </div>
  );
}

function JobTable({ rows, open, candidates }) {
  return (
    <Table
      head={['Position / Account', 'Due date', 'Coverage', 'Unfilled', 'Applicants', 'Status']}
      rows={rows.map((j) => [
        j.id,
        <>
          <strong>{j.title}</strong>
          <small>{j.client}</small>
        </>,
        fmt(j.due),
        <div className="line">
          <Meter a={j.filled} b={j.options?.length || 0} c={j.missing ?? gap(j)} />
          <span>
            {j.filled}/{j.qty}
          </span>
        </div>,
        gap(j),
        candidates.filter((c) => c.job === j.id && !['Hired', 'Pool', 'Rejected'].includes(c.stage))
          .length,
        <Tag>
          {j.gate !== 'Approved'
            ? j.gate
            : !gap(j)
              ? 'Filled'
              : j.missing === 0
                ? 'Matched'
                : j.due && j.due <= date(14)
                  ? 'At risk'
                  : 'Open'}
        </Tag>,
      ])}
      open={(id) => open('job', id)}
      empty="No positions in this view."
    />
  );
}
function CandidateRows(d) {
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
    search,
    live,
  } = d;
  const list =
    page === 'talent' ? ['Pool'] : page === 'offers' ? ['Offer', 'Hired'] : stages.slice(0, 6);
  const pool = candidates.filter((c) => list.includes(c.stage));
  const mainPool = pool.filter((c) => c.stage !== 'Rejected');
  const consent = mainPool.filter((c) => c.consent === 'Pending' && c.applied <= date(-7));
  const [compact, C] = useState(() => localStorage.getItem('seta-compact-' + d.role) === 'true');
  useEffect(() => {
    localStorage.setItem('seta-compact-' + d.role, String(compact));
  }, [compact, d.role]);
  const [columns, B] = useState(false);
  const [hidden, H] = useState(() =>
    JSON.parse(
      localStorage.getItem('seta-columns-' + d.role) || '["Source","Skills","Since","Consent"]',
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
    localStorage.setItem('seta-columns-' + d.role, JSON.stringify(items));
    H(items);
  };
  const filtered = filterCandidates(d);

  const sort = route.sort === 'name',
    U = (v) => filt('sort', v ? 'name' : null);
  const rows = sort ? [...filtered].sort((a, b) => a.name.localeCompare(b.name)) : filtered;
  return (
    <section className={'panel tablepanel ' + (compact ? 'compact' : '')}>
      {!live && d.manage && page === 'candidates' && consent.length > 0 && (
        <div className="consent">
          <Clock3 size={16} /> {consent.length} awaiting consent for 7+ days{' '}
          <button
            className="link"
            onClick={() =>
              d.nav('candidates', route.filter === 'consent' ? {} : { filter: 'consent' })
            }
          >
            {route.filter === 'consent' ? 'Show all' : 'Review list'} <ArrowRight />
          </button>
        </div>
      )}
      {list.length > 1 && (
        <div className="tabs">
          {['All', ...list].map((t) => (
            <button
              key={t}
              aria-pressed={(route.stage || 'All') === t}
              onClick={() => d.go({ stage: t === 'All' ? null : t, filter: null }, true)}
            >
              {t}
              <b>{t === 'All' ? mainPool.length : pool.filter((c) => c.stage === t).length}</b>
            </button>
          ))}
        </div>
      )}
      <div className="tools">
        {query('Name, position or skill')}
        {select('job', 'All positions', jobs)}
        {select('source', 'All sources', [...new Set(pool.map((c) => c.source))])}
        {select('skill', 'All skills', [...new Set(pool.flatMap((c) => c.skills))].sort())}
        {reset}
        <button onClick={() => B(true)}>
          <SlidersHorizontal />
          Columns
        </button>
        {columns && (
          <Modal title="Table columns" close={() => B(false)}>
            <p>Candidate, position and stage stay visible. Choices are saved for {d.role}.</p>
            <label className="row">
              <input type="checkbox" checked={compact} onChange={(e) => C(e.target.checked)} />
              Compact view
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
                {h}
              </label>
            ))}
            <button className="primary" onClick={() => B(false)}>
              Done
            </button>
          </Modal>
        )}
      </div>
      <div className="result">
        <small>
          {rows.length} of{' '}
          {route.stage === 'Rejected' ? pool.length - mainPool.length : mainPool.length}{' '}
          applications{route.filter === 'consent' ? ' · Consent overdue' : ''}
        </small>
        <button className="link" onClick={() => U(!sort)}>
          {sort ? 'Default order' : 'Sort by name'}
        </button>
      </div>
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
            'Skill fit': j.skills.length ? fit(c, j).length + ' / ' + j.skills.length : '—',
            Rating: c.rating != null ? c.rating + '/5' : 'Unrated',
            'Next action': next(c, d),
            Applied: c.applied?.startsWith(date()) ? 'Today' : fmt(c.applied),
            Source: c.source,
            Skills: c.skills.join(', ') || '—',
            Since: c.since ? fmt(c.since) : '—',
            Consent: c.consent,
          };
          return [c.id, <Person p={c} sub={c.source} />, ...shown.map((h) => cells[h])];
        })}
        open={(id) => open('candidate', id)}
      />
    </section>
  );
}
function filterCandidates(d) {
  const { route: r, page, candidates, search, position } = d;
  return candidates.filter(
    (c) =>
      (page === 'talent'
        ? c.stage === 'Pool'
        : page === 'offers'
          ? ['Offer', 'Hired'].includes(c.stage)
          : c.stage !== 'Pool') &&
      (r.stage ? r.stage === c.stage : c.stage !== 'Rejected') &&
      (r.filter !== 'consent' || (c.consent === 'Pending' && c.applied <= date(-7))) &&
      (!r.job || r.job === c.job) &&
      (!r.skill || c.skills.includes(r.skill)) &&
      (!r.source || r.source === c.source) &&
      search(c.name, c.skills, position(c).title, position(c).client),
  );
}
function next(c, d) {
  if (c.stage === 'Interview')
    return c.feedback
      ? 'Review feedback'
      : c.meeting
        ? c.meeting < date()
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
  const {
    role,
    live,
    admin,
    hm,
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
  if (page === 'overview') {
    if (live && !server.req && !server.hire && !server.staff)
      return <section className="panel">No workforce access for this account.</section>;
    if (live && !server.req)
      return <Content {...d} page={server.hire ? 'candidates' : 'allocation'} />;
    if (member && !live)
      return (
        <>
          <Content {...d} page="interviews" />
          <section className="panel">
            <Title
              action={
                <button className="link" onClick={() => nav('skills')}>
                  View skills <ArrowRight />
                </button>
              }
            >
              My skills
            </Title>
            <div className="chips">
              {people.slice(0, 1).flatMap((p) => p.skills.map((s) => <span key={s}>{s}</span>))}
            </div>
          </section>
        </>
      );
    if (rec && allowed('candidates'))
      return (
        <>
          <div className="stages">
            {['New', 'Screening', 'Interview', 'Offer'].map((s) => (
              <button key={s} onClick={() => nav('candidates', { stage: s })}>
                <Tag>{s}</Tag>
                <strong>{candidates.filter((c) => c.stage === s).length}</strong>
                <ArrowRight />
              </button>
            ))}
          </div>
          <Content {...d} page="interviews" />
        </>
      );
    return (
      <>
        <Outlook {...d} />
        {['CEO', 'CPO'].includes(role) && pending.length > 0 && allowed('approvals') && (
          <section className="panel tablepanel">
            <Title
              action={
                <button className="link" onClick={() => nav('approvals')}>
                  All approvals <ArrowRight />
                </button>
              }
            >
              {role === 'CEO' ? 'Final sign-off' : 'Workforce review'}
            </Title>
            <JobTable {...d} rows={pending.slice(0, 3)} />
          </section>
        )}
        <section className="panel tablepanel">
          <Title
            action={
              <button className="link" onClick={() => nav('demand')}>
                All demand <ArrowRight />
              </button>
            }
          >
            Upcoming demand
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
          ? jobs.filter((j) => j.gate === 'Approved')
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
        <div className="tools">
          {query('Find a position or account')}
          {select('skill', 'All skills', [...new Set(jobs.flatMap((j) => j.skills))])}
          <select
            aria-label="Staffing status"
            value={f || ''}
            onChange={(e) => filt('filter', e.target.value)}
          >
            <option value="">All requests</option>
            <option value="gap">Unfilled seats</option>
            <option value="urgent">Gaps due within 14 days</option>
          </select>
          {reset}
        </div>
        <JobTable {...d} rows={list} />
      </section>
    );
  }
  if (['candidates', 'talent', 'offers'].includes(page)) return <CandidateRows {...d} />;
  if (page === 'interviews') {
    const list = meetings
      .filter(
        (m) =>
          search(m.name, m.title, position(m).title) &&
          (f === 'due'
            ? m.meeting < date() && !m.feedback && (!m.status || m.status === 'scheduled')
            : f === 'future'
              ? m.meeting >= date()
              : true),
      )
      .sort((a, b) => a.meeting.localeCompare(b.meeting));
    return (
      <section className="panel tablepanel">
        <Title
          action={
            <select
              aria-label="Interview status"
              value={f || ''}
              onChange={(e) => filt('filter', e.target.value)}
            >
              <option value="">All interviews</option>
              <option value="future">Upcoming</option>
              <option value="due">Feedback due</option>
            </select>
          }
        >
          Interview schedule
        </Title>
        <div className="tools">
          {query('Search interviews')}
          {reset}
        </div>
        <Table
          head={['Candidate', 'Position', 'Date', 'Time', 'Status']}
          rows={list.map((m) => [
            m.id,
            <Person p={m} sub={m.source} />,
            m.title || position(m).title,
            fmt(m.meeting),
            new Date(m.meeting).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
            <Tag>
              {m.feedback
                ? 'Reviewed'
                : m.status && m.status !== 'scheduled'
                  ? m.status
                  : m.meeting < date()
                    ? 'Feedback due'
                    : 'Scheduled'}
            </Tag>,
          ])}
          open={(id) => {
            const m = list.find((x) => x.id === id);
            open('interview', m.app || id);
          }}
          empty="No interviews in this view."
        />
      </section>
    );
  }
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
          <small>{list.length} people</small>
        </div>
        {page === 'skills' ? (
          <Table
            head={['Employee', ...skills]}
            rows={list.map((p) => [
              p.id,
              <Person p={p} />,
              ...skills.map((s) =>
                p.skills.includes(s) ? (
                  <span className="tick" title={s}>
                    <Check size={16} />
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
              <Person p={p} />,
              p.skills.join(', '),
              p.free <= date() ? 'Now' : fmt(p.free),
              active.filter((j) => gap(j) && eligible(p, j)).length,
            ])}
            open={(id) => open('worker', id)}
            empty="No confirmed availability in this view."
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
              <Person p={p} />,
              p.project || '—',
              p.load === null ? 'Unknown' : p.load + '%',
              ...(live
                ? [
                    p.over
                      ? 'Overallocated'
                      : available(p)
                        ? 'Bench'
                        : p.load
                          ? 'Assigned'
                          : 'Unconfirmed',
                  ]
                : Array.from({ length: 6 }, (_, i) => (
                    <span
                      className={
                        'week ' +
                        (p.load && (!p.start || p.start <= date(i * 7))
                          ? 'busy'
                          : p.free > date(i * 7)
                            ? 'later'
                            : '')
                      }
                    >
                      {p.load && (!p.start || p.start <= date(i * 7))
                        ? p.load + '%'
                        : p.free > date(i * 7)
                          ? 'Busy'
                          : 'Free'}
                    </span>
                  ))),
            ])}
            open={(id) => open('worker', id)}
          />
        )}
      </section>
    );
  }
  if (page === 'reports')
    return (
      <>
        <Outlook {...d} />
        <section className="panel tablepanel">
          <Title>Recruitment by source</Title>
          <Table
            head={['Source', 'Applications', 'Interview', 'Offer', 'Hired', 'Rejected']}
            rows={[
              ...new Set(candidates.filter((c) => c.stage !== 'Pool').map((c) => c.source)),
            ].map((s) => [
              s,
              s,
              ...['All', 'Interview', 'Offer', 'Hired', 'Rejected'].map(
                (t) =>
                  candidates.filter(
                    (c) => c.source === s && c.stage !== 'Pool' && (t === 'All' || t === c.stage),
                  ).length,
              ),
            ])}
            open={(s) => nav('candidates', { source: s })}
          />
        </section>
      </>
    );
  return (
    <section className="panel">
      <Title>Workspace access</Title>
      <p>
        {live
          ? 'Access follows your signed-in account.'
          : 'Changes are shared across the seven sample roles in this browser.'}
      </p>
      {!live && (
        <>
          <button onClick={() => open('reset')}>
            <RotateCcw /> Reset sample data
          </button>
          <Title>Activity log</Title>
          <Table
            head={['When', 'Role', 'Action']}
            rows={db.log.map((l) => [l.id, l.time, l.role, l.msg])}
            empty="No changes yet."
          />
        </>
      )}
      {live && <a href="http://localhost:5175/settings">Open hiring settings</a>}
    </section>
  );
}

function Panel(d) {
  const {
    role,
    live,
    rec,
    hm,
    member,
    plan,
    manage,
    admin,
    db,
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
    page,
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
    <Modal close={close} title={title}>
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
      <button className="primary">
        {label}
        <ArrowRight />
      </button>
    </form>
  );
  const field = (label, name, type = 'text', value = '', extra = {}) => (
    <label>
      {label}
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
  if (m === 'search') {
    const ok = (...x) => x.flat().join(' ').toLowerCase().includes(q.trim().toLowerCase());
    return panel(
      'Search workspace',
      <>
        <input
          aria-label="Search workspace"
          placeholder="Find a page, person or position"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        {Object.entries(pages)
          .filter(([k, [title]]) => allowed(k) && ok(title))
          .map(([k, [title, I]]) => (
            <button className="pick" key={k} onClick={() => nav(k)}>
              <I />
              {title}
              <ChevronRight />
            </button>
          ))}
        {q && (
          <>
            {jobs
              .filter((j) => !member && ok(j.client, j.title))
              .slice(0, 6)
              .map((j) => (
                <button className="pick" key={j.id} onClick={() => open('job', j.id)}>
                  {j.title} · {j.client}
                  <ChevronRight />
                </button>
              ))}
            {people
              .filter((p) => ok(p.name, p.skills))
              .slice(0, 6)
              .map((p) => (
                <button className="pick" key={p.id} onClick={() => open('worker', p.id)}>
                  <Person p={p} />
                  <ChevronRight />
                </button>
              ))}
            {candidates
              .filter((c) => ok(c.name, position(c).title))
              .slice(0, 6)
              .map((c) => (
                <button className="pick" key={c.id} onClick={() => open('candidate', c.id)}>
                  <Person p={c} sub={position(c).title} />
                  <ChevronRight />
                </button>
              ))}
          </>
        )}
      </>,
    );
  }
  if (m === 'reset' && !live)
    return panel(
      'Reset sample data?',
      <>
        <p>
          This resets all seven sample roles in this browser, including their applications,
          placements and feedback.
        </p>
        <button
          className="primary"
          onClick={() =>
            write(
              'Sample restored',
              (n) => Object.assign(n, seed()),
              () => nav('overview'),
            )
          }
        >
          Reset sample data
        </button>
        <button onClick={close}>Cancel</button>
      </>,
    );
  if (m === 'create' && plan)
    return panel(
      'New business demand',
      form(
        'Submit for CPO review',
        (v) => {
          if (!split(v.skills).length) return window.alert('Enter at least one skill.');
          const id = uid();
          write(
            'Submitted ' + v.title + ' for review',
            (n) =>
              n.jobs.push({
                ...v,
                id,
                client: hm ? 'Aeris' : v.client,
                qty: +v.qty,
                skills: split(v.skills),
                filled: 0,
                gate: 'CPO',
                owner: 'Linh Pham',
              }),
            () => nav('demand', { modal: 'job', id }),
          );
        },
        <>
          {hm ? <p>Account · Aeris</p> : field('Client or project', 'client')}
          {field('Position title', 'title')}
          {field('Seats needed', 'qty', 'number', 1, { min: 1, max: 100 })}
          {field('Required by', 'due', 'date', date(14), { min: date() })}
          {field('Required skills, separated by commas', 'skills', 'text', '', {
            placeholder: 'React, TypeScript',
          })}
          <small>Approval order: CPO → CEO. Approved requests appear in Positions.</small>
        </>,
      ),
    );
  if (m === 'add' && manage) {
    const targets = active.filter((j) => j.gate === 'Approved' && gap(j));
    return panel(
      'Add candidate',
      targets.length ? (
        form(
          'Add to pipeline',
          (v) => {
            const id = uid();
            write(
              'Added ' + v.name,
              (n) =>
                n.candidates.push({
                  ...v,
                  id,
                  skills: split(v.skills),
                  rating: null,
                  stage: 'New',
                  applied: date(),
                  since: date(),
                  events: ['Application received'],
                  consent: 'Pending',
                  notes: [],
                }),
              () => nav('candidates', { modal: 'candidate', id }),
            );
          },
          <>
            {field('Candidate name', 'name')}
            <label>
              Position
              <select name="job" defaultValue={route.id}>
                {targets.map((j) => (
                  <option value={j.id} key={j.id}>
                    {j.title} · {j.client}
                  </option>
                ))}
              </select>
            </label>
            {field('Skills, separated by commas', 'skills')}
            <label>
              Source
              <select name="source">
                {['LinkedIn', 'Referral', 'Inbound', 'Agency'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </>,
        )
      ) : (
        <p>No open positions.</p>
      ),
    );
  }
  if (m === 'job' && job && (!member || (live && d.server.req))) {
    const j = job,
      canApprove = !live && j.gate === role,
      found = people
        .filter((p) => available(p) && fit(p, j).length)
        .sort((a, b) => fit(b, j).length - fit(a, j).length);
    const decide = (gate) =>
      write(j.title + ' · ' + gate, (n) => {
        n.jobs.find((v) => v.id === j.id).gate = gate;
      });
    return panel(
      'Staffing request',
      <>
        <div>
          <Tag>{j.gate}</Tag>
          <h2>{j.title}</h2>
          <p>
            {j.client} · Due {fmt(j.due)} · {gap(j)} of {j.qty} seats open
          </p>
        </div>
        <div className="chips">
          {j.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        {canApprove && (
          <div className="row">
            <button className="primary" onClick={() => decide(role === 'CPO' ? 'CEO' : 'Approved')}>
              <Check />
              {role === 'CPO' ? 'Send to CEO' : 'Approve position'}
            </button>
            <button onClick={() => decide('Declined')}>Decline</button>
          </div>
        )}
        <section>
          <Title>Internal options</Title>
          <p>
            Matches use recorded skills and availability by the requested date. Each placement uses
            one full seat.
          </p>
          {found.map((p) => (
            <div className="option" key={p.id}>
              <button className="link" onClick={() => open('worker', p.id)}>
                <Person
                  p={p}
                  sub={
                    fit(p, j).length +
                    '/' +
                    j.skills.length +
                    ' skills · ' +
                    (p.free <= date() ? 'Available now' : fmt(p.free))
                  }
                />
              </button>
              {eligible(p, j) && j.gate === 'Approved' && gap(j) > 0 && (plan || admin) && !hm ? (
                <button
                  onClick={() =>
                    write(
                      p.name + ' assigned to ' + j.client,
                      (n) => allocate(n, j.id, p.id),
                      () => {},
                    )
                  }
                >
                  Allocate
                </button>
              ) : (
                <Tag>{eligible(p, j) ? 'Matched' : p.free > j.due ? 'Later' : 'Partial'}</Tag>
              )}
            </div>
          ))}
          {!found.length && <p>No available employees with overlapping skills.</p>}
        </section>
        {allowed('candidates') && (
          <section>
            <Title
              action={
                manage &&
                gap(j) > 0 &&
                j.gate === 'Approved' && (
                  <button onClick={() => open('add', j.id)}>
                    <Plus />
                    Add
                  </button>
                )
              }
            >
              External candidates
            </Title>
            {candidates
              .filter((c) => c.job === j.id && c.stage !== 'Pool')
              .map((c) => (
                <button className="pick" key={c.id} onClick={() => open('candidate', c.id)}>
                  <Person p={c} sub={c.stage} />
                  <ChevronRight />
                </button>
              ))}
            <button className="link" onClick={() => nav('candidates', { job: j.id })}>
              Open filtered pipeline <ArrowRight />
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
        <p>
          {p.project || 'No active assignment'} · {p.load ?? 'Unknown'}
          {p.load != null ? '% assigned' : ''}
          {p.start ? ' · Starts ' + fmt(p.start) : ''}
        </p>
        <div className="chips">
          {p.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        {!live &&
          (member || admin || role === 'CPO') &&
          form(
            'Update skills',
            (v) =>
              write('Skills updated for ' + p.name, (n) => {
                n.people.find((x) => x.id === p.id).skills = split(v.skills);
              }),
            field('Recorded skills', 'skills', 'text', p.skills.join(', ')),
          )}
        {available(p) && !member && (
          <>
            <Title>Eligible openings</Title>
            {active
              .filter((j) => gap(j) && eligible(p, j))
              .map((j) => (
                <button className="pick" key={j.id} onClick={() => open('job', j.id)}>
                  {j.title} · {j.client}
                  <ChevronRight />
                </button>
              ))}
            {!active.some((j) => gap(j) && eligible(p, j)) && <p>No exact matches yet.</p>}
          </>
        )}
        {p.job && !live && !p.id.startsWith('hire-') && (admin || role === 'TA Manager') && (
          <button
            onClick={() =>
              write(p.name + ' returned to bench', (n) => {
                const x = n.people.find((w) => w.id === p.id);
                n.jobs.find((j) => j.id === x.job).filled--;
                Object.assign(x, { job: null, project: '', load: 0, free: date(), start: null });
              })
            }
          >
            Return to bench
          </button>
        )}
      </>,
    );
  }
  if ((m === 'candidate' || m === 'interview') && candidate) {
    const c = candidate,
      j = position(c),
      list = filterCandidates(d).sort((a, b) =>
        route.sort === 'name' ? a.name.localeCompare(b.name) : 0,
      ),
      idx = list.findIndex((x) => x.id === c.id),
      movable =
        manage &&
        j.gate === 'Approved' &&
        gap(j) > 0 &&
        !['Rejected', 'Hired', 'Pool'].includes(c.stage);
    const move = (s) => write(c.name + ' moved to ' + s, (n) => advance(n, c.id, s));
    return panel(
      'Application details',
      <>
        {idx >= 0 && list.length > 1 && (
          <div className="row">
            <button
              aria-label="Previous"
              disabled={!idx}
              onClick={() => go({ id: list[idx - 1].id }, true)}
            >
              <ChevronLeft />
            </button>
            {idx + 1} of {list.length}
            <button
              aria-label="Next"
              disabled={idx === list.length - 1}
              onClick={() => go({ id: list[idx + 1].id }, true)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
        <div className="option">
          <Person p={c} sub={j.title + ' · ' + j.client} />
          <Tag>{c.stage}</Tag>
        </div>
        <p>
          {c.source} · Applied {fmt(c.applied)}
          {c.since ? ' · In stage since ' + fmt(c.since) : ''}
        </p>
        <div className="chips">
          {c.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        {j.skills.length > 0 && (
          <p>
            {fit(c, j).length} of {j.skills.length} skills matched. Required skills include{' '}
            {j.skills.join(', ')}.
          </p>
        )}
        {!live && manage && (
          <div className="option">
            <span>Data consent · {c.consent}</span>
            {c.consent === 'Pending' && (
              <button
                onClick={() => edit(c, 'Sample consent recorded', (x) => (x.consent = 'Granted'))}
              >
                Record sample consent
              </button>
            )}
          </div>
        )}
        {movable && (
          <div className="row">
            <button className="primary" onClick={() => move(stages[stages.indexOf(c.stage) + 1])}>
              {c.stage === 'Offer'
                ? 'Mark hired'
                : 'Move to ' + stages[stages.indexOf(c.stage) + 1]}
              <ArrowRight />
            </button>
            <button onClick={() => move('Rejected')}>Reject</button>
          </div>
        )}
        {manage &&
          c.stage === 'Pool' &&
          form(
            'Create application',
            (v) =>
              write(
                'Application created for ' + c.name,
                (n) =>
                  n.candidates.push({
                    ...c,
                    id: uid(),
                    job: v.job,
                    stage: 'New',
                    applied: date(),
                    since: date(),
                    meeting: null,
                    rating: null,
                    feedback: null,
                    events: ['Applied from talent pool'],
                  }),
                () => nav('candidates', { stage: 'New' }),
              ),
            <label>
              New application
              <select required name="job">
                {active
                  .filter(
                    (g) =>
                      g.gate === 'Approved' &&
                      gap(g) &&
                      !candidates.some(
                        (a) => a.name === c.name && a.stage !== 'Pool' && a.job === g.id,
                      ),
                  )
                  .map((g) => (
                    <option value={g.id} key={g.id}>
                      {g.title} · {g.client}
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
          : !member && <p>Rating · {c.rating == null ? 'Unrated' : c.rating + '/5'}</p>}
        <section>
          <Title>Interviews & feedback</Title>
          {live ? (
            d.meetings
              .filter((i) => i.app === c.id)
              .map((i) => (
                <p key={i.id}>
                  {new Date(i.meeting).toLocaleString()} · {i.status} {i.feedback}
                </p>
              ))
          ) : (
            <>
              {c.meeting && <p>{new Date(c.meeting).toLocaleString()}</p>}
              {c.feedback && !(member || hm || manage) && <p>{c.feedback}</p>}
              {movable &&
                c.stage === 'Interview' &&
                form(
                  'Save interview time',
                  (v) =>
                    edit(c, 'Interview scheduled', (x) => {
                      x.meeting = v.meeting;
                      x.feedback = null;
                    }),
                  field('Local time', 'meeting', 'datetime-local', c.meeting || date(1) + 'T10:00'),
                )}
              {c.meeting &&
                (member || hm || manage) &&
                form(
                  'Save feedback',
                  (v) => edit(c, 'Feedback recorded', (x) => (x.feedback = v.feedback)),
                  <label>
                    Panel feedback
                    <textarea name="feedback" defaultValue={c.feedback} required />
                  </label>,
                )}
            </>
          )}
        </section>
        {!member && (
          <>
            <Title>Team notes</Title>
            {[
              ...c.notes,
              ...(profile?.applications || [])
                .filter((a) => a.application_id === c.id && a.note)
                .map((a) => a.note),
            ].map((s, i) => (
              <p key={i}>{s}</p>
            ))}
            {(manage || hm) &&
              form(
                'Add note',
                (v) => edit(c, 'Note added', (x) => x.notes.push(role + ' · ' + v.note)),
                <textarea name="note" aria-label="Team note" required />,
              )}
          </>
        )}
        <Title>Activity</Title>
        {profile?.error && <p>Profile unavailable.</p>}
        {[
          ...c.events,
          ...(profile?.timeline || []).map((e) =>
            e.summary.replace(/requisition [a-f0-9-]{36}/gi, 'a position'),
          ),
        ].map((e, i) => (
          <p key={i}>{e}</p>
        ))}
        {live && <a href={'http://localhost:5175/candidates/' + c.person}>Open full profile ↗</a>}
      </>,
    );
  }
  return panel('Unavailable', <p>This item is outside the current view.</p>);
}
export { App };
if (document.getElementById('root')) createRoot(document.getElementById('root')).render(<App />);
