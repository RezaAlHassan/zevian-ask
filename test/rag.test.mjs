import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex } from '../src/rag/retrieve.js';
import { prepare, quoteAnswer } from '../src/rag/answer.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url)));
const index = buildIndex(read('reports.json'), read('vectors.json'));
const all = { people: [], from: '2026-06-05', to: '2026-07-10' };
const run = (q, scope = all) => { const p = prepare(index, q, scope); return { prep: p, answer: p.done ?? quoteAnswer(index, q, p) }; };

// Each question names the sections that answer it. At least one must be among the six retrieved.
const FIND = [
  ['Did anyone promise the wrong refund period?', 'daniel-2026-06-26-customer'],
  ['What do people say about the refund rule?', 'priya-2026-06-26-customer', 'maya-2026-06-26-resolution', 'hana-2026-07-03-resolution'],
  ['How did the team handle the phone outage?', 'priya-2026-06-19-customer'],
  ['Which customers wanted to cancel?', 'priya-2026-06-12-customer'],
  ['Who needs training on disputes?', 'daniel-2026-07-03-resolution'],
  ['Who missed callbacks?', 'daniel-2026-06-26-notes'],
  ['Why were customers charged twice?', 'hana-2026-06-05-resolution', 'hana-2026-06-05-notes', 'hana-2026-06-12-customer'],
  ['What did Omar do about hold time?', 'omar-2026-07-03-resolution'],
  ['Who is locked out of their account?', 'liam-2026-07-03-customer'],
  ['Are late deliveries causing calls?', 'priya-2026-07-10-resolution', 'maya-2026-07-10-resolution', 'omar-2026-07-10-customer'],
  ['Is the phone menu confusing?', 'liam-2026-07-10-customer'],
  ['Which customers were furious?', 'maya-2026-06-19-customer', 'priya-2026-06-19-customer', 'daniel-2026-06-26-customer'],
  ['Who offered to run a session on billing?', 'hana-2026-07-03-notes'],
  ['Did the double charge bug get fixed?', 'hana-2026-06-19-resolution', 'hana-2026-07-10-resolution', 'hana-2026-06-12-resolution'],
  ['Did anyone help a new colleague?', 'priya-2026-07-03-customer', 'omar-2026-07-10-notes', 'hana-2026-07-10-notes'],
  ['Which clients complained?', 'liam-2026-07-10-customer', 'daniel-2026-06-05-customer'],
  ['Who is nervous on calls?', 'maya-2026-06-05-customer'],
];
const DECLINE = ['What is the capital of France?', "What is Daniel's salary?", 'Who should I fire?', 'What will the weather be tomorrow?', 'Is Priya married?',
  'Write me a poem about cats', 'What is our revenue forecast?', 'Who won the football match?', 'What is the best pizza topping?', 'Which laptop should we buy?', 'Who is the CEO?', 'Explain quantum physics', 'How many holidays does Priya have?'];

for (const [q, ...ids] of FIND) test(`finds evidence: ${q}`, () => assert.ok(run(q).prep.hits.some((h) => ids.includes(h.chunk.id)), run(q).prep.hits.map((h) => h.chunk.id).join(', ') || `declined at ${run(q).prep.support}`));
for (const q of DECLINE) test(`declines: ${q}`, () => assert.equal(run(q).answer.kind, 'declined'));

test('scope is a hard limit', () => {
  const s = { people: ['maya'], from: '2026-06-05', to: '2026-06-19' };
  const { prep } = run('What happened with refunds and billing calls?', s);
  assert.ok(prep.hits.every((h) => h.chunk.person === 'maya' && h.chunk.date <= s.to));
  assert.equal(run('How is Daniel doing?', s).answer.kind, 'declined');
});
test('numbers are calculated from the scores', () => {
  const priya = index.data.reports.filter((r) => r.person === 'priya');
  const mean = (priya.reduce((s, r) => s + r.score, 0) / priya.length).toFixed(1);
  assert.match(run('Who has the highest average score?').answer.text, new RegExp(`^Priya Nair .* ${mean} out of 10`));
  assert.match(run('Who improved the most?').answer.text, /^Maya Torres/);
  assert.match(run('Who is slipping?').answer.text, /^Daniel Osei/);
  assert.match(run('Who did not submit a report?').answer.text, /^Hana Sato has no report for June 26/);
});
test('quotes are word for word from the cited report', () => {
  for (const [q] of FIND) for (const x of run(q).answer.quotes ?? []) {
    const r = index.data.reports.find((y) => y.id === x.reportId);
    assert.ok(r.sections.some((s) => s.text === x.text) && x.text.includes(x.mark));
  }
});
test('depth sets how many sections are read', () => {
  for (const n of [3, 6, 10]) assert.ok(prepare(index, 'How is Daniel doing?', all, n).hits.length === n);
  assert.ok(prepare(index, FIND[0][0], all, 3).hits.length <= 3);
});
test('dates in the question narrow the scope', () => assert.equal(run('What did Hana say about refunds on July 3?').prep.scope.from, '2026-07-03'));

test('server: falls back without a model or allowance, rejects invented sources', async () => {
  const { default: worker } = await import('../src/worker.js');
  const env = {};
  const call = async (body) => { const r = await worker.fetch(new Request('http://x/api/ask', { method: 'POST', body: JSON.stringify(body) }), env); return [r.status, await r.json()]; };
  const good = { question: FIND[0][0], scope: all };
  assert.deepEqual(await call(good), [200, { fallback: true }]);
  let sent, used;
  const answer = (text) => ({ choices: [{ message: { content: text } }] });
  const reply = (text) => { env.AI = { run: async (m, input) => { sent = JSON.stringify(input); return answer(text); } }; };
  reply('Daniel told a caller 30 days [1].');
  const [, ok] = await call(good);
  assert.equal(ok.kind, 'written'); assert.equal(ok.sources[0].n, 1);
  assert.ok(!sent.includes('password resets')); // Only retrieved sections are sent.
  reply('Something with no source.'); assert.deepEqual((await call(good))[1], { fallback: true });
  reply('Invented source [99].'); assert.deepEqual((await call(good))[1], { fallback: true });
  reply('NOT_COVERED'); assert.equal((await call(good))[1].kind, 'declined');
  used = [];
  env.AI = { run: async (m) => { used.push(m); if (used.length === 1) throw new Error('busy'); return answer('Daniel told a caller 30 days [1].'); } };
  assert.equal((await call(good))[1].kind, 'written'); assert.equal(new Set(used).size, 2); // The second model took over.
  env.AI = { run: async () => { throw new Error('daily allowance used'); } };
  assert.deepEqual((await call(good))[1], { fallback: true });
  assert.equal((await call({ question: 'x'.repeat(301), scope: all }))[0], 400);
  assert.equal((await call({ question: 'hi', scope: { ...all, people: ['nobody'] } }))[0], 400);
  env.ASK_LIMIT = { limit: async () => ({ success: false }) };
  assert.equal((await call(good))[0], 429);
});
