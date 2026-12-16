import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { beforeEach, it, expect, vi } from 'vitest';
import { App } from './v2/main.jsx';
import { period, archive, forecast, events, projections } from './v2/bi.js';
import { metrics } from './v2/insights.js';
import { seed, date } from './v2/model.js';
import { workbook } from './v2/Report.jsx';
beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
});
function visit(role, lang = 'en') {
  cleanup();
  history.replaceState({}, '', '/overview?section=bi&role=' + role + '&lang=' + lang);
  return render(<App />).container.querySelector('.bi');
}
for (const role of [
  'ta_manager',
  'recruiter',
  'sample-mai',
  'ceo',
  'cpo',
  'hiring_manager',
  'super_admin',
  'member',
]) {
  it('scopes analytics for ' + role, () => {
    for (const lang of ['en', 'vi']) {
      const v = visit(role, lang);
      expect(v).toBeTruthy();
      expect(v.textContent).not.toMatch(/undefined|NaN|[·•]/);
      if (!['cpo', 'ceo'].includes(role))
        expect(v.textContent).not.toMatch(/At risk USD|Gross margin/);
      if (['recruiter', 'sample-mai'].includes(role))
        expect(v.textContent).not.toContain(role === 'recruiter' ? 'Mai Tran' : 'Linh Pham');
      if (['ceo', 'cpo'].includes(role) && lang === 'en')
        expect(v.textContent).toContain('At risk USD');
    }
  });
}
it('changes cohort, drills into archive, switches off simulation and opens the real record', () => {
  const v = visit('ta_manager');
  fireEvent.click(v.querySelector('.biBars button'));
  expect(v.querySelector('.monthScope select').value).toBe('-11');
  fireEvent.click(v.querySelector('.biStage:not(.biWide)'));
  expect(v.querySelector('dialog').textContent).toContain('BI-');
  fireEvent.click(v.querySelector('dialog .biTools button:last-child'));
  fireEvent.click(v.querySelector('input[type=checkbox]'));
  expect(v.querySelector('.biStage:not(.biWide) b').textContent).toBe('0');
  fireEvent.change(v.querySelector('.monthScope select'), { target: { value: '0' } });
  fireEvent.change(v.querySelector('[data-filter=project]'), { target: { value: 'Aeris' } });
  expect(v.querySelector('.biRisk').textContent).not.toContain('Product Designer');
  fireEvent.change(v.querySelector('.monthScope select'), {
    target: { value: date().slice(8) <= '03' ? '-1' : '0' },
  });
  fireEvent.click(v.querySelector('.biStage:not(.biWide)'));
  fireEvent.click(v.querySelector('dialog tbody button'));
  expect(location.search).toContain('modal=candidate');
});
it('aligns comparable days, handles leap years and distinct final decisions', () => {
  expect(period(0, '2024-03-31').previous).toEqual(['2024-02-01', '2024-02-29']);
  expect(period(0, '2024-02-29').year).toEqual(['2023-02-01', '2023-02-28']);
  const apps = ['Accepted', 'Declined', 'Sent', 'Expired'].map((state) => ({
    stage: 'Offer',
    offer: { state, responded: date() },
    versions: [{ state: 'Declined', sent: date() }],
  }));
  expect(metrics(apps, [])).toMatchObject({ issued: 2, accepted: 1 });
  expect(events(apps, period(0).range).values[3]).toBe(50);
});
it('counts independent chances of filling two seats and rejects small samples', () => {
  const j = { id: 'j0', qty: 2, filled: 0, due: date(15) };
  const pool = Array.from({ length: 10 }, (_, i) => ({
    stage: i < 5 ? 'Rejected' : 'Hired',
    rejectedAt: 'Interview',
    applied: date(-45),
    onboarding: i < 5 ? null : { status: 'Completed', completed: date(-36) },
    job: j.id,
  }));
  const active = [
    { stage: 'Interview', job: j.id },
    { stage: 'Interview', job: j.id },
  ];
  expect(forecast(j, [...active, ...pool]).chance).toBe(25);
  expect(forecast(j, active).chance).toBeNull();
  const rows = archive(seed().jobs);
  expect(rows.every((c) => c.since <= date() && c.since >= c.applied)).toBe(true);
  expect(new Set(rows.map((c) => c.id)).size).toBe(rows.length);
});
it('keeps text and amounts distinct in Excel', () => {
  const doc = new DOMParser().parseFromString(
    workbook([['Test', ['Name', 'Amount'], [['=A&B', 10]]]]),
    'application/xml',
  );
  expect(doc.querySelector('parsererror')).toBeNull();
  expect(doc.documentElement.textContent).toContain('=A&B10');
});

it('includes pending starts only when they fall before the forecast cutoff', () => {
  const c = { stage: 'Hired', onboarding: { status: 'Pending', start: date(3) } };
  expect(projections([], [c], date(2))).toBe(0);
  expect(projections([], [c], date(3))).toBe(1);
});
it('does not transfer credit for historic mock hires on reassignment', () => {
  const j = seed().jobs[0];
  const before = archive([j]);
  j.owner = 'Mai Tran';
  expect(archive([j]).map((c) => c.owner)).toEqual(before.map((c) => c.owner));
});
it('filters private opportunities out of member BI and preserves the work view', () => {
  const db = seed();
  db.jobs[0].plans = { vi: { visibility: 'PRIVATE' } };
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  const v = visit('member');
  expect(v.textContent).not.toContain('Platform Engineer');
  fireEvent.click(document.querySelectorAll('.dashboardTabs button')[1]);
  expect(document.querySelector('.bi')).toBeNull();
  expect(document.body.textContent).toContain('My skills');
});
it('switches the trend metric and opens the filtered position', () => {
  const v = visit('ceo');
  fireEvent.change(v.querySelector('select[aria-label="Trend metric"]'), {
    target: { value: '3' },
  });
  expect(v.querySelector('.biBars').textContent).toContain('%');
  fireEvent.click(v.querySelector('.biWide'));
  expect(v.querySelector('[data-filter=project]').value).toBeTruthy();
  fireEvent.click(
    v.querySelector('.biRisk button') ||
      v.querySelectorAll('table')[1].querySelector('tbody button'),
  );
  expect(location.search).toContain('modal=job');
});
it('places staffing, SLA and selected KPI inside the charts and keeps drill-down', () => {
  const v = visit('hiring_manager');
  expect(v.querySelector('.biScore,.biStrip,.biMetrics')).toBeNull();
  expect(v.querySelector('.coverageChart p').textContent).toContain('2/5');
  expect(v.querySelector('.projectBar').textContent).toContain('40%');
  expect(v.querySelector('.slaChart p').textContent).toMatch(/\/1/);
  fireEvent.change(v.querySelector('[aria-label="Trend metric"]'), { target: { value: '3' } });
  fireEvent.click(v.querySelector('.trendCaption button'));
  expect(v.querySelector('dialog').getAttribute('aria-label')).toBe('Offer acceptance');
});
it('keeps overview tabs free of standalone KPI panels', () => {
  visit('ta_manager');
  for (const section of ['home', 'mine', 'capacity', 'hiring']) {
    cleanup();
    history.replaceState({}, '', '/overview?role=ta_manager&lang=en&section=' + section);
    const v = render(<App />).container;
    expect(v.querySelector('.numbers,.hiringStats,.stages')).toBeNull();
    expect(
      v.querySelector(
        {
          home: '.workProgress progress',
          mine: '.workPipeline progress',
          capacity: '.chartKey',
          hiring: '.resultFlow',
        }[section],
      ),
    ).toBeTruthy();
  }
});
it('separates dates and keeps the funnel percentage consistent with bar length', () => {
  const view = visit('ta_manager');
  const snapshot = view.querySelector('.coverageChart').textContent;
  fireEvent.change(view.querySelector('.monthScope select'), { target: { value: '-1' } });
  expect(view.querySelector('.coverageChart').textContent).toBe(snapshot);
  const bars = Array.from(view.querySelectorAll('.biStage:not(.biWide)'));
  expect(bars).toHaveLength(6);
  bars.slice(1).forEach((b) => {
    const label = b.querySelector('small').textContent;
    if (label !== '—') expect(b.querySelector('em').style.width).toBe(label);
  });
});
it('opens the list for an alert category before opening a specific record', () => {
  const v = visit('ta_manager');
  const alert = v.querySelector('.slaChart button');
  fireEvent.click(alert);
  expect(location.search).not.toContain('modal=');
  expect(alert.getAttribute('aria-pressed')).toBe('true');
  const clear = Array.from(v.querySelectorAll('button')).find(
    (b) => b.textContent === 'Clear alert filter',
  );
  expect(clear.closest('section').querySelectorAll('tbody tr')).toHaveLength(
    +alert.querySelector('b').textContent,
  );
  fireEvent.click(clear);
  expect(alert.getAttribute('aria-pressed')).toBe('false');
});
