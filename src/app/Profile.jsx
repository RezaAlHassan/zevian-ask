import { niceDate } from '../rag/text.js';
import { profile as figuresText } from '../rag/figures.js';
import { withLogos } from './ToolLogo.jsx';

export const Records = ({ list, who }) => (
  <details>
    <summary>See the records</summary>
    <ul>{list.map((c) => <li key={c.id}><a href={`#record-${c.id}`}><span className="soft">{who ? `${c.name}, ` : ''}{niceDate(c.date)}, {withLogos(c.label)}, {c.contact}</span><br />{c.text}</a></li>)}</ul>
  </details>
);

// Each strength is measured by the records that show it and the weeks they fall in.
export default function Profile({ index, profile: p }) {
  const { days, weeks } = index.data;
  const figures = figuresText(index, { people: [p.person], from: days[0].date, to: weeks.at(-1) }, p.person);
  return (
    <section className="profile" aria-label={`Profile of ${p.name}`}>
      {p.summary ? <p>{p.summary}</p> : <p>Some tools are off, so this profile shows only what the others hold.</p>}
      {p.strengths.length ? (
        <ul className="strengths">
          {p.strengths.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <span className="ticks" aria-hidden="true">{s.weeks.map((on, i) => <i key={weeks[i]} data-on={on || undefined} title={niceDate(weeks[i])} />)}</span>
              <p className="soft">{s.records.length} records in {s.count} of {weeks.length} weeks</p>
              <Records list={s.records} />
            </li>
          ))}
        </ul>
      ) : <p className="soft">No strength shows in enough records yet.</p>}
      <p className="soft">{figures}</p>
      <p className="soft">Built from {p.read} records. {p.strengths.length === 1 ? 'Only one strength has enough records so far. ' : ''}A strength needs at least 2 records.</p>
    </section>
  );
}
