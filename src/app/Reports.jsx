import { niceDate } from '../rag/text.js';
import { weeks } from './engine.js';
import Face from './Face.jsx';

export default function Reports({ index }) {
  const { people, reports, absences, kpi } = index.data;
  const dates = weeks(index);
  return (
    <main className="reports">
      <h1>Weekly reports</h1>
      <p className="soft">Scores out of 10 for {kpi.name}. Open one to read it.</p>
      {people.map((p) => {
        const mine = reports.filter((r) => r.person === p.id).sort((a, b) => a.date.localeCompare(b.date));
        const change = mine.at(-1).score - mine[0].score;
        return (
          <section key={p.id} aria-label={p.name}>
            <div className="person"><Face id={p.id} name={p.name} /><div><h2>{p.name}</h2><p className="soft">{p.title}</p></div></div>
            <p className="change">{Math.abs(change) < 0.5 ? 'Steady' : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change).toFixed(1)}`}</p>
            <div className="weeks">
              {dates.map((d) => {
                const r = mine.find((x) => x.date === d);
                if (!r) return <div key={d}><span>{niceDate(d)}</span><strong>{absences.some((a) => a.person === p.id && a.date === d) ? 'Leave' : 'None'}</strong></div>;
                return <a key={d} href={`#report-${r.id}`}><span>{niceDate(d)}</span><strong>{r.score.toFixed(1)}</strong></a>;
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
