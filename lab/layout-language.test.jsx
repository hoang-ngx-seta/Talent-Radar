import React from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { App } from './v2/main.jsx';
import { seed, upgrade, date } from './v2/model.js';

it('TC4 TAM can navigate tabs by keyboard without losing the proposal', () => {
  const data = seed();
  data.jobs.push({ id: 'tabs', title: 'Cloud', client: 'Aeris', skills: ['AWS'], workflow: true,
    gate: 'TA Manager', qty: 2, filled: 0, requesterId: 'hiring_manager', monthly: 4000,
    due: date(20), history: [{ role: 'Hiring Manager', time: Date.now() }] });
  upgrade(data);
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(data));
  history.replaceState({}, '', '/approvals?role=ta_manager&modal=job&id=tabs&lang=vi');
  const view = render(<App />);
  const tabs = document.querySelectorAll('dialog .jobTabs [role=tab]');
  fireEvent.keyDown(tabs[0], { key: 'End' });
  expect(tabs[2].getAttribute('aria-selected')).toBe('true');
  const input = document.querySelector('dialog .reviewProposal [name=low]');
  fireEvent.change(input, { target: { value: '1234' } });
  fireEvent.keyDown(tabs[2], { key: 'ArrowLeft' });
  expect(tabs[1].getAttribute('aria-selected')).toBe('true');
  fireEvent.keyDown(tabs[1], { key: 'ArrowRight' });
  expect(document.querySelector('dialog .reviewProposal [name=low]').value).toBe('1234');
  view.unmount();
  localStorage.clear();
});

// Layout must not depend on which language is shown: controls whose label is
// translated need a width of their own, or everything beside them moves.
const here = path.dirname(fileURLToPath(import.meta.url));
const css = (file) => readFileSync(path.join(here, 'v2', file), 'utf8');
const sheet = css('style.css');
const rule = (source, selector) =>
  source.match(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}'))?.[1] || '';

it('TC1 top bar controls have a fixed width so the language toggle does not move', () => {
  const [, desktop, , phone] = sheet.slice(sheet.indexOf('/* language-stable top bar */')).split('@media');
  expect(desktop).toMatch(/^\s*\(min-width: 931px\)/);
  for (const selector of ['header .cmd', 'header select.mode', 'header select.roles'])
    expect(rule(desktop, selector), selector).toMatch(/(^|[\s;])width:\s*\d+px/);
  expect(phone).toMatch(/^\s*\(max-width: 620px\)/);
  expect(rule(phone, 'header select.roles')).toMatch(/(^|[\s;])width:\s*\d+px/);
});

it('TC2 switching language keeps the same top bar controls in the same order', () => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  history.replaceState({}, '', '/approvals?role=cpo&lang=vi');
  const { container } = render(<App />);
  const shape = () =>
    [...container.querySelector('header').children].map((e) => e.tagName + '.' + e.className);
  const before = shape();
  expect(before.join(' ')).toContain('FIELDSET.languages');
  fireEvent.click(within(container.querySelector('header')).getByText('ENG'));
  expect(shape()).toEqual(before);
  expect(within(container.querySelector('header')).getByText('VIE')).toBeTruthy();
});

it('TC3 every control and column found to shift between languages stays pinned', () => {
  const all = css('components.css');
  // Only the rules added for this purpose count; older rules share some selectors.
  const parts = all.slice(all.indexOf('/* language-stable tables */'));
  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pinned = (selector, property) => {
    const bodies = [...parts.matchAll(new RegExp(escape(selector) + '\\s*\\{([^}]*)\\}', 'g'))];
    const found = bodies.some(([, body]) =>
      new RegExp('(^|[\\s;])' + property + ':\\s*[\\d.]+(px|%)').test(body),
    );
    expect(found, selector + ' ' + property).toBe(true);
  };
  // Filters, view switches and tabs that used to take the width of their label.
  for (const [selector, property] of [
    ['.app main .tools > select', 'width'],
    ['.app main .tools > select.filterSelect', 'width'],
    ['.app main .tools > button:not(.link):not(.primary)', 'min-width'],
    ['.app main .tools .switcher button', 'min-width'],
    ['.app main .viewSwitch > button', 'min-width'],
    ['.app main .finTabs > button', 'min-width'],
    ['.app main .dashboardTabs > button', 'min-width'],
    ['.app main .skillTabs > button', 'min-width'],
    ['.app main .hmTabs > button', 'min-width'],
    ['.app main .hmSwitch > button', 'min-width'],
    ['.app main .weekBar > select', 'width'],
    ['.app main .weekBar > button.period', 'min-width'],
    ['.app main .raLegend > button', 'min-width'],
    ['.app table.decPairs th', 'width'],
    // Shared list table: one width per named column.
    ["[data-col='Status']", 'width'],
    ["[data-col='Recruiter']", 'width'],
    ["[data-col='Stage']", 'width'],
    ["[data-col='Next action']", 'width'],
  ])
    pinned(selector, property);
  // Tables with their own markup use fixed layout so cells cannot resize columns.
  const tables = parts;
  for (const table of [
    '.taQueue > .taScroll > table',
    'table.benchGrid',
    'table.skillTable',
    'table.decTable.optionTable',
    '.hiringGrid > .hireScroll > table',
    '.hmOverview .hmScroll > table',
    'table.allocationGrid',
  ])
    expect(tables, table).toContain(table);
  expect(tables).toMatch(/table-layout:\s*fixed/);

  // The shared table names each column, which is what the width rules key on.
  localStorage.clear();
  window.scrollTo = vi.fn();
  history.replaceState({}, '', '/positions?role=ceo&lang=vi');
  const { container } = render(<App />);
  const cols = [...container.querySelectorAll('table.dataTable th')].map((th) => th.dataset.col);
  expect(cols).toEqual(expect.arrayContaining(['Position', 'Recruiter', 'Status']));
});
