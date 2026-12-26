import { niceDate } from '../rag/text.js';
import { digest, RULES } from '../rag/digest.js';
import Face from './Face.jsx';
import { Records } from './Profile.jsx';

const Person = ({ x }) => (
  <li><a className="note" href={x.href}><Face id={x.person} name={x.name} /><span><strong>{x.name}</strong><span>{x.text}</span></span></a></li>
);
const Topic = ({ t }) => (
  <li>
    <h3>{t.title}</h3>
    <p className="soft">{t.records.length} records from {t.people} {t.people === 1 ? 'person' : 'people'}, first on {niceDate(t.records[0].date)}</p>
    <Records list={t.records} who />
  </li>
);

export default function Digest({ index, tools }) {
  const d = digest(index, index.digest, tools);
  const monday = new Date(Date.parse(d.friday) + 3 * 864e5).toISOString().slice(0, 10);
  return (
    <main className="page digest" data-narrow>
      <h1>Monday digest</h1>
      <p className="soft">Sample of the email a manager gets on Monday, {niceDate(monday)}. It covers {niceDate(d.from)} to {niceDate(d.friday)}.</p>

      <h2>What changed</h2>
      {d.figures.length ? <dl className="stats">{d.figures.map((f) => <div key={f.name}><dt>{f.name}</dt><dd>{f.value} <small>{f.note}</small></dd><dd className="soft">{f.last}</dd></div>)}</dl> : <p className="soft">HubSpot is off in Tools, so there are no call figures.</p>}
      <ul className="strengths">{d.up.map((x) => <Person key={x.person} x={x} />)}{d.changed.map((t) => <Topic key={t.title} t={t} />)}</ul>

      <h2>Who needs attention</h2>
      {d.attention.length ? <ul className="strengths">{d.attention.map((x) => <Person key={x.person} x={x} />)}</ul> : <p className="soft">Nobody stands out this week.</p>}
      <p className="soft">People appear here after {RULES.missed} missed call backs in a week, or a close rate down {RULES.points} points.</p>

      <h2>What is stuck</h2>
      {d.stuck.length ? <ul className="strengths">{d.stuck.map((t) => <Topic key={t.title} t={t} />)}</ul> : <p className="soft">Nothing is stuck in the records from the tools that are on.</p>}
    </main>
  );
}
