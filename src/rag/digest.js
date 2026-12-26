// The Monday digest: what changed, who needs attention and what is stuck in the week that just ended.
// The figures are counted here. Topics come from saved text and are kept only when real records support them. There is no score.
import { byWeek } from './figures.js';
import { weekStart } from './retrieve.js';

export const RULES = { missed: 3, points: 5, moved: 3, least: 2 };
const rate = (t) => (t.closed / t.calls) * 100;
const show = (v) => `${Math.round(v * 10) / 10}%`;
const missed = (t) => t.due - t.made;

// Each topic needs 2 records, with at least 1 from this week.
function topics(index, list, tools, from, friday) {
  return (list ?? []).flatMap(({ title, records }) => {
    const found = index.chunks.filter((c) => records.includes(c.id) && tools.includes(c.tool) && c.date <= friday).sort((a, b) => a.date.localeCompare(b.date));
    return found.length >= RULES.least && found.some((c) => c.date >= from) ? [{ title, records: found, people: new Set(found.map((c) => c.person)).size }] : [];
  });
}

export function digest(index, saved, tools, friday = index.data.weeks.at(-1)) {
  const from = weekStart(friday), before = index.data.weeks[index.data.weeks.indexOf(friday) - 1];
  const scope = { people: index.data.people.map((p) => p.id), from: '2026-01-01', to: friday, tools };
  const team = scope.people.flatMap((person) => {
    const weeks = byWeek(index, scope, person), now = weeks.find((w) => w.friday === friday)?.t;
    return now ? [{ person, name: index.names[person], href: `#week-${person}-${friday}`, now, last: weeks.find((w) => w.friday === before)?.t, weeks }] : [];
  });
  const add = (key) => team.reduce((s, x) => (x[key] ? { calls: s.calls + x[key].calls, closed: s.closed + x[key].closed, due: s.due + x[key].due, made: s.made + x[key].made } : s), { calls: 0, closed: 0, due: 0, made: 0 });
  const now = add('now'), last = add('last');
  const figures = team.length ? [
    { name: 'Calls closed', value: now.closed, note: `of ${now.calls}`, last: last.calls ? `${last.closed} of ${last.calls} the week before` : '' },
    { name: 'Close rate', value: show(rate(now)), note: '', last: last.calls ? `${show(rate(last))} the week before` : '' },
    { name: 'Call backs missed', value: missed(now), note: `of ${now.due}`, last: last.due ? `${missed(last)} of ${last.due} the week before` : '' },
  ] : [];
  const up = team.filter((x) => x.last && rate(x.now) - rate(x.last) >= RULES.moved)
    .sort((a, b) => rate(b.now) - rate(b.last) - rate(a.now) + rate(a.last))
    .map((x) => ({ ...x, text: `Close rate rose from ${show(rate(x.last))} to ${show(rate(x.now))}.` }));
  const attention = team.flatMap((x) => {
    const why = [];
    if (missed(x.now) >= RULES.missed) {
      let run = 0;
      for (const w of x.weeks.toReversed()) { if (missed(w.t) < RULES.missed) break; run++; }
      why.push(`Missed ${missed(x.now)} of ${x.now.due} call backs.${run > 1 ? ` This is week ${run} in a row with ${RULES.missed} or more missed.` : ''}`);
    }
    if (x.last && rate(x.last) - rate(x.now) >= RULES.points) why.push(`Close rate fell from ${show(rate(x.last))} to ${show(rate(x.now))}.`);
    return why.length ? [{ ...x, text: why.join(' ') }] : [];
  });
  const text = saved?.week === friday ? saved : {};
  return { from, friday, figures, up, attention, changed: topics(index, text.changed, tools, from, friday), stuck: topics(index, text.stuck, tools, from, friday) };
}
