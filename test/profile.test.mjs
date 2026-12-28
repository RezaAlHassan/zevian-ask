import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex } from '../src/rag/retrieve.js';
import { applyCheck, checkProfile, profileAsked, readDraft } from '../src/rag/profile.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url)));
const index = buildIndex(read('activity.json'), read('vectors.json'));
const saved = read('profiles.json');
const priya = (strengths, summary = 'Priya Nair helps.') => checkProfile(index, 'priya', { summary, strengths });

test('every saved profile passes the checks with all its strengths and records', () => {
  for (const { id } of index.data.people) {
    const p = checkProfile(index, id, saved[id]);
    assert.equal(p.strengths.length, saved[id].strengths.length, id);
    for (const s of saved[id].strengths) assert.equal(p.strengths.find((x) => x.title === s.title).records.length, s.records.length, s.title);
  }
});
test('the measure counts records and weeks', () => {
  const s = checkProfile(index, 'priya', saved.priya).strengths[0];
  assert.deepEqual([s.title, s.records.length, s.weeks], ['Shares what works with the team', 5, [false, true, false, true, true, true]]);
});
test('a strength needs two real records from the same person', () => {
  assert.equal(priya([{ title: 'Helps', records: ['priya-2026-06-02-1'] }]).strengths.length, 0);
  assert.equal(priya([{ title: 'Helps', records: ['priya-2026-06-02-1', 'maya-2026-06-02-1', 'made-up'] }]).strengths.length, 0);
  assert.equal(priya([{ title: 'Helps', records: ['priya-2026-06-02-1', 'priya-2026-06-02-1'] }]).strengths.length, 0);
});
test('scores and invented numbers are refused', () => {
  const two = ['priya-2026-06-02-1', 'priya-2026-06-04-1'];
  assert.equal(priya([{ title: 'Rated top for service', records: two }]).strengths.length, 0);
  assert.equal(priya([], 'Priya Nair scores 9 out of 10.'), null);
  assert.equal(priya([], 'Priya Nair helped 4567 customers.'), null);
});
test('a tool that is off leaves the profile', () => {
  const p = checkProfile(index, 'priya', saved.priya, ['hubspot']);
  assert.equal(p.summary, '');
  assert.ok(p.strengths.every((s) => s.records.length >= 2 && s.records.every((c) => c.tool === 'hubspot')));
});
test('questions about strengths open a profile', () => {
  assert.equal(profileAsked("What are Priya's strengths?", ['priya']), 'priya');
  assert.equal(profileAsked('How is Priya doing?', ['priya']), null);
  assert.equal(profileAsked('Who is good at billing?', []), null);
});
test('server: returns a checked profile, keeps it, and falls back on a bad one', async () => {
  const { default: worker } = await import('../src/worker.js');
  const get = async (person, env) => { const r = await worker.fetch(new Request(`http://x/api/profile?person=${person}`), env); return [r.status, await r.json()]; };
  let calls = 0;
  const env = (...texts) => ({ AI: { run: async () => ({ choices: [{ message: { content: texts[Math.min(calls++, texts.length - 1)] } }] }) } });
  assert.equal((await get('nobody', env('')))[0], 400);
  assert.deepEqual((await get('priya', {}))[1], { fallback: true });
  assert.equal((await get('priya', env('not json')))[1].fallback, true);
  const good = '```json\n{"summary":"Priya Nair keeps customers.","strengths":[{"title":"Keeps customers","records":[4,5]}]}\n```';
  const no = '{"summary":false,"strengths":[{"shows":[4,5]}]}';
  calls = 0; assert.equal((await get('priya', env(good, no, good, no)))[1].fallback, true); assert.equal(calls, 4);
  calls = 0; const [, out] = await get('priya', env(good, '{"summary":true,"strengths":[{"shows":[4,5],"against":[]}]}'));
  assert.deepEqual(out.draft.strengths[0].records, ['priya-2026-06-10-1', 'priya-2026-06-11-1']);
  calls = 0; await get('priya', env(good)); assert.equal(calls, 0);
});
test('readDraft survives a broken reply', () => { assert.equal(readDraft('{"summary":1}', []), null); });
test('the second reading removes weak records and contradicted strengths', () => {
  const records = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id })), draft = { summary: 'x', strengths: [{ title: 'One', records: ['a', 'b', 'c'] }, { title: 'Two', records: ['d', 'e'] }] };
  const run = (o) => applyCheck(draft, JSON.stringify(o), records)?.strengths;
  assert.deepEqual(run({ summary: true, strengths: [{ shows: [1, 2], against: [3] }, { shows: [4, 5], against: [1, 2] }] }), [{ title: 'One', records: ['a', 'b'] }]);
  assert.equal(run({ summary: true, strengths: [] }), undefined);
  assert.equal(applyCheck(draft, 'nope', records), null);
});
test('server: visitors from app.zevian.co have their own limit and share a larger one', async () => {
  const { default: worker } = await import('../src/worker.js');
  const keys = [];
  const env = (app) => ({ AI: {}, ASK_LIMIT: { limit: async ({ key }) => { keys.push(key); return { success: true }; } }, APP_LIMIT: { limit: async () => ({ success: app }) } });
  const ask = async (headers, app) => (await worker.fetch(new Request('http://x/api/profile?person=omar', { headers }), env(app))).status;
  assert.equal(await ask({ 'x-nf-client-connection-ip': '1.1.1.1', 'cf-connecting-ip': '2.2.2.2' }, false), 429);
  assert.notEqual(await ask({ 'cf-connecting-ip': '2.2.2.2' }, false), 429);
  assert.deepEqual(keys, ['1.1.1.1', '2.2.2.2']);
});
