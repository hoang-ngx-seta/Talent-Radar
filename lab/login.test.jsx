// @vitest-environment happy-dom
import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from './v2/main.jsx';
import { Gate, signedIn } from './v2/Login.jsx';

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  history.replaceState({}, '', '/approvals?role=cpo&lang=vi');
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

const app = () =>
  render(
    <Gate>
      <App />
    </Gate>,
  );

it('shows only the Microsoft sign-in until there is a session', () => {
  const { container } = app();
  expect(screen.getByRole('heading', { name: 'Đăng nhập' })).toBeTruthy();
  expect(container.querySelectorAll('.signinCard button')).toHaveLength(1);
  expect(container.querySelectorAll('input')).toHaveLength(0);
  expect(container.querySelector('.app')).toBeNull();
});

it('signs in with Microsoft, opens the page that was asked for, and signs out again', () => {
  const { container } = app();
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập bằng Microsoft' }));
  expect(screen.getByText('Đang đăng nhập…')).toBeTruthy();
  act(() => vi.advanceTimersByTime(1000));
  expect(signedIn()).toBe(true);
  expect(location.pathname).toBe('/approvals');
  expect(container.querySelector('.signin')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }));
  expect(signedIn()).toBe(false);
  expect(location.pathname).toBe('/login');
  expect(screen.getByRole('button', { name: 'Đăng nhập bằng Microsoft' })).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập bằng Microsoft' }));
  act(() => vi.advanceTimersByTime(1000));
  expect(location.pathname).toBe('/');
  expect(container.querySelector('.signin')).toBeNull();
});

it('switches the sign-in screen to English', () => {
  app();
  fireEvent.click(screen.getByRole('button', { name: 'ENG' }));
  expect(screen.getByRole('button', { name: 'Sign in with Microsoft' })).toBeTruthy();
  expect(localStorage.getItem('seta-language')).toBe('en');
});

it('TC1 a long role name in the sidebar account block stays on one line', async () => {
  const { readFileSync } = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const css = readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), 'v2', 'style.css'),
    'utf8',
  );
  const body = (selector) => css.slice(css.lastIndexOf(selector)).match(/\{([^}]*)\}/)[1];
  const text = body('.profile strong,\n.profile small');
  expect(text).toMatch(/white-space:\s*nowrap/);
  expect(text).toMatch(/overflow:\s*hidden/);
  expect(text).toMatch(/text-overflow:\s*ellipsis/);
  expect(body('.profile > div')).toMatch(/min-width:\s*0/);
});

it('TC2 the account block keeps the sign-out button and the full name as a tooltip', () => {
  history.replaceState({}, '', '/overview?role=ta_manager&lang=vi');
  const { container } = render(<App />);
  const block = container.querySelector('.profile');
  expect(block.querySelector('button.signOut')).toBeTruthy();
  const name = block.querySelector('strong');
  expect(name.getAttribute('title')).toBe(name.textContent);
  expect(name.textContent.length).toBeGreaterThan(3);
});
