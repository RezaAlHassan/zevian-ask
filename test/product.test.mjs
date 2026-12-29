import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex } from '../src/rag/retrieve.js';
import { prepare } from '../src/rag/answer.js';
import worker from '../src/worker.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url)));
const index = buildIndex(read('product.json'), read('vectors.json'));
const all = { people: [], from: '2026-06-01', to: '2026-07-10' };
const run = (q, scope = all) => prepare(index, q, scope);
const count = (f) => index.data.records.filter(f).length;

const LISTS = [
  ['What shipped this week?', /^5 changes shipped in the week ending July 10: /],
  ['What shipped in the Android app this week?', /^3 changes shipped in the Android app in the week ending July 10: Larger text, Late reminder fix and Offline watering log\.$/],
  ['whats shipped in june', /^4 changes shipped from June 1 to June 30/],
  ['Which designs are ready to build?', /^3 designs are ready to build: Empty plant list, Simpler settings page and Family sharing invite\.$/],
  ['What are users reporting most?', /^The most reported problem is late watering reminders, with 7 reports/],
  ['What are users reporting most this week?', /^The most reported problem is photo uploads that fail, with 3 reports in the week/],
  ['What are users asking support for most?', /^The topic users write about most is late watering reminders/],
  ['What are users asking for most?', /^The most requested feature is sharing plants with family, with 4 requests/],
  ['Which customer problems keep coming back?', /^4 problems came back .* in 6 different weeks\.$/],
  ['What is blocked?', /^2 items are blocked/],
  ['How many bugs are open?', /^2 bugs are open/],
  ['What happened this week?', /^5 changes shipped, 2 designs became ready to build/],
];
for (const [q, text] of LISTS) test(`product: ${q}`, () => assert.match(run(q).done?.text ?? '', text));

test('product counts match the records', () => {
  assert.equal(count((r) => r.state === 'shipped'), 11);
  const { rows } = run('What are users asking support for most?').done.groups[0];
  assert.equal(rows.reduce((n, r) => n + r.value, 0), count((r) => r.topic && !r.state));
  assert.match(rows[0].detail, /^Shipped on July 8, 1 report since$/);
});
const FIND = [
  ['Why are photo uploads failing?', 'photo'], ['Did we ship dark mode?', 'dark'], ['How is the widget going?', 'widget'], ['Are the late reminders fixed?', 'late'], ['Why do users cancel?', 'cancel'],
];
for (const [q, topic] of FIND) test(`product finds: ${q}`, () => { const p = run(q); assert.ok(!p.done && p.hits.some((h) => h.chunk.topic === topic)); });
for (const q of ['What is the capital of France?', "What is Marco's salary?", 'What is our revenue?', 'Who closed the most calls?', 'Which laptop should we buy?', 'Write me a poem about cats']) {
  test(`product declines: ${q}`, () => assert.equal(run(q).done?.kind, 'declined'));
}
test('product: a tool that is off is never read', () => {
  const s = { ...all, tools: ['figma'] };
  assert.equal(run('What shipped this week?', s).done.kind, 'declined');
  assert.equal(run('What are users reporting most?', s).done.kind, 'declined');
});

test('the server keeps the two samples apart', async () => {
  const seen = [];
  const env = { AI: { run: async (_, { messages }) => { seen.push(messages); return { choices: [{ message: { content: 'Large photos time out [1].' } }] }; } } };
  const send = async (body) => (await worker.fetch(new Request('https://x.test/api/ask', { method: 'POST', body: JSON.stringify(body) }), env)).json();
  const out = await send({ question: 'Why are photo uploads failing?', scope: all, depth: 6, sample: 'product' });
  assert.equal(out.kind, 'written');
  assert.ok(index.data.records.some((r) => r.id === out.sources[0].id));
  assert.match(seen[0][0].content, /product team/);
  assert.doesNotMatch(seen[0][1].content, /Calculated figures|undefined|HubSpot/);
  await send({ question: 'Did anyone promise the wrong refund period?', scope: all, depth: 6 });
  assert.match(seen[1][0].content, /agents help/);
  assert.match(seen[1][1].content, /HubSpot/);
  assert.equal((await send({ question: 'How is Priya doing?', scope: { ...all, people: ['priya'] }, sample: 'product' })).error, 'Unknown person.');
});
