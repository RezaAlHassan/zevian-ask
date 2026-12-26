// Weekly targets, typed as plain sentences. The actual figures are read from the report text and compared here in code.
import { resolveScope } from './retrieve.js';
import { niceDate, words, MONTHS } from './text.js';

const tidy = (n) => String(Math.round(n * 10) / 10);
const pair = (text, re) => { const m = text.match(re); return m && { done: Number(m[1]), total: Number(m[2] ?? m[1]) }; };
const section = (r, id) => r.sections.find((s) => s.criterion === id).text;
const calls = (r) => pair(section(r, 'resolution'), /(\d+) of (\d+)/);
const callbacks = (r) => pair(section(r, 'notes'), /made (\d+) of (\d+) (?:promised )?call backs/) ?? pair(section(r, 'notes'), /made all (\d+) of my call backs/);
const share = (f) => f && { value: (f.done / f.total) * 100, note: `${f.done} of ${f.total}` };

// read returns the figure for one report, or null when the report does not state it.
export const MEASURES = {
  closed: { topic: 'calls', max: 1000, name: (v) => `${v} closed calls`, show: tidy, read: (r) => { const f = calls(r); return f && { value: f.done, note: `of ${f.total} calls` }; } },
  closeRate: { topic: 'calls', max: 100, name: (v) => `${v}% of calls closed`, show: (v) => `${tidy(v)}%`, read: (r) => share(calls(r)) },
  handled: { topic: 'calls', max: 1000, name: (v) => `${v} calls handled`, show: tidy, read: (r) => { const f = calls(r); return f && { value: f.total, note: 'calls' }; } },
  callbacks: { topic: 'callbacks', max: 1000, name: (v) => `${v} call backs made`, show: tidy, read: (r) => { const f = callbacks(r); return f && { value: f.done, note: `of ${f.total} due` }; } },
  callbackRate: { topic: 'callbacks', max: 100, name: (v) => `${v}% of call backs made`, show: (v) => `${tidy(v)}%`, read: (r) => share(callbacks(r)) },
  score: { topic: 'score', max: 10, name: (v) => `a score of ${v}`, show: (v) => v.toFixed(1), read: (r) => ({ value: r.score, note: 'out of 10' }) },
};
// The report section that explains a target, when every saved target is about the same thing.
const EXPLAINS = { calls: 'resolution', callbacks: 'notes' };
export function targetSection(question, saved) {
  if (!/\btargets?\b/i.test(question)) return undefined;
  const topics = [...new Set(saved.map((t) => MEASURES[t.measure].topic))];
  return EXPLAINS[topicOf(question) ?? (topics.length === 1 ? topics[0] : '')];
}
export const targetName = (t) => MEASURES[t.measure].name(t.value);

const EXAMPLE = 'Try “Each rep should close 75 calls a week”.';
const NUMBER = /(\d+(?:\.\d+)?)\s*(%|percent\b)?/i;
const CUE = /\b(targets?|goals?|should|must|needs?|aim|at least|minimum|expect\w*|weekly|(a|per|each|every) week)\b/i;
const QUESTION = /^\s*(who|what|which|why|how|when|did|does|do|is|are|was|were|has|have|can|could|show)\b|\?\s*$/i;
const CHANGE = /\b(set|add|change|update|raise|lower|make)\b.*\b(targets?|goals?)\b/i;

function topicOf(text) {
  const w = words(text), has = (...list) => list.some((x) => w.includes(x));
  if (has('callback', 'callbacks')) return 'callbacks';
  if (has('score', 'scores', 'scoring')) return 'score';
  return has('call', 'calls', 'resolution') ? 'calls' : null;
}
function measureOf(topic, text, percent) {
  if (topic === 'score') return percent ? null : 'score';
  if (topic === 'callbacks') return percent ? 'callbackRate' : 'callbacks';
  if (topic !== 'calls') return null;
  if (percent) return 'closeRate';
  return /\b(handled?|take|taken|answer(ed)?|receive)\b/i.test(text) ? 'handled' : 'closed';
}

// "75 calls and 90% of call backs" holds two targets. A piece without a number belongs to its neighbour.
function pieces(text) {
  const out = [];
  let held = '';
  for (const part of text.split(/[,;]|\band\b/i)) {
    if (NUMBER.test(part)) { out.push(`${held} ${part}`); held = ''; } else held += ` ${part} and`;
  }
  if (held && out.length) out[out.length - 1] += ` ${held}`;
  return out;
}

function readTargets(index, text, saved) {
  const found = [];
  let topic = null, people = [];
  for (const piece of pieces(text)) {
    const [, digits, percent] = piece.match(NUMBER);
    const named = resolveScope(index, piece, { people: [], from: '', to: '9999' }).named;
    if (named.length) people = named;
    else if (/\b(everyone|everybody|each|every|all|team)\b(?! week)/i.test(piece)) people = [];
    topic = topicOf(piece) ?? topic;
    const known = [...new Set(saved.map((t) => t.measure))];
    const measure = topic ? measureOf(topic, piece, percent) : known.length === 1 ? known[0] : null;
    const value = Number(digits);
    if (!measure) return { error: `The reports state weekly figures for calls, call backs and scores. ${EXAMPLE}` };
    if (!(value > 0 && value <= MEASURES[measure].max)) return { error: `A target for this must be above 0 and up to ${MEASURES[measure].max}. ${EXAMPLE}` };
    for (const person of people.length ? people : [null]) found.push({ measure, value, person });
  }
  return { found };
}

// A new team target replaces every older target for that measure. A personal one replaces only that person's.
const merge = (saved, found) => found.reduce((list, t) => [...list.filter((x) => x.measure !== t.measure || (t.person && x.person !== t.person)), t], saved);

function compare(index, scope, targets) {
  const dates = [...new Set(index.data.reports.map((r) => r.date))].filter((d) => d >= scope.from && d <= scope.to).sort();
  const date = dates.at(-1);
  const groups = [...new Set(targets.map((t) => t.measure))].map((measure) => {
    const m = MEASURES[measure];
    const rows = scope.people.flatMap((person) => {
      const target = targets.find((t) => t.measure === measure && t.person === person) ?? targets.find((t) => t.measure === measure && !t.person);
      if (!target) return [];
      const weeks = index.data.reports.filter((r) => r.person === person && dates.includes(r.date))
        .map((r) => ({ id: r.id, date: r.date, figure: m.read(r) }));
      const now = weeks.find((w) => w.date === date);
      const stated = weeks.filter((w) => w.figure);
      const figure = now?.figure ?? null;
      return [{ person, name: index.names[person], reportId: now?.id ?? null, value: figure?.value ?? null, target: target.value,
        actual: figure ? m.show(figure.value) : null, note: figure?.note ?? '', goal: m.show(target.value),
        met: figure ? figure.value >= target.value : null, gap: figure ? m.show(Math.max(0, target.value - figure.value)) : null,
        weeksMet: stated.filter((w) => w.figure.value >= target.value).length, weeks: stated.length }];
    });
    const order = (r) => (r.met === false ? r.value / r.target : r.met ? 10 + r.value / r.target : 100);
    const team = targets.find((t) => t.measure === measure && !t.person);
    return { measure, title: rows.length && rows.every((r) => r.target === rows[0].target) ? m.name(rows[0].target) : team ? `${m.name(team.value)}, with personal targets` : `Personal targets for ${m.topic === 'callbacks' ? 'call backs' : m.topic === 'score' ? 'scores' : 'calls'}`,
      rows: rows.sort((a, b) => order(a) - order(b)) };
  }).filter((g) => g.rows.length);
  return { date, groups };
}

const join = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
function sentence({ rows }) {
  const behind = rows.filter((r) => r.met === false), silent = rows.filter((r) => r.met === null);
  const counted = rows.length - silent.length;
  const parts = [];
  if (!counted) return 'No report states this figure for that week.';
  if (!behind.length) parts.push(counted === 1 ? `${rows.find((r) => r.met).name} met the target.` : `All ${counted} people with a stated figure met the target.`);
  else parts.push(`${join(behind.map((r) => `${r.name} (${r.actual})`))} ${behind.length === 1 ? 'is' : 'are'} behind target.`);
  if (silent.length) parts.push(`No figure from ${join(silent.map((r) => r.name))}.`);
  return parts.join(' ');
}

// Returns null when the message is not about targets, so the normal search can answer it.
export function targetTurn(index, message, chosen, saved = []) {
  const months = new RegExp(`\\b(${MONTHS.join('|')})\\s+\\d+|\\b\\d+\\s+(${MONTHS.join('|')})\\b`, 'gi');
  const text = message.replace(months, ' ').replace(/\b(\d+)\s+weeks?\b/gi, ' ');
  const about = /\b(targets?|goals?)\b/i.test(text), question = QUESTION.test(text);
  if (/\b(why|how come)\b/i.test(text)) return null;
  const say = (reply, steps, extra) => ({ targets: saved, steps, settled: 'Checked your targets', answer: { kind: 'targets', text: reply, groups: [], cited: [] }, ...extra });

  if (about && !question && /\b(remove|delete|clear|cancel|drop|forget)\b/i.test(text)) {
    const topic = topicOf(text), people = resolveScope(index, message, chosen).named;
    const left = saved.filter((t) => (topic && MEASURES[t.measure].topic !== topic) || (people.length && !people.includes(t.person)));
    const gone = saved.length - left.length;
    return say(gone ? `Removed ${gone} target${gone === 1 ? '' : 's'}.` : 'There was no matching target to remove.', ['Looked up your saved targets'], { targets: left, settled: 'Updated your targets' });
  }

  const setting = NUMBER.test(text) && CUE.test(text) && (!question || CHANGE.test(text)) && (about || topicOf(text));
  const asking = question ? about : about && !setting && /\b(behind|check|list|see|met|missed|hit|on track|against|compare|measure)\b/i.test(text);
  if (!setting && !asking) return null;

  let targets = saved, steps = [], show, lead = '';
  if (setting) {
    if (/\b(at most|no more than|under|below|less than|fewer than|maximum)\b/i.test(text)) return say(`Targets here are minimums. ${EXAMPLE}`, ['Read your target']);
    const { found, error } = readTargets(index, text, saved);
    if (error) return say(error, ['Read your target']);
    targets = merge(saved, found);
    show = targets.filter((t) => found.some((f) => f.measure === t.measure));
    const who = (t) => (t.person ? index.names[t.person] : 'everyone');
    steps.push(...found.map((t) => `Understood: ${targetName(t)} a week for ${who(t)}`), 'Saved the target');
    lead = `Target saved: ${join(found.map((t) => `${targetName(t)} a week for ${who(t)}`))}. `;
  } else {
    if (!saved.length) return say(`You have no targets yet. ${EXAMPLE}`, ['Looked up your saved targets']);
    const topic = topicOf(text);
    show = topic ? saved.filter((t) => MEASURES[t.measure].topic === topic) : saved;
    if (!show.length) return say(`You have no target for that yet. You have ${join(saved.map(targetName))}.`, ['Looked up your saved targets']);
    steps.push(`Looked up ${show.length} saved target${show.length === 1 ? '' : 's'}`);
  }
  const scope = resolveScope(index, message, chosen);
  if (setting && show.every((t) => t.person)) scope.people = scope.people.filter((p) => show.some((t) => t.person === p));
  const { date, groups } = compare(index, scope, show);
  if (!date || !groups.length) return say(`${lead}There are no reports to compare for these people and dates.`, steps, { targets });
  const read = index.data.reports.filter((r) => scope.people.includes(r.person) && r.date >= scope.from && r.date <= scope.to).length;
  steps.push(`Read the figures in ${read} report${read === 1 ? '' : 's'}`, `Compared the week of ${niceDate(date)} with the target`);
  const summary = groups.map((g) => (groups.length > 1 ? `For ${g.title}: ` : '') + sentence(g)).join(' ');
  return { targets, steps, settled: setting ? 'Saved the target and compared the reports' : 'Compared the reports with your targets',
    answer: { kind: 'targets', text: `${lead}In the week of ${niceDate(date)}: ${summary}`.replace(/: For/, ', for'), groups, cited: [] } };
}
