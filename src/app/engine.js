// Connects the screens to the search code in src/rag.
import { buildIndex } from '../rag/retrieve.js';
import { prepare, quoteAnswer, MIN_SUPPORT } from '../rag/answer.js';
import { niceDate } from '../rag/text.js';
import { MEASURES, targetSection, targetTurn } from '../rag/targets.js';

export const SAMPLE_TARGET = 'Each rep should close 75 calls a week';
export const DEPTHS = { 'Quick read': { read: 3, quotes: 2 }, 'Standard read': { read: 6, quotes: 3 }, 'Deep read': { read: 10, quotes: 6 } };

export async function loadIndex() {
  const load = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(path); return r.json(); };
  const [data, vectors] = await Promise.all([load('./data/reports.json'), load('./data/vectors.json')]);
  return buildIndex(data, vectors);
}

export const weeks = (index) => [...new Set(index.data.reports.map((r) => r.date))].sort();
export const rangeText = (s) => (s.from === s.to ? niceDate(s.from) : `${niceDate(s.from)} to ${niceDate(s.to)}`);

export function periods(index) {
  const all = weeks(index);
  const make = (key, name, list) => ({ key, name, tag: `${index.data.reports.filter((r) => list.includes(r.date)).length} reports`, from: list[0], to: list.at(-1) });
  return [
    make('all', 'All weeks', all),
    make('july', 'July', all.filter((d) => d.startsWith('2026-07'))),
    make('june', 'June', all.filter((d) => d.startsWith('2026-06'))),
    make('latest', 'Latest week', all.slice(-1)),
  ];
}

// The hosted version can write answers with a language model. Without it, the page quotes the reports.
let live = true;
async function write(question, scope, depth) {
  if (!live) return null;
  try {
    const res = await fetch('/api/ask', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question, scope, depth }), signal: AbortSignal.timeout(12000),
    });
    if ([403, 404, 405, 501].includes(res.status)) live = false; // Static hosting has no server code.
    if (!res.ok) return null;
    const out = await res.json();
    return out.fallback ? null : out;
  } catch { return null; }
}

// Targets stay in this visitor's browser.
const KEY = 'zevian-ask-targets';
let targets = [];
export const hasTargets = () => targets.length > 0;
try { const kept = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(kept)) targets = kept.filter((t) => MEASURES[t?.measure] && t.value > 0); } catch { /* Storage is blocked: targets last until the page closes. */ }
function keep(next) {
  targets = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* Same as above. */ }
}

export function think(index, question, period, effort) {
  const target = targetTurn(index, question, { people: [], from: period.from, to: period.to }, targets);
  if (target) {
    keep(target.targets);
    return { steps: target.steps, settled: target.settled, answer: Promise.resolve(target.answer) };
  }
  const { read, quotes } = DEPTHS[effort] ?? DEPTHS['Standard read'];
  const scope = { people: [], from: period.from, to: period.to, criterion: targetSection(question, targets) };
  const prep = prepare(index, question, scope, read);
  const inScope = (x) => prep.scope.people.includes(x.person) && x.date >= prep.scope.from && x.date <= prep.scope.to;
  const reports = index.data.reports.filter(inScope).length;
  const sections = index.chunks.filter(inScope).length;
  const who = prep.scope.people.length === index.data.people.length ? 'everyone' : prep.scope.people.map((p) => index.names[p]).join(' and ');
  const steps = [`Opened ${reports} report${reports === 1 ? '' : 's'} from ${who}, ${rangeText(prep.scope)}`];
  let settled;
  if (prep.done?.kind === 'numbers') {
    steps.push('Saw a question about numbers', 'Calculated the answer from the scores');
    settled = 'Calculated from the scores';
  } else if (!sections) {
    steps.push('Found nothing to search');
    settled = 'Stopped before answering';
  } else if (prep.done) {
    steps.push(`Checked coverage: ${Math.round(prep.support * 100)}% of the question, ${Math.round(MIN_SUPPORT * 100)}% needed`);
    settled = 'Stopped before answering';
  } else if (prep.hits[0].rule) {
    steps.push('Saw a question about one person', `Read ${prep.hits.length} sections, ${prep.hits[0].rule === 'Newest report' ? 'newest first' : 'lowest scores first'}`);
    settled = `Read ${prep.hits.length} of ${sections} sections`;
  } else {
    steps.push(
      prep.support >= MIN_SUPPORT ? `Checked coverage: ${Math.round(prep.support * 100)}% of the question` : 'Checked coverage: two topic words share a section',
      `Compared ${sections} sections by words and by meaning`,
      `Kept the ${prep.hits.length} strongest match${prep.hits.length === 1 ? '' : 'es'}`);
    settled = `Searched ${sections} sections`;
  }
  const answer = prep.done ? Promise.resolve(prep.done)
    : write(question, scope, read).then((w) => (w ? { ...w, cited: (w.sources ?? []).map((s) => s.reportId) } : quoteAnswer(index, question, prep, quotes)));
  return { prep, steps, settled, answer };
}

export function followUps(index, question, turn) {
  if (turn.answer.kind === 'targets') {
    const behind = turn.answer.groups.flatMap((g) => g.rows).find((r) => r.met === false);
    if (!targets.length) return [SAMPLE_TARGET];
    return [behind && `Why is ${behind.name.split(' ')[0]} behind target?`, 'Who is behind target?', 'Remove all targets'].filter((q) => q && q !== question).slice(0, 3);
  }
  const person = turn.answer.cited?.[0] && index.data.reports.find((r) => r.id === turn.answer.cited[0]).person;
  const first = person && index.names[person].split(' ')[0];
  const pool = [first && `How is ${first} doing?`, 'Who improved the most?', 'Did anyone promise the wrong refund period?', 'How did the team handle the phone outage?'];
  return pool.filter((q) => q && q !== question).slice(0, 2);
}
