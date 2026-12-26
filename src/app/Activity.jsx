import { niceDate } from '../rag/text.js';
import { byWeek, METRICS, movement } from '../rag/figures.js';
import Face from './Face.jsx';

export default function Activity({ index }) {
  const { people, days, weeks } = index.data;
  const all = { people: people.map((p) => p.id), from: days[0].date, to: weeks.at(-1) };
  return (
    <main className="page">
      <h1>Activity</h1>
      <p className="soft">Calls closed each week, from HubSpot. Open a week to see what is behind it, or a profile to see each person's strengths.</p>
      {people.map((p) => {
        const list = byWeek(index, all, p.id), { change } = movement(index, all, p.id);
        return (
          <section key={p.id} aria-label={p.name}>
            <div className="person"><Face id={p.id} name={p.name} /><div><h2>{p.name}</h2><p className="soft">{p.title}</p><a className="text-link" href={`#person-${p.id}`} aria-label={`Profile of ${p.name}`}>View profile</a></div></div>
            <p className="change">{Math.abs(change) < 3 ? 'Steady' : `${change > 0 ? 'Up' : 'Down'} ${Math.round(Math.abs(change))} points`}</p>
            <div className="weeks">
              {weeks.map((friday) => {
                const w = list.find((x) => x.friday === friday);
                if (!w) return <div key={friday}><span>{niceDate(friday)}</span><strong>No activity</strong></div>;
                return <a key={friday} href={`#week-${p.id}-${friday}`}><span>{niceDate(friday)}</span><strong>{w.t.closed}</strong><span>{METRICS.closed.read(w.t).note}</span></a>;
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
