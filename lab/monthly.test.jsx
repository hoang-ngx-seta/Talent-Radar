import { JobSummary } from './v2/JobSummary.jsx';
import { expect, it, vi, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { App } from './v2/main.jsx';
import { book, reviseMonth, seed } from './v2/model.js';
import { dayCapacity } from './v2/capacity.js';
import { term, workdays } from './v2/requests/matching.js';
import { financials } from './v2/evaluation.js';

import { Resources } from './v2/Resources.jsx';
import { Language, language } from './v2/i18n.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it('uses inclusive working dates and fixed 22 MD for costs and billing even for old estimates', () => {
  expect(workdays('2030-01-05', '2030-01-06')).toBe(0);
  expect(workdays('2030-01-04', '2030-01-07')).toBe(2);
  expect(term('2030-01-01', '2030-01-30')).toBe(1);
  expect(
    financials(
      {
        months: 4,
        due: '2030-01-01',
        endDate: '2030-01-30',
        billingStart: '2030-01-04',
        billingEnd: '2030-01-07',
      },
      { total: 2200, revenue: 4400 },
    ),
  ).toMatchObject({ total: 2200, revenue: 400 });
});
it('edits one month, preserves adjacent work and skill levels and blocks overload', () => {
  const db = seed(),
    p = db.people[0],
    s = p.skills[0];
  p.levels = { [s]: 3 };
  const id = book(db, p.id, {
    project: 'North',
    start: '2032-01-10',
    end: '2032-03-15',
    pct: 60,
    role: 'Lead',
    work: 'Design',
    skills: [s],
  });
  p.levels[s] = 5;
  book(db, p.id, { project: 'West', start: '2032-02-10', end: '2032-02-12', pct: 40 });
  expect(() => reviseMonth(db, p.id, id, '2032-02', 61)).toThrow(/100%/);
  reviseMonth(db, p.id, id, '2032-02', 20);
  expect(
    ['2032-01-31', '2032-02-10', '2032-02-29', '2032-03-01'].map((d) => dayCapacity(p, d).load),
  ).toEqual([60, 60, 20, 60]);
  expect(
    p.assignments
      .filter((a) => a.project === 'North')
      .every((a) => a.role === 'Lead' && a.work === 'Design' && a.skillLevels[s] === 3),
  ).toBe(true);
});
it('opens the six month grid and assignment dates for the selected month', () => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  history.replaceState({}, '', '/allocation?role=ta_manager&lang=en');
  const { container } = render(<App />);
  expect(container.querySelectorAll('.monthTotal:first-child .raWeek')).toHaveLength(6);
  fireEvent.click(container.querySelectorAll('.raWeek')[1]);
  const btn = Array.from(container.querySelectorAll('.monthEditor button')).find(
    (b) => b.textContent === 'Allocate',
  );
  expect(btn).toBeTruthy();
  fireEvent.click(btn);
  const from = container.ownerDocument.querySelector('[name=from]').value;
  const to = container.ownerDocument.querySelector('[name=end]').value;
  expect(from.slice(-2)).toBe('01');
  expect(from.slice(0, 7)).toBe(to.slice(0, 7));
  expect(new Date(Date.parse(to) + 86400000).getUTCDate()).toBe(1);
});
it('shows employee skills, matching reasons and project history from Bench', () => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  history.replaceState({}, '', '/bench?role=ta_manager&lang=en');
  const { container } = render(<App />);
  expect(container.querySelector('.benchSkills').textContent).toMatch(/L[1-5]/);
  const job = container.querySelector('.raMatch');
  expect(job.textContent).toContain('%');
  fireEvent.click(job);
  const dialog = document.querySelector('dialog');
  expect(dialog.textContent).toContain('Project history');
  expect(dialog.querySelector('.fitBreak').textContent).toContain('Meets');
  expect(dialog.querySelector('.scoreFormula').textContent).toContain('40%');
});
function grid(assignment = {}, overrides = {}) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2032-01-12T12:00:00'));
  const a = {
    id: 'a1',
    project: 'North',
    start: '2032-02-02',
    end: '2032-02-26',
    pct: 60,
    version: 9,
    canManage: true,
    ...assignment,
  };
  const person = { id: 'w1', name: 'Lan', ready: '2032-01-12', skills: [], assignments: [a] };
  const d = {
    page: 'allocation',
    live: true,
    canAllocate: true,
    people: [person],
    jobs: [],
    route: {},
    query: () => null,
    select: () => null,
    search: () => true,
    saved: vi.fn(),
    open: vi.fn(),
    ...overrides,
  };
  const { container } = render(
    <Language.Provider value={language('en')}>
      <Resources d={d} />
    </Language.Provider>,
  );
  const cells = container.querySelectorAll('.raWeek');
  fireEvent.click(cells[1]);
  return { d, cells, container, form: container.querySelector('.monthEdit') };
}
it('uses actual remaining capacity for the badge when a person joins mid-month', () => {
  const { cells } = grid({ start: '2032-01-12', pct: 100 }, { live: false });
  expect(cells[0].dataset.tone).toBe('busy');
  expect(cells[1].dataset.tone).toBe('part');
});
it.each([
  [{ start: '2032-01-31' }, {}],
  [{ end: '2032-03-01' }, {}],
  [{ version: null }, {}],
  [{ canManage: false }, {}],
  [{}, { canAllocate: false }],
  [{ job: 'j1' }, { live: false }],
])('protects other months, seat assignments and read-only rows %j %j', (a, opts) => {
  const { form } = grid(a, opts);
  expect(form).toBeTruthy();
  expect(form.querySelector('input')).toBeNull();
});
it.each(['ok', 'over', 'stale'])(
  'checks capacity and version before saving a live monthly allocation (%s)',
  async (mode) => {
    const api = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ exceeds: mode === 'over' }))
      .mockResolvedValueOnce(new Response(null, { status: mode === 'stale' ? 409 : 204 }));
    vi.stubGlobal('fetch', api);
    const { form, d, container } = grid();
    fireEvent.change(form.elements.effort, { target: { value: '45' } });
    fireEvent.submit(form);
    await waitFor(() =>
      expect(
        mode === 'ok'
          ? d.saved.mock.calls.length
          : container.querySelectorAll('[role=alert]').length,
      ).toBe(1),
    );
    expect(api.mock.calls[0][0]).toContain('exclude_allocation_id=a1');
    expect(api.mock.calls[0][0]).toContain('worker_id=w1');
    expect(api).toHaveBeenCalledTimes(mode === 'over' ? 1 : 2);
    if (mode !== 'over') {
      const [url, init] = api.mock.calls[1];
      expect(url).toBe('/api/pm/v1/allocations/a1');
      expect(init.method).toBe('PATCH');
      expect(JSON.parse(init.body)).toEqual({
        date_from: '2032-02-02',
        date_to: '2032-02-26',
        planned_pct: 45,
        expected_version: 9,
      });
    }
    if (mode !== 'ok') expect(d.saved).not.toHaveBeenCalled();
  },
);
it('persists a sandbox monthly edit and displays the saved value after reopening', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2032-01-12T12:00:00'));
  localStorage.clear();
  const key = 'seta-workforce-sandbox-v2';
  const db = seed(),
    p = db.people[0];
  book(db, p.id, { project: 'North', start: '2032-01-15', end: '2032-03-20', pct: 60 });
  localStorage.setItem(key, JSON.stringify(db));
  window.scrollTo = vi.fn();
  history.replaceState({}, '', '/allocation?role=ta_manager&lang=en');
  const openMonth = () => {
    const { container } = render(<App />);
    const row = Array.from(container.querySelectorAll('.monthTotal')).find((r) =>
      r.textContent.includes(p.name),
    );
    fireEvent.click(row.querySelectorAll('.raWeek')[1]);
    return container.querySelector('[aria-label="North %"]');
  };
  const input = openMonth();
  fireEvent.change(input, { target: { value: '30' } });
  fireEvent.submit(input.form);
  const updated = JSON.parse(localStorage.getItem(key)).people.find((x) => x.id === p.id);
  expect(
    ['2032-01-31', '2032-02-05', '2032-03-01'].map((d) => dayCapacity(updated, d).load),
  ).toEqual([60, 30, 60]);
  cleanup();
  expect(openMonth().value).toBe('30');
  localStorage.clear();
});
const roles = ['hiring_manager', 'ta_manager', 'cpo', 'ceo', 'recruiter', 'super_admin', 'member'];
function visit(role, page, lang) {
  cleanup();
  localStorage.clear();
  window.scrollTo = vi.fn();
  history.replaceState({}, '', '/' + page + '?role=' + role + '&lang=' + lang);
  return render(<App />).container;
}
it.each(roles)(
  'checks navigation, match selection and monthly actions for %s in both languages',
  (role) => {
    const edit = ['ta_manager', 'cpo', 'super_admin'].includes(role);
    for (const lang of ['vi', 'en']) {
      const viLang = lang === 'vi';
      const overview = visit(role, 'overview', lang);
      expect(overview.textContent).not.toContain(viLang ? 'Tạo yêu cầu tuyển dụng' : 'New demand');
      const ra = visit(role, 'allocation', lang);
      const cells = ra.querySelectorAll('.monthTotal:first-child .raWeek');
      expect(cells.length).toBe(6);
      fireEvent.click(cells[1]);
      expect(Boolean(ra.querySelector('.monthEditor button'))).toBe(edit);
      fireEvent.click(cells[1]);
      expect(ra.querySelector('.monthEditor')).toBeNull();
      const currentMonth = ra.querySelector('input[type=month]').value;
      const nav = ra.querySelectorAll('.raNav button');
      fireEvent.click(nav[2]);
      expect(ra.querySelector('input[type=month]').value).not.toBe(currentMonth);
      fireEvent.click(nav[0]);
      expect(ra.querySelector('input[type=month]').value).toBe(currentMonth);
      const bench = visit(role, 'bench', lang);
      if (role === 'member') {
        expect(bench.querySelector('.resourceView')).toBeNull();
        continue;
      }
      const row = Array.from(bench.querySelectorAll('tbody tr')).find((r) =>
        r.querySelector('.raMatch'),
      );
      expect(row).toBeTruthy();
      const matches = row.querySelectorAll('.raMatch');
      const target = matches[matches.length - 1];
      const title = target.textContent.replace(/\s+\d+%$/, '');
      expect(Boolean(row.querySelector('button.link:not(.raMatch)'))).toBe(edit);
      fireEvent.click(target);
      const dialog = document.querySelector('dialog');
      const selected = dialog.querySelector('.fitBreak').closest('tr');
      expect(selected.querySelector('button.link').textContent).toBe(title);
      expect(dialog.querySelectorAll('.fitBreak')).toHaveLength(1);
      expect(selected.querySelector('.fitBreak b').textContent).toBe(
        target.textContent.split(' ').pop(),
      );
      if (matches.length > 1) {
        const all = Array.from(dialog.querySelectorAll('button')).find((b) =>
          /Xem tất cả vị trí phù hợp|Show all matching roles/.test(b.textContent),
        );
        fireEvent.click(all);
        expect(dialog.querySelectorAll('.fitBreak').length).toBeGreaterThanOrEqual(matches.length);
      }
      const job = Array.from(dialog.querySelectorAll('.jobSheet button.link')).find(
        (b) => b.textContent === title,
      );
      fireEvent.click(job);
      expect(document.querySelector('dialog .jobSummary')).toBeTruthy();
      expect(document.querySelector('dialog').textContent).toContain(title);
      expect(location.search).not.toContain('matchId');
    }
  },
);
it('shows only proposed profiles, distinguishes missing evidence from a failed requirement, and translates history', () => {
  const j = {
    id: 'job',
    gate: 'CPO',
    qty: 2,
    filled: 0,
    workflow: true,
    client: 'Aeris',
    skills: ['Go', 'AWS'],
    minimum: { Go: 3, AWS: 4 },
    years0: 4,
    years1: 2,
    hmInternal: ['p1'],
    selected: ['p1'],
    hmTalent: [],
    talentIds: ['c1'],
    history: [
      {
        time: Date.UTC(2032, 0, 2),
        role: 'Hiring Manager',
        gate: 'TA Manager',
        changes: [
          { key: 'title', from: 'Engineer', to: 'Lead' },
          { key: 'monthly', from: 123456, to: 789101 },
        ],
      },
    ],
  };
  const d = {
    people: [
      {
        id: 'p1',
        name: 'Quang',
        skills: ['Go', 'AWS'],
        levels: { Go: 3, AWS: 2 },
        experience: { Go: 1 },
      },
    ],
    candidates: [
      {
        id: 'c1',
        name: 'Alex',
        skills: ['Go'],
        cv: { name: 'cv.pdf', data: 'data:application/pdf;base64,' },
      },
      { id: 'c2', name: 'Private profile', skills: [] },
    ],
    allowed: () => true,
    open: vi.fn(),
  };
  const summary = (job, access = d) => (
    <Language.Provider value={language('vi')}>
      <JobSummary j={job} d={access} />
    </Language.Provider>
  );
  const { container, rerender } = render(summary(j));
  const history = container.querySelector('.jobSummary > details');
  expect(history.textContent).toContain('Tên vị trí');
  expect(history.textContent).not.toContain('123456');
  expect(container.textContent).not.toContain('Private profile');
  expect(container.querySelectorAll('.fitBreak')).toHaveLength(2);
  const fit = container.querySelector('.fitBreak');
  expect(fit.textContent).toContain('Go (1 năm, cần 4)');
  expect(fit.textContent).toContain('AWS (cấp 2, cần 4)');
  expect(fit.textContent).toContain('AWS (kinh nghiệm)');
  const cv = container.querySelector('a[download]');
  expect(cv.download).toBe('cv.pdf');
  const profile = fit.closest('tr').querySelector('td details');
  fireEvent.click(profile.querySelector('summary'));
  fireEvent.click(profile.querySelector('button'));
  expect(d.open).toHaveBeenCalledWith('worker', 'p1');
  rerender(summary(j, { ...d, allowed: () => false }));
  expect(container.querySelector('a[download]')).toBeNull();
  rerender(summary({ ...j, hmInternal: [], selected: [], talentIds: [] }));
  expect(container.querySelector('.fitBreak')).toBeNull();
});
it('keeps employee and demand when allocating from a specific Bench match', () => {
  const root = visit('ta_manager', 'bench', 'en');
  const target = root.querySelector('.raMatch');
  const name = target.closest('tr').querySelector('.rowbutton strong').textContent;
  const title = target.textContent.replace(/\s+\d+%$/, '');
  fireEvent.click(target);
  const row = document.querySelector('dialog .fitBreak').closest('tr');
  fireEvent.click([...row.querySelectorAll('button')].find((b) => b.textContent === 'Allocate'));
  const options = document.querySelectorAll('dialog select');
  expect(options[0].selectedOptions[0].textContent).toContain(name);
  expect(options[1].selectedOptions[0].textContent).toContain(title);
  expect(document.querySelector('dialog [name=role]').value).toBe(title);
});

it('rejects weekend-only bookings before writing locally or calling the API', async () => {
  const { updateAllocation } = await import('./v2/operations.js');
  const db = seed(), p = db.people[0], start='2032-01-03', end='2032-01-04';
  const api = vi.fn();
  vi.stubGlobal('fetch', api);
  expect(() => book(db,p.id,{project:'Test', start,end,pct:100})).toThrow('Check dates');
  await expect(updateAllocation(p.id,{canManage:true, version:1},start,end,50)).rejects.toThrow('Check dates');
  expect(api).not.toHaveBeenCalled();
});
it('keeps project-time levels separate and derives bench start from dated records only', async () => {
  const {workerHistory} = await import('./v2/live.js');
  const p = {worker_id:'p',skills:[{name:'Go',level:5}]};
  const a = {worker_id:'p',date_from:'2031-01-01',date_to:'2031-12-31',planned_pct:100,
    skills:[{name:'Go',level:3}],role:'Dev', responsibilities:'APIs'};
  const h = workerHistory(p,{},[a],'2032-01-15');
  expect(h.benchSince).toBe('2032-01-01');
  expect(h.assignments[0]).toMatchObject({skillLevels:{Go:3},role:'Dev',work:'APIs'});
  expect(workerHistory(p,{},[]).benchSince).toBeNull();
  expect(workerHistory(p,{bench_since:'2032-01-04'},[a],'2032-01-15').benchSince).toBe('2032-01-04');
});
it.each([
  [60, undefined, 40, 40],
  [60, [60], 40, 100],
  [60, [20], 40, 60],
  [100, [100], 0, 100],
  [100, undefined, 0, 0],
])('uses aggregate load %s and visible assignments %j on Bench', async (load, visible, now, tomorrow) => {
  const { liveData } = await import('./v2/live.js');
  const { date } = await import('./v2/model.js');
  const { forecastCapacity } = await import('./v2/capacity.js');
  const permissions = ['people.worker.read'];
  if (visible) permissions.push('pm.project.read');
  const worker_id = 'w';
  const responses = {
    'identity/v1/me': { permissions, role_summary: { roles: [] } },
    'identity/v1/skills': { skills: [] },
    'people/v1/workers': { total: 1, rows: [{ worker_id, skills: [] }] },
    'people/v1/allocation/utilization': {
      rows: [{ worker_id, split: { billable: load, internal: 0, bench: 100 - load } }],
    },
    'pm/v1/allocations': {
      allocations: visible?.map(planned_pct => ({
        worker_id, planned_pct, date_from: date(-2), date_to: date(),
      })),
    },
  };
  vi.stubGlobal('fetch', vi.fn(async url => Response.json(responses[url.slice(5).split('?')[0]])));
  const { people: [p], errors } = await liveData();
  expect(errors).toEqual([]);
  const result = forecastCapacity({ ...p, ready: p.free }, date(), 30);
  expect(result.days[0].free).toBe(now);
  expect(result.days[1].free).toBe(tomorrow);
  expect(result.first?.day).toBe(now ? date() : tomorrow ? date(1) : undefined);
});

it('uses one write for all months and never falls back to partial writes on conflict', async () => {
  const { monthRanges, createAllocations } = await import('./v2/operations.js');
  const ranges = monthRanges('2032-01-30', '2032-03-05');
  expect(ranges.map(r => r.date_to)).toEqual(['2032-01-31', '2032-02-29', '2032-03-05']);
  const rows = ranges.map((r, i) => ({ ...r, planned_pct: 30 + i * 10 }));
  const details = { project_id: 'p' };
  let conflict = false;
  const api = vi.fn(async (url, init) => init.method === 'POST'
    ? new Response(null, { status: conflict ? 409 : 204 })
    : Response.json({ exceeds: false }));
  vi.stubGlobal('fetch', api);
  await expect(createAllocations('w', details, rows)).rejects.toThrow('No changes saved');
  expect(api).not.toHaveBeenCalled();

  await createAllocations('w', details, rows.map(row => ({ ...row, planned_pct: 45 })));
  expect(api).toHaveBeenCalledTimes(4);
  expect(api.mock.calls[3][0]).toBe('/api/pm/v1/allocations');
  expect(JSON.parse(api.mock.calls[3][1].body)).toMatchObject({
    date_from: '2032-01-30', date_to: '2032-03-05', planned_pct: 45,
  });
  api.mockClear();
  await createAllocations('w', details, rows, true);
  expect(api).toHaveBeenCalledTimes(4);
  expect(api.mock.calls[3][0]).toBe('/api/pm/v1/allocations/batch');
  expect(JSON.parse(api.mock.calls[3][1].body).allocations.map(a => a.planned_pct)).toEqual([30,40,50]);
  api.mockClear();
  conflict = true;
  await expect(createAllocations('w', details, rows, true)).rejects.toThrow('Record changed');
  expect(api.mock.calls.filter(([, init]) => init.method === 'POST')).toHaveLength(1);

  api.mockClear().mockResolvedValueOnce(Response.json({ exceeds: false }))
    .mockResolvedValueOnce(Response.json({ exceeds: true }));
  await expect(createAllocations('w', details, rows, true)).rejects.toThrow('Capacity');
  expect(api).toHaveBeenCalledTimes(2);
});

it.each([false, true])('submits the live allocation form with atomic batch support %s', async atomicAllocations => {
  const { Capacity } = await import('./v2/Planning.jsx');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2032-01-01T12:00:00'));
  const d = {
    live: true, jobs: [], route: {}, saved: vi.fn(),
    job: { qty: 1, filled: 0, projectId: 'p', title: 'Dev', due: '2032-01-01', endDate: '2032-03-31' },
    server: { atomicAllocations, managed: [{ project_id: 'p', name: 'Project' }] },
    people: [{ id: 'w', name: 'Lan', title: 'Dev' }],
  };
  const api = vi.fn(async (url, init) => init.method === 'POST'
    ? new Response(null, { status: 204 }) : Response.json({ exceeds: false }));
  vi.stubGlobal('fetch', api);
  const { container } = render(
    <Language.Provider value={language('en')}><Capacity d={d} /></Language.Provider>,
  );
  const form = container.querySelector('form');
  expect(form.querySelectorAll('tbody tr')).toHaveLength(3);
  const rates = form.querySelectorAll('input[aria-label^="RA "]');
  expect(rates).toHaveLength(atomicAllocations ? 3 : 0);
  fireEvent.change(atomicAllocations ? rates[1] : form.elements.pct, { target: { value: '50' } });
  expect(form.querySelectorAll('tbody tr')[1].cells[2].textContent).toBe('10');
  fireEvent.submit(form);
  await waitFor(() => expect(d.saved).toHaveBeenCalledWith('allocation'));
  const writes = api.mock.calls.filter(([, init]) => init.method === 'POST');
  expect(writes).toHaveLength(1);
  const body = JSON.parse(writes[0][1].body);
  if (atomicAllocations) expect(body.allocations.map(a => a.planned_pct)).toEqual([100,50,100]);
  else expect(body).toMatchObject({planned_pct:50,date_from:'2032-01-01',date_to:'2032-03-31'});
});
