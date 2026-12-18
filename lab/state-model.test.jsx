import { render, screen } from '@testing-library/react';
import React from 'react';
import { expect, it } from 'vitest';
import { language } from './v2/i18n.js';
import { App } from './v2/main.jsx';
import { allStages, seed, stageKey, stages, titleStatus, upgrade } from './v2/model.js';

it('keeps Talent Pool out of the stage list and marks pool records instead', () => {
  expect(stages).toEqual(['Attached', 'Screening', 'Interview', 'Offer', 'Hired']);
  expect(allStages).toEqual([...stages, 'Paused', 'Rejected', 'Withdrawn', 'OfferDeclined']);
  const db = seed();
  expect(db.candidates.some((c) => c.stage === 'Pool' || c.stage === 'New')).toBe(false);
  expect(db.candidates.filter((c) => c.pool).every((c) => c.stage === undefined)).toBe(true);
});

it('migrates older saved data to the new codes', () => {
  const db = seed();
  db.candidates.push(
    { id: 'o1', job: 'j0', stage: 'New', events: [], status: 'scheduled' },
    { id: 'o2', job: 'j0', stage: 'Pool', events: [] },
    { id: 'o3', job: 'j0', stage: 'Screening', paused: 'j1', events: [] },
    { id: 'o4', job: 'j0', stage: 'Rejected', offer: { state: 'Declined' }, events: [] },
    { id: 'o5', job: 'j0', stage: 'Rejected', onboarding: { status: 'Withdrawn' }, events: [] },
    { id: 'o6', job: 'j0', stage: 'Interview', meeting: '2026-01-01T10:00', status: 'no_show', events: [] },
  );
  db.moves.push({ id: 'm1', state: 'Rejected', events: [] });
  upgrade(db);
  const by = (id) => db.candidates.find((c) => c.id === id);
  expect(by('o1')).toMatchObject({ stage: 'Attached', status: 'Scheduled' });
  expect(by('o2').pool).toBe(true);
  expect(by('o2').stage).toBeUndefined();
  expect(by('o3')).toMatchObject({ stage: 'Paused', pausedFrom: 'Screening', pausedBy: 'j1' });
  expect(by('o3').paused).toBeUndefined();
  expect(by('o4').stage).toBe('OfferDeclined');
  expect(by('o5').stage).toBe('Withdrawn');
  expect(by('o6').status).toBe('NoShow');
  expect(db.moves.find((m) => m.id === 'm1').state).toBe('Declined');
  expect(titleStatus('cancelled')).toBe('Cancelled');
});

it('shows the interview round as V1 to V3', () => {
  expect(stageKey({ stage: 'Interview' })).toBe('Interview V1');
  expect(stageKey({ stage: 'Interview', previousMeetings: [{}] })).toBe('Interview V2');
  expect(stageKey({ stage: 'Interview', previousMeetings: [{}, {}, {}] })).toBe('Interview V3');
  expect(stageKey({ pool: true })).toBe('Talent Pool');
  const vi = language('vi').tr,
    en = language('en').tr;
  expect(vi('Interview V2')).toBe('Phỏng vấn vòng 2');
  expect(vi('Attached')).toBe('Đã gắn vị trí');
  expect(vi('OfferDeclined')).toBe('Từ chối offer');
  expect(vi('Withdrawn')).toBe('Ứng viên rút hồ sơ');
  expect(vi('Rejected')).toBe('Đã loại');
  expect(en('OfferDeclined')).toBe('Offer declined');
  expect(en('NoShow')).toBe('No show');
});

it('lists interview rounds in the candidate status filter and names the progress column', () => {
  history.replaceState({}, '', '/candidates?' + new URLSearchParams({ role: 'ta_manager', lang: 'vi' }));
  const view = render(<App />);
  const options = [...screen.getByLabelText('Trạng thái').querySelectorAll('option')].map((o) => o.value);
  expect(options).toEqual(expect.arrayContaining(['Attached', 'Interview V1', 'Paused', 'OfferDeclined']));
  expect(options).not.toContain('Pool');
  expect(options).not.toContain('Interview');
  view.unmount();
  history.replaceState({}, '', '/demand?' + new URLSearchParams({ role: 'ta_manager', lang: 'vi' }));
  const demand = render(<App />);
  expect(demand.container.textContent).not.toMatch(/Đã tuyển \/ Cần|Đã có người \/ Được duyệt/);
  expect(screen.getAllByText('Tiến độ').length).toBeGreaterThan(0);
  demand.unmount();
});

import { split as splitSkills } from './v2/model.js';
it('treats skills that differ only by letter case as one', () => {
  expect(splitSkills('Go, go, AWS, aws , React')).toEqual(['Go', 'AWS', 'React']);
});
