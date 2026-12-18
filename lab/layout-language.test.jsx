import React from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { App } from './v2/main.jsx';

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
