import { render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, expect, it } from 'vitest';
import { App } from './v2/main.jsx';
import { lockedPages } from './v2/locks.js';

const locked = ['overview', 'bench', 'allocation', 'skills', 'mobility'];
beforeEach(() => {
  localStorage.clear();
  for (const k of locked) lockedPages.add(k);
});

it('shows the locked screens in the menu as disabled', () => {
  history.replaceState({}, '', '/?role=ta_manager&lang=en');
  render(React.createElement(App));
  for (const name of ['Overview', 'Bench', 'Allocation'])
    expect(screen.getByRole('button', { name: new RegExp('^' + name) }).disabled).toBe(true);
  expect(screen.getByRole('button', { name: /^Candidates/ }).disabled).toBe(false);
});
it('lands on the first open screen instead of the overview', () => {
  history.replaceState({}, '', '/?role=recruiter&lang=en');
  render(React.createElement(App));
  expect(location.pathname).not.toBe('/');
  expect(locked).not.toContain(location.pathname.slice(1));
  expect(screen.queryByRole('alert')).toBeNull();
});
it('turns a direct link to a locked screen away with a message', async () => {
  history.replaceState({}, '', '/bench?role=ta_manager&lang=en');
  render(React.createElement(App));
  expect(await screen.findByText('This screen is locked for now.')).toBeTruthy();
  expect(location.pathname).not.toBe('/bench');
});
