import React from 'react';
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { App } from './v2/main.jsx';
import { skillSupply } from './v2/Skills.jsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const person = (level, soon, skill = 'Go') => ({ skills: [skill], levels: { [skill]: level }, soon });
const job = (extra) => ({ gate: 'Approved', qty: 2, filled: 0, skills: ['Go'], minimum: {}, ...extra });

it('compares people who are free and good enough with open seats', () => {
  const [go] = skillSupply(
    [person(5, true), person(2, true), person(4, false)],
    [job({ minimum: { Go: 3 } })],
  );
  expect(go).toMatchObject({ have: 3, strong: 2, ready: 1, need: 2, short: 1, spare: 0 });
});

it('lists a skill nobody has, ignores filled seats and counts pending requests against spare people', () => {
  const rows = skillSupply(
    [person(4, true)],
    [job({ filled: 2 }), job({ skills: ['Rust'], qty: 1 }), job({ gate: 'CPO' })],
  );
  expect(rows[0]).toMatchObject({ skill: 'Rust', have: 0, need: 1, short: 1 });
  expect(rows[1]).toMatchObject({ skill: 'Go', need: 0, pending: 2, spare: 0 });
});

const visit = (role, lang = 'vi') => {
  history.replaceState({}, '', '/skills?lang=' + lang + '&role=' + role);
  return render(<App />).container;
};

it('opens the people behind a skill, strongest first', () => {
  const v = visit('cpo');
  expect(v.querySelector('.skillGroups').textContent).toContain('Đang thiếu');
  const button = [...v.querySelectorAll('.skillTable .link')].find((b) => b.textContent === 'AWS');
  fireEvent.click(button);
  const levels = [...v.querySelectorAll('.skillPeople [data-on]')].map((e) => +e.dataset.level);
  expect(levels.length).toBeGreaterThan(1);
  expect(levels).toEqual([...levels].sort((a, b) => b - a));
});
