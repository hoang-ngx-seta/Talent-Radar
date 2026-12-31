import test from 'node:test';
import assert from 'node:assert/strict';
import { workflowStore } from './workflow-store.mjs';
import { seed, date, offerDecision } from '../lab/v2/model.js';
import { prepareInterview } from '../lab/offerFixture.js';
import { notificationTasks } from './recruitment-worker.mjs';
function example() {
  const db = seed(),
    c = db.candidates[2];
  db.directory = [
    { name: 'Linh Pham', id: 'r', roles: ['recruiter'] },
    { name: 'Admin', id: 'admin', roles: ['super_admin'] },
  ];
  db.jobs[2].owner = c.owner = 'Linh Pham';
  db.candidates = [c];
  c.consent = 'Granted';
  c.rights = { contact: true, application: true };
  db.rules.notifications = { follow: { teams: 'immediate', email: 'digest', offsets: [0, 2] } };
  c.followUp = { day: date(-5) };
  return { db, c };
}
test('NT3 persists Teams retries at 1, 5, 15 minutes, alerts admin and never duplicates email', async () => {
  const { db } = example(),
    store = workflowStore(':memory:', db);
  const calls = [],
    start = Date.now();
  const notify = async (m) => {
    calls.push(m.channel);
    assert.equal(m.to, 'r');
    assert.ok(!JSON.stringify(m).includes('salary'));
    return { ok: m.channel === 'email' };
  };
  try {
    for (const min of [0, 0, 1, 2, 4, 5, 14, 15, 16])
      await store.worker.tick({ notify }, { now: start + min * 60000, digest: min === 2 });
    assert.deepEqual(calls, ['teams', 'teams', 'email', 'teams', 'teams']);
    assert.equal(store.worker.failures('admin')[0].attempts, 4);
    assert.throws(() => store.worker.failures('r'));
  } finally {
    store.close();
  }
});
test('NT3 recomputes current recipients and excludes disabled channels, closed work and old owner', () => {
  const { db, c } = example();
  const tasks = () => notificationTasks(db, Date.now()).map((x) => x.to);
  assert.deepEqual(tasks(), ['r', 'r']);
  db.rules.notifications.follow.teams = 'off';
  assert.deepEqual(tasks(), ['r']);
  c.followUp.done = true;
  assert.deepEqual(tasks(), []);
  delete c.followUp.done;
  db.directory.push({ name: 'Mai Tran', id: 'new', roles: ['recruiter'] });
  c.owner = 'Mai Tran';
  assert.deepEqual(tasks(), ['new']);
  db.directory.at(-1).disabled = true;
  assert.deepEqual(tasks(), []);
});
test('JN2 resolves only HR-verified identity, then links once without creating another worker', async () => {
  const { db, c } = example();
  c.stage = 'Hired';
  c.onboarding = {
    status: 'Completed',
    completed: date(),
    workVerity: { status: 'Verify identity' },
  };
  db.directory.push({ id: 'tam', name: 'TAM', roles: ['ta_manager'] });
  const store = workflowStore(':memory:', db);
  const current = () => store.snapshot('tam').candidates[0].onboarding.workVerity;
  try {
    await store.worker.tick({
      workVerity: async ({ key }) => ({ key, reference: 'no', workerId: 'x', decision: 'same' }),
    });
    assert.equal(current().status, 'Verify identity');
    const calls = [];
    const workVerity = async ({ key, operation, workerId }) => {
      calls.push(operation);
      if (operation === 'identityStatus')
        return { key, hrDecisionBy: 'hr', decision: 'same', workerId: 'x', reference: 'HR-1' };
      assert.equal(workerId, 'x');
      return { key, reference: 'WV-2', workerId, status: 'linked' };
    };
    for (let i = 0; i < 3; i++) await store.worker.tick({ workVerity });
    assert.deepEqual(calls, ['identityStatus', 'handoff']);
    assert.equal(current().status, 'Linked');
    assert.equal(store.snapshot('tam').revision, 2);
  } finally {
    store.close();
  }
});
test('OF3 ignores stale delivery evidence and reconciles the exact dispatch once', async () => {
  const db = seed(),
    c = db.candidates[2];
  db.directory = [{ name: 'TAM', id: 'tam', roles: ['ta_manager'] }];
  prepareInterview(db, c.id);
  offerDecision(
    db,
    c.id,
    'Draft',
    { salary: 1900, expires: date(2), start: date(3) },
    'TA Manager',
  );
  offerDecision(db, c.id, 'Approved', { actor: 'cpo' }, 'CPO');
  for (const state of ['Reserve', 'Unknown'])
    offerDecision(db, c.id, state, { version: 1, reference: 'ref' }, 'Recruiter');
  const store = workflowStore(':memory:', db);
  try {
    await store.worker.tick({
      offerStatus: async (q) => ({ ...q, version: 2, state: 'Delivered', proof: 'wrong' }),
    });
    assert.equal(store.snapshot('tam').revision, 0);
    const offerStatus = async (q) => ({ ...q, state: 'Delivered', proof: 'letter-1' });
    await Promise.all([store.worker.tick({ offerStatus }), store.worker.tick({ offerStatus })]);
    const snap = store.snapshot('tam');
    assert.equal(snap.revision, 1);
    assert.equal(snap.candidates.find((x) => x.id === c.id).offer.state, 'Sent');
  } finally {
    store.close();
  }
});
test('JN2 provider error preserves Joined and a later retry uses the same key', async () => {
  const { db, c } = example();
  c.stage = 'Hired';
  c.onboarding = { status: 'Completed', completed: date(), workVerity: { status: 'Pending' } };
  db.directory.push({ id: 'tam', name: 'TAM', roles: ['ta_manager'] });
  const store = workflowStore(':memory:', db);
  const sent = [];
  try {
    const workVerity = async ({ key }) => {
      sent.push(key);
      if (sent.length === 1) throw Error('unavailable');
      return { key, reference: 'WV-3', workerId: 'new', status: 'linked' };
    };
    assert.deepEqual(await store.worker.tick({ workVerity }), [
      { id: c.id, provider: 'workVerity' },
    ]);
    assert.equal(store.snapshot('tam').revision, 0);
    assert.equal(store.snapshot('tam').candidates[0].onboarding.status, 'Completed');
    await store.worker.tick({ workVerity });
    assert.equal(sent[0], sent[1]);
    assert.equal(store.snapshot('tam').revision, 1);
  } finally {
    store.close();
  }
});
