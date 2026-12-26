import { buildIndex } from './rag/retrieve.js';
import { prepare, quoteAnswer, MIN_SUPPORT } from './rag/answer.js';
import { niceDate } from './rag/text.js';

const $ = (id) => document.getElementById(id);
// Every piece of text goes in as text, never as markup.
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== undefined && k !== '')); return n; };
const IDEAS = ['Did anyone promise the wrong refund period?', "Why is Daniel's score dropping?", 'Who has the highest average score?', 'How did the team handle the phone outage?', 'Who improved the most?', "What is Daniel's salary?"];

let index, data, live = true, busy = false;
const asked = [];

const scope = () => ({ people: $('person').value ? [$('person').value] : [], from: $('from').value, to: $('to').value });
const inScope = () => { const s = scope(); return data.reports.filter((r) => (!s.people.length || s.people.includes(r.person)) && r.date >= s.from && r.date <= s.to); };
const range = (s) => (s.from === s.to ? niceDate(s.from) : `${niceDate(s.from)} to ${niceDate(s.to)}`);
const who = (s) => (s.people.length === data.people.length || !s.people.length ? 'All people' : s.people.map((p) => index.names[p]).join(', '));

function marked(text, mark) {
  const at = mark ? text.indexOf(mark) : -1;
  if (at < 0 || mark === text) return [text];
  return [text.slice(0, at), el('mark', { textContent: mark }), text.slice(at + mark.length)];
}

function chip(id, criteria = []) {
  const r = data.reports.find((x) => x.id === id);
  const b = el('button', { type: 'button', className: 'chip', textContent: `${index.names[r.person]}, ${niceDate(r.date)}` });
  b.addEventListener('click', () => openReport(id, criteria));
  return b;
}

function openReport(id, criteria = []) {
  const r = data.reports.find((x) => x.id === id);
  const close = el('button', { type: 'button', textContent: 'Close' });
  close.addEventListener('click', () => $('report').close());
  $('report-body').replaceChildren(
    el('div', { className: 'row' }, el('div', {}, el('h2', { id: 'report-title', textContent: `${index.names[r.person]}, ${niceDate(r.date)}` }), el('p', { className: 'person', textContent: `${data.kpi.name}. Overall score ${r.score.toFixed(1)} out of 10.` })), close),
    ...r.sections.map((s) => {
      const c = data.kpi.criteria.find((x) => x.id === s.criterion);
      return el('section', { className: criteria.includes(s.criterion) ? 'cited' : '' },
        el('div', { className: 'row' }, el('h3', { textContent: c.name }), el('span', { textContent: `${s.score.toFixed(1)}, weight ${c.weight}%` })), el('p', { textContent: s.text }));
    }));
  $('report').showModal();
}

// The hosted version can write answers with a language model. Without it, the page quotes the reports.
async function write(question, chosen) {
  if (!live) return null;
  try {
    const res = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, scope: chosen }), signal: AbortSignal.timeout(12000) });
    if ([403, 404, 405, 501].includes(res.status)) live = false; // Static hosting has no function.
    if (!res.ok) return null;
    const out = await res.json();
    return out.fallback ? null : out;
  } catch { return null; }
}

async function ask(question) {
  if (busy || !question.trim()) return;
  const chosen = scope();
  if (!chosen.from || !chosen.to || chosen.from > chosen.to) { $('scope-note').textContent = 'Pick a start date before the end date.'; return; }
  busy = true; $('send').disabled = true;
  if (!asked.length) $('log').replaceChildren();
  const wait = el('p', { className: 'loading', textContent: 'Reading the reports.' });
  $('log').append(el('div', { className: 'q' }, el('p', { textContent: question })), wait);
  wait.scrollIntoView({ block: 'end' });

  const prep = prepare(index, question, chosen);
  const written = prep.done ? null : await write(question, chosen);
  const answer = prep.done ?? (written ? { ...written, cited: (written.sources ?? []).map((s) => s.reportId) } : quoteAnswer(index, question, prep));
  const item = { question, prep, answer };
  asked.push(item);
  item.node = card(item);
  wait.replaceWith(item.node);
  select(item);
  item.node.previousElementSibling.scrollIntoView({ block: 'start' });
  busy = false; $('send').disabled = false;
}

function card(item) {
  const { answer: a, prep } = item;
  const why = el('button', { type: 'button', className: 'why', textContent: 'See how this was found' });
  why.addEventListener('click', () => { select(item); $('trace').classList.add('open'); });
  const criteriaOf = (id) => prep.hits.filter((h) => h.chunk.reportId === id).map((h) => h.chunk.criterion);
  return el('article', { className: 'a' },
    el('p', { className: 'showing', textContent: `Showing: ${who(prep.scope) || 'nobody in scope'}, ${range(prep.scope)}` }),
    a.text ? el('p', { textContent: a.text }) : a.kind === 'quotes' ? el('p', { textContent: 'The closest report sections, word for word:' }) : null,
    ...(a.quotes ?? []).map((q) => el('blockquote', {}, el('p', {}, ...marked(q.text, q.mark)), chip(q.reportId, criteriaOf(q.reportId)))),
    !a.quotes && a.cited.length ? el('div', { className: 'chips' }, 'Based on:', ...[...new Set(a.cited)].map((id) => chip(id, criteriaOf(id)))) : null,
    why);
}

function select(item) {
  asked.forEach((x) => x.node.classList.toggle('on', x === item));
  const { prep, answer: a } = item;
  const total = index.chunks.filter((c) => prep.scope.people.includes(c.person) && c.date >= prep.scope.from && c.date <= prep.scope.to).length;
  const step = (title, text, ...kids) => el('li', {}, el('h3', { textContent: title }), el('p', { textContent: text }), ...kids);
  const steps = [step('Scope', `${total} report sections from ${who(prep.scope) || 'nobody'}, ${range(prep.scope)}. Everything else is left out before the search starts.`)];
  if (a.kind === 'numbers') {
    steps.push(step('Calculation', 'This question asks for a number, so it is worked out from the scores with fixed rules. The same question always gives the same answer.'));
  } else if (!total) {
    steps.push(step('Stopped', 'There was nothing to search.'));
  } else {
    const byRule = prep.hits[0]?.rule;
    if (!byRule) steps.push(step('Coverage check', `The reports cover ${Math.round(prep.support * 100)}% of what the question asks about. It needs ${Math.round(MIN_SUPPORT * 100)}% to continue.${prep.support < MIN_SUPPORT && prep.together >= 2 ? ' Two topic words appear together in one section, so it continues.' : ''}`));
    if (prep.done) steps.push(step('Stopped', 'The answer was declined here, so nothing was guessed.'));
    else {
      const used = (id, i) => (a.kind === 'quotes' ? i < 3 : (a.sources ?? []).some((s) => s.n === i + 1));
      steps.push(step(byRule ? 'Sections read' : 'Search results', byRule ? `The question names a person and no topic, so it reads that person's own reports. Order: ${byRule.toLowerCase()} first.` : 'Two searches run together: one matches words, one matches meaning. Their rankings are combined.',
        ...prep.hits.map((h, i) => {
          const b = el('button', { type: 'button', className: 'hit' },
            el('strong', { textContent: `${i + 1}. ${h.chunk.name}, ${niceDate(h.chunk.date)}` }),
            el('span', { textContent: h.rule ? `${h.chunk.label}, scored ${h.chunk.score.toFixed(1)}` : `Words: ${h.keywordRank ? `rank ${h.keywordRank}` : 'no match'}. Meaning: ${h.vectorRank ? `rank ${h.vectorRank}` : 'no match'}.` }),
            used(h.chunk.id, i) ? el('span', { className: 'used', textContent: 'Used in the answer' }) : null);
          b.addEventListener('click', () => openReport(h.chunk.reportId, [h.chunk.criterion]));
          return b;
        })));
      steps.push(step('Answer', a.kind === 'written' ? 'A language model wrote this from the sections above. An answer with a missing or invented source is thrown away.'
        : a.kind === 'declined' ? 'The language model found that these sections do not answer the question.' : 'The top sections are quoted word for word. The closest sentence is highlighted.'));
    }
  }
  $('trace-body').replaceChildren(el('p', { className: 'person', textContent: item.question }), el('ol', {}, ...steps));
}

function drawReports() {
  const list = inScope();
  $('scope-note').textContent = `${list.length} report${list.length === 1 ? '' : 's'} in scope`;
  $('reports-note').textContent = `${data.kpi.name}. ${data.kpi.criteria.map((c) => `${c.name} ${c.weight}%`).join(', ')}.`;
  $('reports-list').replaceChildren(...data.people.filter((p) => !$('person').value || p.id === $('person').value).map((p) => {
    const dates = [...new Set(data.reports.map((r) => r.date))].filter((d) => d >= $('from').value && d <= $('to').value).sort();
    return el('section', {}, el('h2', { textContent: p.name }), el('p', { className: 'person', textContent: p.title }),
      el('div', { className: 'weeks' }, ...dates.map((d) => {
        const r = list.find((x) => x.person === p.id && x.date === d);
        if (!r) return el('div', {}, niceDate(d), el('br'), data.absences.some((a) => a.person === p.id && a.date === d) ? 'On leave' : 'No report');
        const b = el('button', { type: 'button' }, niceDate(d), el('strong', { textContent: r.score.toFixed(1) }));
        b.addEventListener('click', () => openReport(r.id));
        return b;
      })));
  }));
}

function route() {
  const view = location.hash === '#reports' ? 'reports' : 'ask';
  $('ask').hidden = view !== 'ask'; $('trace').hidden = view !== 'ask'; $('reports').hidden = view !== 'reports';
  document.body.classList.toggle('library', view === 'reports');
  document.querySelectorAll('nav a').forEach((a) => (a.dataset.view === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  scrollTo(0, 0);
}

addEventListener('hashchange', route);
route();
$('trace-close').addEventListener('click', () => $('trace').classList.remove('open'));
addEventListener('keydown', (e) => { if (e.key === 'Escape') $('trace').classList.remove('open'); });
$('report').addEventListener('click', (e) => { if (e.target === $('report')) $('report').close(); });
$('form').addEventListener('submit', (e) => { e.preventDefault(); const q = $('question').value; if (busy || !q.trim()) return; $('question').value = ''; ask(q.trim()); });

try {
  const load = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(path); return r.json(); };
  const [reports, vectors] = await Promise.all([load('data/reports.json'), load('data/vectors.json')]);
  data = reports; index = buildIndex(data, vectors);
  data.people.forEach((p) => $('person').append(el('option', { value: p.id, textContent: p.name })));
  const dates = data.reports.map((r) => r.date).sort();
  for (const id of ['from', 'to']) { $(id).min = dates[0]; $(id).max = dates.at(-1); }
  $('from').value = dates[0]; $('to').value = dates.at(-1);
  for (const id of ['person', 'from', 'to']) $(id).addEventListener('change', drawReports);
  $('ideas').append(...IDEAS.map((q) => { const b = el('button', { type: 'button', textContent: q }); b.addEventListener('click', () => ask(q)); return b; }));
  drawReports();
  $('send').disabled = false;
  const hot = self.claude?.hot;
  hot?.snapshot?.(() => ({ draft: $('question').value }));
  const start = (d) => { if (d?.draft) $('question').value = d.draft; };
  if (hot?.ready) hot.ready(start); else start(hot?.data);
  await ask(IDEAS[0]);
} catch (error) {
  console.error(error);
  $('log').replaceChildren(el('p', { className: 'loading', textContent: 'The reports could not be loaded. Refresh the page to try again.' }));
}
