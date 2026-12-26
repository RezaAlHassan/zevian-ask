import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex } from '../src/rag/retrieve.js';
import { prepare } from '../src/rag/answer.js';
import { MEASURES, targetSection, targetTurn } from '../src/rag/targets.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url)));
const index = buildIndex(read('reports.json'), read('vectors.json'));
const all = { people: [], from: '2026-06-05', to: '2026-07-10' };
const turn = (q, saved = [], scope = all) => targetTurn(index, q, scope, saved);
const team = (measure, value) => [{ measure, value, person: null }];

const SET = [
  ['Each rep should close 75 calls a week', team('closed', 75)],
  ['50 calls a week for each rep', team('closed', 50)],
  ['Set a target of 90% call backs', team('callbackRate', 90)],
  ['Can you set a weekly target of 80 calls?', team('closed', 80)],
  ['Everyone must resolve 80 percent of calls', team('closeRate', 80)],
  ['The team should handle 90 calls a week', team('handled', 90)],
  ['Target score of 8', team('score', 8)],
  ['Set targets: 75 calls and 90% of call backs a week', [...team('closed', 75), ...team('callbackRate', 90)]],
  ['Daniel and Maya should close 60 calls a week', [{ measure: 'closed', value: 60, person: 'daniel' }, { measure: 'closed', value: 60, person: 'maya' }]],
  ['Set a target of 80 calls for everyone and 60 for Maya', [...team('closed', 80), { measure: 'closed', value: 60, person: 'maya' }]],
  ['From July 3 each rep should close 70 calls a week', team('closed', 70)],
];
const byKey = (list) => [...list].map((t) => `${t.measure} ${t.value} ${t.person}`).sort();
for (const [q, want] of SET) test(`sets: ${q}`, () => assert.deepEqual(byKey(turn(q).targets), byKey(want)));

for (const q of ['Who missed callbacks?', 'Why is Daniel behind target?', 'How many calls did Priya close?', 'Did the double charge bug get fixed?', 'How is Maya doing?', 'Daniel closed 54 of 90 calls'])
  test(`leaves to search: ${q}`, () => assert.equal(turn(q, team('closed', 75)), null));

test('compares the exact figure in each report', () => {
  const { answer } = turn('Who is behind target?', team('closed', 75));
  assert.deepEqual(answer.groups[0].rows.map((r) => [r.person, r.value, r.met]),
    [['daniel', 54, false], ['maya', 69, false], ['liam', 76, true], ['omar', 79, true], ['hana', 84, true], ['priya', 92, true]]);
  assert.match(answer.text, /Daniel Osei \(54\) and Maya Torres \(69\) are behind target/);
});
test('every figure appears in its own report', () => {
  let stated = 0;
  for (const r of index.data.reports) for (const id of ['closed', 'callbacks']) {
    const f = MEASURES[id].read(r);
    if (f) { stated++; assert.ok(r.sections.some((s) => s.text.includes(String(f.value)))); }
  }
  assert.equal(stated, 33 + 9);
});
test('a missing figure is reported as missing, never as zero', () => {
  const { answer } = turn('Who is behind target on June 19?', team('closed', 75));
  const priya = answer.groups[0].rows.find((r) => r.person === 'priya'); // Wrote about email cases that week.
  assert.equal(priya.met, null); assert.match(answer.text, /No figure from .*Priya Nair/);
});
test('replaces, keeps personal targets apart, and removes', () => {
  const personal = turn('Maya should close 60 calls a week', team('closed', 75));
  assert.equal(personal.targets.length, 2);
  assert.deepEqual(personal.answer.groups[0].rows.map((r) => r.person), ['maya']);
  assert.ok(turn('Who is behind target?', personal.targets).answer.groups[0].rows.find((r) => r.person === 'maya').met);
  assert.deepEqual(turn('Each rep should close 80 calls a week', personal.targets).targets, team('closed', 80));
  assert.deepEqual(turn('Change the target to 70', team('closed', 75)).targets, team('closed', 70));
  assert.deepEqual(turn('Remove all targets', personal.targets).targets, []);
});
test('refuses what the reports cannot measure', () => {
  for (const q of ['Set a target of 5 sales a week', 'Set a target of 0 calls', 'Set a target of 120% of calls', 'Set a target under 50 calls'])
    assert.deepEqual(turn(q).targets, []);
  assert.match(turn('Who is behind target?').answer.text, /no targets yet/);
});
test('explains why someone is behind', () => {
  const q = 'Why is Daniel behind target?', criterion = targetSection(q, team('closed', 75));
  const prep = prepare(index, q, { ...all, criterion });
  assert.ok(prep.hits.length && prep.hits.every((h) => h.chunk.person === 'daniel' && h.chunk.criterion === 'resolution'));
});
