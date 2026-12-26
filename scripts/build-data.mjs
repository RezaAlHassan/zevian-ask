// Turns the sample reports into chunks and picks the word vectors the demo needs.
// Usage: node scripts/build-data.mjs /path/to/wink-embeddings-sg-100d.json
import { readFileSync, writeFileSync } from 'node:fs';
import { org, kpi, people, absences, reports } from './reports.source.mjs';
import { words } from '../public/rag/text.js';

const round1 = (n) => Math.round(n * 10) / 10;
const out = reports.map(([person, date, ...parts]) => ({
  id: `${person}-${date}`, person, date,
  score: round1(parts.reduce((s, [, score], i) => s + score * kpi.criteria[i].weight / 100, 0)),
  sections: parts.map(([text, score], i) => ({ criterion: kpi.criteria[i].id, text, score })),
}));
writeFileSync(new URL('../public/data/reports.json', import.meta.url),
  JSON.stringify({ org, kpi, people, absences, reports: out }, null, 1));

const src = process.argv[2];
if (!src) { console.log('Reports written. Pass the vector file to rebuild vectors.json too.'); process.exit(); }
const emb = JSON.parse(readFileSync(src, 'utf8'));
const KEEP = 14000; // most common English words, plus every word in the reports
const need = new Set(reports.flatMap(([, , ...p]) => p.flatMap(([t]) => words(t))));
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
console.log(`${out.length} reports, ${vocab.length} word vectors`);
