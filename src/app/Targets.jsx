// One target: each person's latest weekly figure, with a line on the bar where the target sits.
export default function Targets({ group }) {
  const top = Math.max(...group.rows.flatMap((r) => [r.target, r.value ?? 0])) * 1.05;
  const at = (n) => `${(n / top) * 100}%`;
  return (
    <section className="targets" aria-label={`Target: ${group.title}`}>
      <h3>{group.title} a week</h3>
      <ul>
        {group.rows.map((r) => (
          <li key={r.person} data-met={r.met}>
            {r.reportId ? <a href={`#report-${r.reportId}`}>{r.name}</a> : <span>{r.name}</span>}
            <div className="bar" data-met={r.met} aria-hidden="true"><i style={{ width: at(r.value ?? 0) }} /><b style={{ left: at(r.target) }} /></div>
            <span>{r.actual ? <>{r.actual} <span className="soft">{r.note}</span></> : <span className="soft">No figure</span>}</span>
            <span className="status">{r.met === null ? '' : r.met ? 'Met' : `${r.gap} short`}</span>
            <span className="weeks-met">{r.weeks ? `Target ${r.goal}. Met in ${r.weeksMet} of ${r.weeks} week${r.weeks === 1 ? '' : 's'} with a figure.` : `Target ${r.goal}.`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
