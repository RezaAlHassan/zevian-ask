import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex } from '../src/rag/retrieve.js';
import { digest } from '../src/rag/digest.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url)));
const index = buildIndex(read('activity.json'), read('vectors.json'));
const saved = read('digest.json'), all = index.data.tools.map((t) => t.id);

test('counts the week, compares it and keeps every saved topic', () => {
  const d = digest(index, saved, all);
  assert.equal(d.figures[0].value, 454); assert.equal(d.figures[0].note, 'of 558');
  assert.match(d.figures[0].last, /^440 of 551 /);
  assert.deepEqual(d.up.map((x) => x.person), ['maya', 'hana']);
  assert.deepEqual([d.changed, d.stuck].map((l) => l.map((t) => t.records.length)), [[5, 2], [2, 2]]);
});
test('attention follows the fixed rules', () => {
  const [x, ...rest] = digest(index, saved, all).attention;
  assert.equal(rest.length, 0); assert.equal(x.person, 'daniel');
  assert.match(x.text, /^Missed 5 of 11 call backs\. This is week \d in a row/);
});
test('tools that are off leave the digest, and other weeks get no saved topics', () => {
  const d = digest(index, saved, ['gmail']);
  assert.deepEqual([d.figures, d.up, d.attention, d.stuck].map((l) => l.length), [0, 0, 0, 0]);
  assert.equal(digest(index, saved, all, '2026-07-03').stuck.length, 0);
  assert.equal(digest(index, saved, all, '2026-06-05').up.length, 0);
});
