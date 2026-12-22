import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { workflowStore } from './workflow-store.mjs';
import { seed } from '../lab/v2/model.js';
test('two sessions cannot decide one revision twice or supply an approver identity', () => {
  const dir = mkdtempSync(join(tmpdir(), 'radar-store-')),
    path = join(dir, 'db.sqlite');
  const data = seed();
  data.directory = [
    { id: 'budget-user', name: 'Budget', roles: ['cpo'] },
    { id: 'decision-user', name: 'Executive', roles: ['ceo'] },
  ];
  const a = workflowStore(path, data),
    b = workflowStore(path);
  try {
    const request = {
      type: 'review',
      id: 'j6',
      values: { decision: 'return', reason: 'Needs detail', actor: 'spoofed' },
    };
    const rev = a.snapshot('budget-user').revision;
    assert.throws(() => b.snapshot('ceo'), /Access denied/);
    assert.throws(() => b.run('decision-user', rev, request), /Access denied/);
    assert.equal(a.run('budget-user', rev, request), rev + 1);
    assert.throws(() => b.run('budget-user', rev, request), /Stale/);
    const j = b.snapshot('budget-user').jobs.find((j) => j.id === 'j6');
    assert.equal(j.gate, 'TA Manager');
    assert.equal(j.history.at(-1).actor, 'budget-user');
  } finally {
    a.close();
    b.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
