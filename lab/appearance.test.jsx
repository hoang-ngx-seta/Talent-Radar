import { afterEach, expect, it } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Appearance } from './v2/Appearance.jsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it('switches color and font separately and remembers both', () => {
  render(<Appearance lang="en" />);
  const root = document.documentElement;
  fireEvent.click(screen.getByRole('radio', { name: 'Color scheme A' }));
  expect(root.dataset.color).toBe('a');
  expect(root.dataset.font).toBe('geist');
  fireEvent.change(screen.getByRole('combobox', { name: 'Font' }), { target: { value: 'inter' } });
  expect(root.dataset.color).toBe('a');
  expect(root.dataset.font).toBe('inter');
  expect(localStorage.getItem('talent-radar-color')).toBe('a');
  expect(localStorage.getItem('talent-radar-font')).toBe('inter');
});

it('every color scheme defines the same tokens', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const folder = 'lab/v2/schemes';
  const names = readdirSync(folder).map((file) =>
    [...readFileSync(`${folder}/${file}`, 'utf8').matchAll(/^\s+(--[\w-]+):/gm)].map((m) => m[1]),
  );
  expect(names.length).toBeGreaterThan(1);
  for (const scheme of names) expect(scheme).toEqual(names[0]);
});

it('closes the color menu on a click elsewhere', () => {
  const { container } = render(<Appearance lang="en" />);
  const menu = container.querySelector('details');
  menu.open = true;
  fireEvent.pointerDown(document.body);
  expect(menu.open).toBe(false);
});
