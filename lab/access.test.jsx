import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { assertWrite, changeAccess, policyFor, roleList } from './v2/access.js';
import { App } from './v2/main.jsx';
import { seed } from './v2/model.js';

const key = 'seta-workforce-sandbox-v2';
beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
});
const load = (db, url) => {
  localStorage.setItem(key, JSON.stringify(db));
  history.replaceState({}, '', url);
  return render(React.createElement(App));
};
const click = (name) => userEvent.click(screen.getByRole('button', { name }));
const change = (db, op) => changeAccess(db, 'super_admin', op);
const custom = (db) =>
  change(db, {
    kind: 'role',
    id: 'r1',
    name: 'Account viewer',
    permissions: ['candidates', 'demand'],
    fields: { contact: 1 },
  });
it('protects built-ins, delegated changes, duplicate names and assigned roles', () => {
  const db = seed();
  expect(() => changeAccess(db, 'member', { kind: 'remove', id: 'ceo' })).toThrow();
  expect(() => change(db, { kind: 'remove', id: 'ceo' })).toThrow();
  custom(db);
  expect(() =>
    change(db, { kind: 'role', id: 'r2', name: ' account viewer ', permissions: [], fields: {} }),
  ).toThrow();
  change(db, {
    kind: 'user',
    id: 'u1',
    name: 'Kim',
    email: 'k@example.test',
    roles: ['r1', 'member'],
    scope: 'account',
    values: ['Aeris'],
  });
  expect(() => change(db, { kind: 'remove', id: 'r1' })).toThrow();
  expect(db.accessHistory.length).toBe(2);
  const policy = policyFor(db, 'u1');
  expect(policy.can('interviews')).toBe(true);
  expect(policy.can('demand')).toBe(true);
  expect(policy.field('contact')).toBe(1);
  expect(policy.data.jobs.every((j) => j.client === 'Aeris')).toBe(true);
  expect(policy.data.jobs.length).toBeGreaterThan(0);
  expect(policy.data.jobs[0].monthly).toBeUndefined();
});
it('does not grant financial data, personal contact or offer history through admin access', () => {
  const db = seed();
  Object.assign(db.candidates[0], {
    email: 'secret@sample.test',
    expected: '99999',
    offer: { salary: 9000, letter: 'private' },
    versions: [{ salary: 5000 }],
  });
  const data = policyFor(db, 'super_admin').data;
  expect(data.jobs[0].monthly).toBeUndefined();
  expect(data.candidates[0].email).toBeUndefined();
  expect(data.candidates[0].offer?.salary).toBeUndefined();
  expect(JSON.stringify(data.candidates[0])).not.toMatch(/99999|secret@|private|5000/);
});
it('blocks a removed permission on a direct link and in navigation', () => {
  const db = seed();
  const role = roleList(db).find((r) => r.id === 'recruiter');
  change(db, {
    ...role,
    kind: 'role',
    permissions: role.permissions.filter((p) => p !== 'candidates'),
  });
  const view = load(db, '/candidates?lang=en&modal=candidate&id=c0&role=recruiter');
  expect(view.container.querySelector('aside').textContent).not.toContain('Candidates');
  expect(view.container.querySelector('dialog')?.textContent || '').not.toContain('Alex Le');
  expect(document.title).toBe('Overview | Talent Radar');
});
it('creates and edits a role, assigns two roles to a user and records access history', async () => {
  const view = load(seed(), '/settings?lang=en&role=super_admin');
  await click('Roles');
  await click('New role');
  await userEvent.type(screen.getByLabelText('Role name'), 'Talent reader');
  await click('Save role');
  await click('Permission matrix');
  await userEvent.click(screen.getByLabelText('Talent reader, Candidates'));
  await click('Save permissions');
  await click('Users');
  await click('Add user');
  await userEvent.type(screen.getByLabelText('Full name'), 'Minh Nguyen');
  await userEvent.type(screen.getByLabelText('SSO email'), 'minh@example.test');
  const form = screen.getByLabelText('Full name').closest('form');
  await userEvent.click(within(form).getByLabelText('Talent reader'));
  await userEvent.click(within(form).getByLabelText('Member'));
  await click('Save user');
  await click('Access history');
  expect(view.container.textContent).toContain('Minh Nguyen');
  const db = JSON.parse(localStorage.getItem(key));
  expect(db.directory[0].roles).toHaveLength(2);
  await userEvent.selectOptions(screen.getByLabelText('Test role'), db.directory[0].id);
  expect(view.container.querySelector('aside').textContent).not.toContain('Settings');
  expect(view.container.querySelector('aside').textContent).toContain('Candidates');
});
it('filters reports and dialogs by organization, project, assigned work and self', () => {
  const db = seed();
  custom(db);
  const u = {
    kind: 'user',
    name: 'Linh Pham',
    id: 'us',
    email: 'test@example.test',
    roles: ['r1'],
    person: 'p0',
  };
  change(db, {
    kind: 'org',
    id: 'Account mapping',
    organization: {
      Aeris: { unit: 'EU', department: 'Sales' },
      AVIA: { unit: 'US', department: 'Tech' },
    },
  });
  for (const [scope, values, match] of [
    ['unit', ['EU'], 'Aeris'],
    ['department', ['Tech'], 'AVIA'],
    ['project', ['AVIA'], 'AVIA'],
    ['account', ['Aeris'], 'Aeris'],
  ]) {
    change(db, { ...u, scope, values });
    const a = policyFor(db, 'us');
    expect(a.data.jobs.length).toBeGreaterThan(0);
    expect(a.data.jobs.every((j) => j.client === match)).toBeTruthy();
    expect(a.data.candidates.every((c) => a.data.jobs.some((j) => j.id === c.job))).toBeTruthy();
  }
  change(db, { ...u, scope: 'assigned' });
  expect(policyFor(db, 'us').data.jobs.every((j) => j.owner === u.name)).toBeTruthy();
  change(db, { ...u, scope: 'self' });
  expect(policyFor(db, 'us').data.people.map((p) => p.id)).toEqual(['p0']);
  expect(policyFor(db, 'us').data.candidates.map((c) => c.id)).toContain('c0');
  const view = load(db, '/candidates?role=us&lang=en&modal=candidate&id=c1');
  expect(view.container.querySelector('dialog').textContent).not.toContain(db.candidates[1].name);
});
it('denies an unknown or disabled role and never grants mobility as a side effect', () => {
  const db = seed();
  custom(db);
  change(db, {
    kind: 'user',
    name: 'Minh',
    email: 'u@example.test',
    roles: ['r1'],
    scope: 'all',
    id: 'u',
    disabled: true,
  });
  for (const id of ['u', 'r1', 'missing']) {
    const view = load(db, `/mobility?lang=en&role=${id}`);
    expect(view.container.querySelector('aside').textContent).not.toContain('Internal mobility');
    expect(document.title).toBe('Overview | Talent Radar');
    if (id !== 'r1') expect(view.container.textContent).toContain('No access');
    view.unmount();
  }
});
it('removes private fields immediately on a storage update across tabs', () => {
  const db = seed();
  db.candidates[0].email = 'sensitive@example.test';
  const view = load(db, '/candidates?role=ta_manager&modal=candidate&id=c0&lang=en');
  expect(view.container.textContent).toContain('sensitive@example.test');
  const r = roleList(db).find((x) => x.id === 'ta_manager');
  change(db, { kind: 'role', ...r, fields: { ...r.fields, contact: 0 } });
  fireEvent(window, new StorageEvent('storage', { key, newValue: JSON.stringify(db) }));
  expect(view.container.textContent).not.toContain('sensitive@example.test');
});
it('checks writes independently of buttons, including salary, contact and out-of-scope changes', () => {
  const db = seed();
  for (const mutate of [
    (n) => {
      n.people[0].currentSalary = 999;
    },
    (n) => {
      n.candidates[0].email = 'a@example.test';
    },
    (n) => {
      n.jobs[0].monthly = 1;
    },
    (n) => {
      n.candidates[0].rating = 5;
    },
    (n) => {
      n.jobs[1].title = 'Changed';
    },
    (n) => {
      n.jobs.pop();
    },
  ]) {
    const next = structuredClone(db);
    mutate(next);
    expect(() => assertWrite(db, next, policyFor(db, 'hiring_manager'))).toThrow();
  }
});
it('applies field permissions independently and keeps salary out of restricted views', async () => {
  const db = seed();
  db.candidates[0].email = 'hidden@example.test';
  db.candidates[0].expected = '5299 USD';
  const view = load(db, '/settings?role=super_admin&lang=en');
  await click('Data access');
  await userEvent.selectOptions(screen.getByLabelText('Hiring Manager, Expected salary'), '1');
  await click('Save permissions');
  const saved = JSON.parse(localStorage.getItem(key));
  view.unmount();
  const profile = load(saved, '/candidates?role=hiring_manager&lang=en&modal=candidate&id=c0');
  expect(profile.container.textContent).toContain('5299 USD');
  expect(profile.container.textContent).not.toContain('hidden@example.test');
  expect(profile.container.textContent).not.toContain('Edit private details');
});
it('removes only unused custom roles and tracks renames', () => {
  const db = seed();
  custom(db);
  change(db, { kind: 'role', ...roleList(db).at(-1), name: 'Reader 2' });
  change(db, { kind: 'remove', id: 'r1' });
  expect(roleList(db)).toHaveLength(7);
  expect(db.accessHistory[0].before.name).toEqual('Reader 2');
  expect(policyFor(db, 'r1').assigned).toHaveLength(0);
});
it('requires an audit reason to extend the administrative role to sensitive data', () => {
  const db = seed(),
    rows = roleList(db);
  rows.find((r) => r.id === 'super_admin').fields.salary = 1;
  const op = { kind: 'matrix', id: 'Data access', rows };
  expect(() => change(db, op)).toThrow();
  expect(policyFor(db, 'super_admin').field('salary')).toBe(0);
  change(db, { ...op, reason: 'Approved for salary review' });
  expect(db.accessHistory[0].reason).toBe('Approved for salary review');
  expect(policyFor(db, 'super_admin').field('salary')).toBe(1);
});
it('allows an explicit salary change but will not expose the value to admin', async () => {
  const db = seed();
  let v = load(db, '/skills?role=cpo&lang=en&modal=worker&id=p0');
  await userEvent.click(screen.getByText('Edit current salary'));
  await userEvent.type(screen.getByLabelText('Current salary'), '3471');
  await click('Save details');
  const saved = JSON.parse(localStorage.getItem(key));
  expect(saved.people[0].currentSalary).toBe('3471');
  v.unmount();
  v = load(saved, '/skills?role=super_admin&lang=en&modal=worker&id=p0');
  expect(v.container.textContent).not.toContain('3471');
  expect(v.container.textContent).not.toContain('Edit current salary');
});
it('isolates membership when adding a role with no resource permissions', () => {
  const db = seed();
  change(db, { kind: 'role', name: 'Empty', id: 'r2', permissions: [], fields: {} });
  change(db, {
    kind: 'user',
    id: 'u',
    name: 'Quang Le',
    email: 'q@example.test',
    roles: ['member', 'r2'],
    person: 'p0',
    scope: 'default',
  });
  const profile = policyFor(db, 'u');
  expect(profile.data.people.map((p) => p.id)).toEqual(['p0']);
  expect(profile.data.candidates.every((c) => c.panel?.some((p) => p.user_id === 'p0'))).toBe(true);
});
it('refuses direct attempts to open a meeting or edit a candidate via a disabled action', () => {
  const db = seed(),
    r = roleList(db).find((x) => x.id === 'ta_manager');
  change(db, {
    ...r,
    kind: 'role',
    permissions: r.permissions.filter((k) => !['schedule', 'manage', 'verify'].includes(k)),
  });
  for (const url of ['/interviews?modal=schedule', '/candidates?modal=add']) {
    const v = load(db, `${url}&role=ta_manager&lang=en`);
    expect(v.container.querySelector('dialog').textContent).toContain('Access denied.');
    v.unmount();
  }
});
it('shows a derived margin without revealing the selling rate or cost', () => {
  const db = seed();
  Object.assign(db.jobs[0], { monthly: 6000, cost: 4500 });
  change(db, {
    kind: 'role',
    id: 'margin',
    name: 'Margin viewer',
    permissions: ['demand'],
    fields: { margin: 1 },
  });
  const j = policyFor(db, 'margin').data.jobs[0];
  expect(j.visibleMargin).toBe(25);
  expect(j.monthly).toBeUndefined();
  expect(j.cost).toBeUndefined();
});
it('avoids disclosing other roles through empty scope, disabled user or global search', async () => {
  const db = seed();
  custom(db);
  change(db, {
    kind: 'user',
    id: 'kim',
    name: 'Kim',
    email: 'k@example.test',
    roles: ['r1'],
    scope: 'account',
    values: ['AVIA'],
  });
  const v = load(db, '/overview?role=kim&lang=en&modal=search');
  const input = within(v.container.querySelector('dialog')).getByRole('textbox');
  await userEvent.type(input, 'Aeris');
  expect(v.container.querySelector('dialog').textContent).not.toContain('Platform Engineer');
  await userEvent.clear(input);
  await userEvent.type(input, 'AVIA');
  expect(v.container.querySelector('dialog').textContent).toContain('Product Designer');
});
it('keeps read-only users from changing the approved salary range or private records', () => {
  const db = seed();
  change(db, {
    kind: 'role',
    id: 'reader',
    name: 'Read only',
    permissions: ['demand', 'candidates'],
    fields: { offer: 1, contact: 1 },
  });
  const a = policyFor(db, 'reader');
  for (const fn of [
    (n) => {
      n.jobs[0].high = 5000;
    },
    (n) => {
      n.candidates[0].phone = '1234';
    },
    (n) => {
      n.directory = [];
    },
  ]) {
    const next = structuredClone(db);
    fn(next);
    expect(() => assertWrite(db, next, a)).toThrow();
  }
});
it('does not widen HM account scope when a second role grants only skills', () => {
  const db = seed();
  change(db, {
    kind: 'role',
    id: 'skills_viewer',
    name: 'Skills reader',
    permissions: ['skills'],
    fields: {},
  });
  change(db, {
    kind: 'user',
    id: 'manager',
    name: 'Minh',
    email: 'minh@example.test',
    roles: ['hiring_manager', 'skills_viewer'],
    scope: 'default',
  });
  const a = policyFor(db, 'manager');
  expect(a.data.jobs.length).toBeGreaterThan(0);
  expect(a.data.jobs.every((j) => j.client === 'Aeris')).toBe(true);
});
it('supports Vietnamese links to every access tab and does not grant admin through a role copy', () => {
  const db = seed();
  const admin = roleList(db).find((r) => r.id === 'super_admin');
  change(db, { ...admin, kind: 'role', name: 'Copy', id: 'clone' });
  expect(policyFor(db, 'clone').can('settings')).toBe(false);
  for (const [index, label] of [
    'Người dùng',
    'Vai trò',
    'Ma trận quyền',
    'Quyền dữ liệu',
    'Lịch sử phân quyền',
  ].entries()) {
    const v = load(db, `/settings?lang=vi&role=super_admin&access=${index}`);
    expect(
      within(v.container.querySelector('.accessPanel')).getByRole('button', {
        name: label,
        pressed: true,
      }),
    ).toBeTruthy();
    expect(v.container.querySelector('.accessPanel').textContent).not.toMatch(
      /undefined|NaN|Permission matrix|Gross margin|Approval rules/,
    );
    v.unmount();
  }
});
it('changes scope and disables a sample user from settings without deleting their audit trail', async () => {
  const db = seed();
  custom(db);
  change(db, {
    kind: 'user',
    id: 'u',
    name: 'Tester',
    email: 'tester@example.test',
    roles: ['r1'],
    scope: 'default',
  });
  const v = load(db, '/settings?lang=en&role=super_admin');
  await click('Edit');
  await userEvent.selectOptions(screen.getByLabelText('Data scope'), 'account');
  await userEvent.click(screen.getByLabelText('Aeris'));
  await click('Save user');
  expect(JSON.parse(localStorage.getItem(key)).directory[0].values).toEqual(['Aeris']);
  await click('Edit');
  await userEvent.click(screen.getByLabelText('Disable access'));
  await click('Save user');
  const snapshot = JSON.parse(localStorage.getItem(key));
  expect(snapshot.accessHistory[0].after.disabled).toBe(true);
  expect(policyFor(snapshot, 'u').data.jobs).toEqual([]);
  expect(v.container.querySelector('select.roles').textContent).not.toContain('Tester');
});

it('refuses to disable or demote the last active administrator', () => {
  const db = seed();
  const admin = {
    kind: 'user', id: 'u-admin', name: 'Only Admin', email: 'admin@example.test',
    roles: ['super_admin'], scope: 'all', values: [],
  };
  changeAccess(db, 'super_admin', admin);
  expect(() => changeAccess(db, 'super_admin', { ...admin, disabled: true })).toThrow(
    'Keep at least one active administrator.',
  );
  expect(() => changeAccess(db, 'super_admin', { ...admin, roles: ['member'], scope: 'default' })).toThrow(
    'Keep at least one active administrator.',
  );
  changeAccess(db, 'super_admin', { ...admin, id: 'u-admin2', email: 'second@example.test', name: 'Second' });
  changeAccess(db, 'super_admin', { ...admin, disabled: true });
  expect(db.directory.find((u) => u.id === 'u-admin').disabled).toBe(true);
});
it('lets the hiring manager read the client rate by default', () => {
  expect(policyFor(seed(), 'hiring_manager').field('rate')).toBe(1);
  expect(policyFor(seed(), 'hiring_manager').field('margin')).toBe(0);
});
it('requires a reason when any role is given sight of the gross margin', () => {
  const db = seed(),
    rows = roleList(db);
  rows.find((r) => r.id === 'ta_manager').fields.margin = 1;
  const op = { kind: 'matrix', id: 'Data access', rows };
  expect(() => change(db, op)).toThrow();
  expect(policyFor(db, 'ta_manager').field('margin')).toBe(0);
  change(db, { ...op, reason: 'Covering for CPO' });
  expect(policyFor(db, 'ta_manager').field('margin')).toBe(1);
});
it('keeps the agreed role rules: recruiter manages openings and scorecards, TA roles see no margin', async () => {
  const { reasons } = await import('./v2/decision.js');
  const db = seed();
  const rec = policyFor(db, 'recruiter'),
    ta = policyFor(db, 'ta_manager');
  expect(rec.can('plan') && rec.can('manage') && rec.can('feedback')).toBe(true);
  // "Source spend" is only shown to roles that can see the margin.
  expect(rec.field('margin')).toBe(0);
  expect(ta.field('margin')).toBe(0);
  expect(reasons(db, { ...db.jobs[0], status: 'Unbudgeted' })).toContain('Unbudgeted');
});
