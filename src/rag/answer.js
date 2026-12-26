// Turns retrieved evidence into an answer. Numbers are calculated here, never by the language model.
import { resolveScope, search } from './retrieve.js';
import { content, terms, sentences, niceDate } from './text.js';

export const MIN_SUPPORT = 0.72;
const DOWN = /^(behind|drop\w*|slip\w*|declin\w*|fall\w*|fell|down|worse|struggl\w*|low|lower|lowest)$/;
const META = new RegExp(DOWN.source.slice(0, -2) + '|targets?|doing|going|getting|happen\\w*|summar\\w*|update|progress|latest|recent|recently|scores?|scoring|perform\\w*|improv\\w*|better|up|high|higher|june|july|\\d+)$');
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const one = (n) => n.toFixed(1);

export function summarise(index, scope) {
  return scope.people.map((id) => {
    const list = index.data.reports.filter((r) => r.person === id && r.date >= scope.from && r.date <= scope.to).sort((a, b) => a.date.localeCompare(b.date));
    return { id, name: index.names[id], list, average: list.length ? avg(list.map((r) => r.score)) : null,
      change: list.length > 1 ? list.at(-1).score - list[0].score : null };
  }).filter((p) => p.list.length);
}

function numbers(index, question, scope) {
  const q = question.toLowerCase();
  if (/\b(why|how come|what happened|reason|cause)\b/.test(q)) return null;
  const all = summarise(index, scope);
  if (!all.length) return null;
  const cite = (r) => r.id;
  const say = (text, reports) => ({ kind: 'numbers', text, cited: reports.map(cite) });
  const has = (re) => re.test(q);

  if (has(/\b(missing|missed|not submit\w*|did ?n.?t submit|not sen[dt]|without)\b/) && has(/\breports?\b|submit/)) {
    const gone = index.data.absences.filter((a) => scope.people.includes(a.person) && a.date >= scope.from && a.date <= scope.to);
    return say(gone.length ? gone.map((a) => `${index.names[a.person]} has no report for ${niceDate(a.date)}. Reason on record: ${a.reason.toLowerCase()}.`).join(' ')
      : 'Every person in this scope submitted a report for each week.', []);
  }
  if (has(/\bhow many reports\b/)) return say(`There are ${all.reduce((s, p) => s + p.list.length, 0)} reports in this scope.`, []);

  const up = has(/\b(improv\w*|progress\w*|better|growing|grown|most gain\w*)\b/), down = has(/\b(declin\w*|slipping|slipped|dropp?\w*|worse|worsening|falling|fell|struggl\w*|regress\w*)\b/);
  const about = has(/\b(who|which|anyone|anybody|score|scores|scoring|trend|most|team)\b/);
  const extra = terms(question).length;
  if ((up || down) && about && extra <= 5) {
    const moved = all.filter((p) => p.change !== null).sort((a, b) => (up ? b.change - a.change : a.change - b.change));
    if (scope.named.length === 1 && moved[0]) return trend(moved[0], say);
    const list = moved.filter((p) => (up ? p.change >= 0.5 : p.change <= -0.5));
    if (!list.length) return say(`Nobody in this scope moved ${up ? 'up' : 'down'} by half a point or more.`, []);
    const [first, ...rest] = list;
    return say(`${first.name} ${up ? 'improved' : 'dropped'} the most, from ${one(first.list[0].score)} on ${niceDate(first.list[0].date)} to ${one(first.list.at(-1).score)} on ${niceDate(first.list.at(-1).date)}.`
      + (rest.length ? ` Also ${up ? 'up' : 'down'} by half a point or more: ${rest.map((p) => `${p.name} (${one(p.list[0].score)} to ${one(p.list.at(-1).score)})`).join(', ')}.` : ''),
      [first.list[0], first.list.at(-1), ...rest.map((p) => p.list.at(-1))]);
  }
  const high = has(/\b(highest|best|top|strongest)\b/), low = has(/\b(lowest|worst|weakest|bottom)\b/);
  if ((high || low) && has(/\b(scor\w*|average|perform\w*|rating)\b/)) {
    const sorted = [...all].sort((a, b) => (high ? b.average - a.average : a.average - b.average));
    const [p, next] = sorted;
    const best = [...p.list].sort((a, b) => (high ? b.score - a.score : a.score - b.score)).slice(0, 2);
    return say(`${p.name} has the ${high ? 'highest' : 'lowest'} average score in this scope, at ${one(p.average)} out of 10 across ${p.list.length} report${p.list.length > 1 ? 's' : ''}.`
      + (next ? ` ${next.name} is next at ${one(next.average)}.` : ''), best);
  }
  if (has(/\b(scores?|average|trend|rating)\b/) && extra <= 3) {
    if (scope.named.length === 1) return trend(all[0], say);
    return say(`Average scores in this scope: ${[...all].sort((a, b) => b.average - a.average).map((p) => `${p.name} ${one(p.average)}`).join(', ')}.`, []);
  }
  return null;
}
function trend(p, say) {
  const a = p.list[0], b = p.list.at(-1);
  if (p.list.length === 1) return say(`${p.name} scored ${one(a.score)} out of 10 on ${niceDate(a.date)}.`, [a]);
  const dir = p.change >= 0.5 ? 'up' : p.change <= -0.5 ? 'down' : 'steady';
  return say(`${p.name} averages ${one(p.average)} out of 10 across ${p.list.length} reports. The score is ${dir}: ${one(a.score)} on ${niceDate(a.date)} and ${one(b.score)} on ${niceDate(b.date)}.`, [a, b]);
}

// Steps 1 to 4. The server runs the same steps before it calls the model.
export function prepare(index, question, chosen, depth = 6) {
  const scope = resolveScope(index, question, chosen);
  if (scope.outside.length && !scope.people.length) {
    const who = scope.outside.map((p) => index.names[p]).join(' and ');
    return { scope, hits: [], support: 0, done: { kind: 'declined', text: `${who} is outside the scope you picked. Add them to the scope and ask again.`, cited: [] } };
  }
  const { hits, support, together, pool } = search(index, question, scope, depth);
  if (!pool) return { scope, hits, support, done: { kind: 'declined', text: 'There are no reports for these people and dates.', cited: [] } };
  const counted = numbers(index, question, scope);
  if (counted) return { scope, hits: [], support, done: counted };
  // "How is Maya doing?" and "Why is Daniel dropping?" name a person but no topic.
  // They read that person's own reports: weakest sections for a drop, newest reports otherwise.
  const topic = content(question.replace(/['’]s\b/g, '')).filter((w) => !index.data.people.some((p) => p.name.toLowerCase().split(' ').includes(w)));
  if (scope.named.length && topic.every((w) => META.test(w))) {
    const list = summarise(index, scope);
    const falling = topic.some((w) => DOWN.test(w));
    const mine = index.chunks.filter((c) => list.some((p) => p.id === c.person) && c.date >= scope.from && c.date <= scope.to && (!chosen.criterion || c.criterion === chosen.criterion));
    mine.sort((x, y) => (falling ? x.score - y.score : y.date.localeCompare(x.date) || y.score - x.score));
    const hits = mine.slice(0, depth).map((chunk) => ({ chunk, keyword: 0, vector: 0, fused: 0, strength: 1, rule: falling ? 'Lowest section scores' : 'Newest report' }));
    return { scope, hits, support: 1, lead: list.map((p) => trend(p, (text) => text)).join(' ') };
  }
  // Go on when most of the question is covered, or when two of its topic words share a section.
  if ((support < MIN_SUPPORT && together < 2) || !hits.length) {
    return { scope, hits, support, done: { kind: 'declined', text: 'The reports in this scope do not cover that question. Try a wider scope, or ask about calls, customers, follow ups or scores.', cited: [] } };
  }
  return { scope, hits, support, together, lead: '' };
}

// Used when no language model is connected: quote the best sections word for word and mark the closest sentence.
export function quoteAnswer(index, question, prep, most = 3) {
  const qv = index.embed(question), qt = new Set(terms(question));
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const fit = (s) => dot(qv, index.embed(s)) + [...new Set(terms(s))].reduce((n, t) => n + (qt.has(t) ? index.idf(t) : 0), 0) / 3;
  const quotes = prep.hits.slice(0, most).map(({ chunk: c, rule }) => ({ reportId: c.reportId, name: c.name, date: c.date, text: c.text,
    mark: rule ? '' : sentences(c.text).map((s) => [s, fit(s)]).sort((a, b) => b[1] - a[1])[0][0] }));
  return { kind: 'quotes', text: prep.lead || '', quotes, cited: [...new Set(quotes.map((q) => q.reportId))] };
}
