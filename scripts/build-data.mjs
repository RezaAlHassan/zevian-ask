// Turns the sample activity into the file the app loads, and picks the word vectors it needs.
// Usage: node scripts/build-data.mjs /path/to/wink-embeddings-sg-100d.json
import { readFileSync, writeFileSync } from 'node:fs';
import { org, people, tools, weeks, figures, records } from './activity.source.mjs';
import * as product from './product.source.mjs';
import { words } from '../src/rag/text.js';

const TOOL = { call: 'hubspot', note: 'hubspot', email: 'gmail', meeting: 'calendar' };
const day = (friday, back) => new Date(Date.parse(friday) - back * 864e5).toISOString().slice(0, 10);
const part = (total, i) => Math.floor((total * (i + 1)) / 5) - Math.floor((total * i) / 5);
const days = people.flatMap((p) => weeks.flatMap((friday, w) => {
  const f = figures[p.id][w];
  return f ? [0, 1, 2, 3, 4].map((i) => { const [calls, closed, due, made] = f.map((n) => part(n, i)); return { person: p.id, date: day(friday, 4 - i), calls, closed, due, made }; }) : [];
}));
if (days.some((d) => d.closed > d.calls)) throw new Error('A day has more closed calls than calls.');
const seen = {};
const out = records.map(([person, date, kind, contact, text]) => {
  const key = `${person}-${date}`;
  seen[key] = (seen[key] ?? 0) + 1;
  return { id: `${key}-${seen[key]}`, person, date, tool: TOOL[kind], kind, contact, text };
});
writeFileSync(new URL('../public/data/activity.json', import.meta.url), JSON.stringify({ org, people, tools, weeks, days, records: out }));

// The product team sample holds records only. Status and topic let the app list and count them.
const PRODUCT_TOOL = { release: 'github', 'pull request': 'github', issue: 'github', design: 'figma', review: 'play', email: 'gmail', meeting: 'calendar' };
const times = {};
const made = product.records.map(([person, date, kind, contact, text, more]) => {
  const key = `${person}-${date}`;
  times[key] = (times[key] ?? 0) + 1;
  return { id: `${key}-${times[key]}`, person, date, tool: PRODUCT_TOOL[kind], kind, contact, text, ...more };
});
writeFileSync(new URL('../public/data/product.json', import.meta.url), JSON.stringify({ sample: 'product', org: product.org, people: product.people, tools: product.tools,
  topics: product.topics, weeks: product.weeks, start: day(product.weeks[0], 4), days: [], records: made }));

const src = process.argv[2];
if (!src) { console.log('Activity written. Pass the vector file to rebuild vectors.json too.'); process.exit(); }
const emb = JSON.parse(readFileSync(src, 'utf8'));
const KEEP = 14000; // most common English words, plus every word in the records
const need = new Set([...records, ...product.records].flatMap((r) => words(r[4])));
const vocab = emb.words.filter((w, i) => /^[a-z]+$/.test(w) && (i < KEEP || need.has(w)));
const dims = emb.dimensions;
const bytes = new Int8Array(vocab.length * dims);
vocab.forEach((w, r) => {
  const v = emb.vectors[w].slice(0, dims);
  const norm = Math.hypot(...v) || 1;
  // Unit length first, then scaled so the largest value fits in one byte.
  v.forEach((x, c) => { bytes[r * dims + c] = Math.max(-127, Math.min(127, Math.round((x / norm) * 254))); });
});
writeFileSync(new URL('../public/data/vectors.json', import.meta.url), JSON.stringify({
  source: 'wink-embeddings-sg-100d 1.1.0 (MIT), reduced to 8 bit', dims,
  words: vocab.join(' '), ranks: vocab.map((w) => emb.words.indexOf(w)), data: Buffer.from(bytes.buffer).toString('base64'),
}));
console.log(`${out.length} records, ${days.length} days, ${vocab.length} word vectors`);
