import { HugeiconsIcon } from '@hugeicons/react';
import { Calendar03Icon, CallIcon, Mail01Icon } from '@hugeicons/core-free-icons';
import Face from './Face.jsx';

const ICONS = { hubspot: CallIcon, gmail: Mail01Icon, calendar: Calendar03Icon };

export default function Tools({ index, on, onChange }) {
  const { tools, people, records, days } = index.data;
  const calls = days.reduce((n, d) => n + d.calls, 0).toLocaleString('en');
  return (
    <main className="page" data-narrow="">
      <h1>Connected tools</h1>
      <p className="soft">These connections are samples. No real account is linked. Turn a tool off and Ask stops using it.</p>
      {tools.map((t) => {
        const count = records.filter((r) => r.tool === t.id).length, active = on.includes(t.id);
        return (
          <section className="tool" key={t.id} aria-label={t.name}>
            <span className="tool-icon"><HugeiconsIcon icon={ICONS[t.id]} size={22} strokeWidth={1.8} /></span>
            <div><h2>{t.name}</h2><p className="soft">{t.saves}</p></div>
            <button type="button" className="switch" role="switch" aria-checked={active} aria-label={`Use ${t.name} in answers`} onClick={() => onChange(tools.map((x) => x.id).filter((id) => (id === t.id ? !active : on.includes(id))))} />
            <div className="tool-more">
              {t.owner === 'manager' ? <span>Connected once by the manager</span> : (
                <>
                  <span className="faces">{t.people.map((id) => <Face key={id} id={id} name={index.names[id]} />)}</span>
                  <span>Connected by {t.people.length} of {people.length} reps</span>
                </>
              )}
              <span>{t.id === 'hubspot' ? `${calls} calls, ${count} notes saved` : `${count} records saved`}</span>
            </div>
          </section>
        );
      })}
      <ul className="plain">
        <li>Zevian saves the figures, a short summary and where each record came from.</li>
        <li>Reps can see everything saved about them.</li>
      </ul>
    </main>
  );
}
