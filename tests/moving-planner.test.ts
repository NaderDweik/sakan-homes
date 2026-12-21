import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, checkMovingDay, cleanMoving, daysBetween, planFor, TASK_OFFSETS } from '../src/features/moving-planner/logic';

test('dates count back across month and year ends without time zone drift', () => {
  assert.equal(addDays('2027-03-01', -60), '2026-12-31');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-06-10', -30), '2026-05-11');
});

test('addDays refuses input that is not a date', () => {
  assert.equal(addDays('31/12/2027', -1), null);
  assert.equal(addDays('', 3), null);
});

test('daysBetween is signed and whole', () => {
  assert.equal(daysBetween('2027-01-01', '2027-01-31'), 30);
  assert.equal(daysBetween('2027-01-31', '2027-01-01'), -30);
  assert.equal(daysBetween('2027-01-01', '2027-01-01'), 0);
  assert.equal(daysBetween('2027-01-01', 'nope'), 0);
});

test('a moving day must be a real date, today or later, and within two years', () => {
  const today = '2026-12-15';
  assert.deepEqual(checkMovingDay('', today), { ok: false, error: 'required' });
  assert.deepEqual(checkMovingDay('2027-02-30', today), { ok: false, error: 'format' });
  assert.deepEqual(checkMovingDay('15-01-2027', today), { ok: false, error: 'format' });
  assert.deepEqual(checkMovingDay('2026-12-14', today), { ok: false, error: 'past' });
  assert.deepEqual(checkMovingDay('2026-12-15', today), { ok: true, value: '2026-12-15' });
  assert.deepEqual(checkMovingDay('2030-01-01', today), { ok: false, error: 'far' });
});

test('tasks are counted back from moving day and listed earliest first', () => {
  const plan = planFor('2027-03-01', '2026-12-15', []);
  assert.equal(plan.length, TASK_OFFSETS.length);
  const dues = plan.map((p) => p.due);
  assert.deepEqual([...dues].sort(), dues);
  assert.equal(plan[0].id, 'quotes');
  assert.equal(plan[0].due, '2026-12-31');
  const meters = plan.find((p) => p.id === 'meters');
  assert.equal(meters?.due, '2027-03-01');
  const deposit = plan.find((p) => p.id === 'deposit');
  assert.equal(deposit?.due, '2027-03-31');
});

test('a task is passed when its date is gone and not ticked, due on the day, upcoming otherwise', () => {
  const plan = planFor('2026-12-20', '2026-12-15', ['quotes']);
  const byId = Object.fromEntries(plan.map((p) => [p.id, p]));
  assert.equal(byId.quotes.state, 'passed');
  assert.equal(byId.quotes.done, true);
  assert.equal(byId.notice.state, 'passed');
  assert.equal(byId.fridge.state, 'upcoming');
  const today = planFor('2026-12-20', '2026-12-19', []).find((p) => p.id === 'fridge');
  assert.equal(today?.state, 'due');
});

test('saved data keeps a real date and known task ids only', () => {
  assert.equal(cleanMoving(null), null);
  assert.equal(cleanMoving({ day: 'soon', done: [] }), null);
  assert.equal(cleanMoving({ day: '2027-02-30', done: [] }), null);
  const kept = cleanMoving({ day: '2027-03-01', done: ['quotes', 'quotes', 'hack', 7, 'deposit'] });
  assert.deepEqual(kept, { day: '2027-03-01', done: ['quotes', 'deposit'] });
  assert.deepEqual(cleanMoving({ day: '2027-03-01' }), { day: '2027-03-01', done: [] });
});
