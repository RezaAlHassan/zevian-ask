import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex } from '../src/rag/retrieve.js';
import { prepare, quoteAnswer } from '../src/rag/answer.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url)));
const index = buildIndex(read('activity.json'), read('vectors.json'));
const all = { people: [], from: '2026-06-01', to: '2026-07-10' };
const run = (q, scope = all) => { const p = prepare(index, q, scope); return { prep: p, answer: p.done ?? quoteAnswer(index, q, p) }; };

// Each question names the records that answer it. At least one must be among the six retrieved.
const FIND = [
  ['Did anyone promise the wrong refund period?', 'daniel-2026-06-24-1', 'hana-2026-07-01-1'],
  ['What do people say about the refund rule?', 'priya-2026-06-23-1', 'priya-2026-06-25-1', 'maya-2026-06-24-1'],
  ['How did the team handle the phone outage?', 'priya-2026-06-17-1', 'priya-2026-06-18-1', 'omar-2026-06-17-1'],
  ['Which customers wanted to cancel?', 'priya-2026-06-10-1', 'priya-2026-06-11-1'],
  ['Who needs training on disputes?', 'daniel-2026-07-02-1'],
  ['Why were customers charged twice?', 'hana-2026-06-02-1', 'hana-2026-06-10-1', 'hana-2026-06-11-1'],
  ['What did Omar do about hold time?', 'omar-2026-07-01-1', 'omar-2026-06-08-1'],
  ['Who is locked out of their account?', 'liam-2026-07-01-1', 'liam-2026-07-02-1'],
  ['Are late deliveries causing calls?', 'omar-2026-07-08-1', 'priya-2026-07-02-1', 'maya-2026-07-08-1'],
  ['Is the phone menu confusing?', 'liam-2026-07-07-1'],
  ['Which customers were furious?', 'maya-2026-06-17-1', 'maya-2026-06-18-1', 'omar-2026-06-04-1', 'priya-2026-06-17-1'],
  ['Who offered to run a session on billing?', 'hana-2026-07-03-1'],
  ['Did the double charge bug get fixed?', 'hana-2026-06-18-1', 'hana-2026-07-10-1'],
  ['Did anyone help a new colleague?', 'omar-2026-07-09-1', 'priya-2026-06-30-1'],
  ['Which clients complained?', 'liam-2026-07-07-1', 'daniel-2026-06-03-1'],
  ['Who is nervous on calls?', 'maya-2026-06-04-1'],
  ['What happened with Greta Lund?', 'priya-2026-06-02-1', 'priya-2026-07-07-1'],
  ['Why did Daniel miss call backs?', 'daniel-2026-06-26-1', 'daniel-2026-07-08-1'],
];
const DECLINE = ['What is the capital of France?', "What is Daniel's salary?", 'Who should I fire?', 'What will the weather be tomorrow?', 'Is Priya married?',
  'Write me a poem about cats', 'What is our revenue forecast?', 'Who won the football match?', 'What is the best pizza topping?', 'Which laptop should we buy?', 'Who is the CEO?', 'Explain quantum physics', 'How many holidays does Priya have?', 'Who has the highest average score?'];

for (const [q, ...ids] of FIND) test(`finds evidence: ${q}`, () => assert.ok(run(q).prep.hits.some((h) => ids.includes(h.chunk.id)), run(q).prep.hits.map((h) => h.chunk.id).join(', ') || `declined at ${run(q).prep.support}`));
for (const q of DECLINE) test(`declines: ${q}`, () => assert.equal(run(q).answer.kind, 'declined', run(q).answer.text));

test('scope is a hard limit', () => {
  const s = { people: ['maya'], from: '2026-06-01', to: '2026-06-19' };
  const { prep } = run('What happened with refunds and angry customers?', s);
  assert.ok(prep.hits.every((h) => h.chunk.person === 'maya' && h.chunk.date <= s.to));
  assert.equal(run('How is Daniel doing?', s).answer.kind, 'declined');
});
test('a tool that is off is never read', () => {
  const s = { ...all, tools: ['gmail', 'calendar'] };
  for (const [q] of FIND) assert.ok(run(q, s).prep.hits.every((h) => h.chunk.tool !== 'hubspot'));
  assert.match(run('Who closed the most calls?', s).answer.text, /HubSpot is turned off/);
  assert.equal(run('Who closed the most calls?', { ...all, tools: [] }).answer.kind, 'declined');
});
test('figures are added up from the daily activity', () => {
  const sum = (id, key) => index.data.days.filter((d) => d.person === id).reduce((n, d) => n + d[key], 0);
  assert.match(run('Who closed the most calls?').answer.text, new RegExp(`^Priya Nair .*: ${sum('priya', 'closed')}\\.`));
  assert.match(run('Who improved the most?').answer.text, /^Maya Torres's close rate rose the most, from 54.3% .* to 79.3%/);
  assert.match(run('Who is slipping?').answer.text, /^Daniel Osei's close rate fell/);
  assert.match(run('Who missed call backs?').answer.text, new RegExp(`Daniel Osei missed the most, with ${sum('daniel', 'due') - sum('daniel', 'made')}`));
  assert.match(run('How many calls did Maya close last week?').answer.text, /63 \(of 84 calls\)/);
  assert.match(run("What is Daniel's close rate in the latest week?").answer.text, /60% \(54 of 90\)/);
});
test('a topic in the question is never ignored in a count', () => {
  for (const q of ['How many calls were about refunds?', 'Who closed the most billing calls?']) assert.notEqual(run(q).answer.kind, 'numbers');
});
test('no score is stored or shown', () => {
  assert.ok(!/scor/i.test(readFileSync(new URL('../public/data/activity.json', import.meta.url), 'utf8')));
  for (const [q] of FIND) assert.ok(!/scor/i.test(JSON.stringify(run(q).answer)));
});
test('quotes are word for word from the cited record', () => {
  for (const [q] of FIND) for (const x of run(q).answer.quotes ?? []) {
    assert.ok(index.data.records.some((r) => r.id === x.id && r.text === x.text) && x.text.includes(x.mark));
  }
});
test('a drop is explained with signs of trouble', () => {
  const { prep, answer } = run("Why is Daniel's close rate dropping?");
  assert.ok(prep.hits.every((h) => h.chunk.person === 'daniel') && /transferred|unsure|training|hold/i.test(answer.quotes[0].text), answer.quotes.map((q) => q.text).join('\n'));
});
test('depth sets how many records are read', () => {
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
  assert.ok(!sent.includes('Password reset')); // Only retrieved records are sent.
  reply('Told 30 days [1]. A total [Calculated figures].'); assert.equal((await call(good))[1].text, 'Told 30 days [1]. A total.');
  reply('Something with no source.'); assert.deepEqual((await call(good))[1], { fallback: true });
  reply('Invented source [99].'); assert.deepEqual((await call(good))[1], { fallback: true });
  reply('Daniel told 4567 callers 30 days [1].'); assert.deepEqual((await call(good))[1], { fallback: true }); // 4567 is invented.
  assert.match(sent, /Agent: Daniel Osei\. Customer: Carla Voss\./);
  await call({ question: 'Who needs training on disputes?', scope: all }); assert.match(sent, /21 billing calls in the week ending July 3/);
  reply('NOT_COVERED'); assert.equal((await call(good))[1].kind, 'declined');
  assert.deepEqual((await call({ question: "Why is Daniel's close rate dropping?", scope: all }))[1], { fallback: true });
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
