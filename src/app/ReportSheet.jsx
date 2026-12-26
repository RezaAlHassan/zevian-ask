import { useEffect, useRef } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { niceDate } from '../rag/text.js';
import Face from './Face.jsx';

export default function ReportSheet({ index, id, cited, onClose }) {
  const ref = useRef(null);
  const report = index.data.reports.find((r) => r.id === id);
  useEffect(() => {
    const d = ref.current;
    if (report && !d.open) d.showModal();
    if (!report && d.open) d.close();
  }, [report]);
  const name = report && index.names[report.person];
  return (
    <dialog ref={ref} className="sheet" aria-label="Report" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {report ? (
        <div className="sheet-body">
          <div className="person">
            <Face id={report.person} name={name} />
            <div><h2>{name}</h2><p className="soft">{niceDate(report.date)}</p></div>
            <button type="button" className="icon" onClick={onClose} aria-label="Close report"><HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} /></button>
          </div>
          <p className="total"><strong>{report.score.toFixed(1)}</strong> out of 10 for {index.data.kpi.name}</p>
          {report.sections.map((s) => {
            const c = index.data.kpi.criteria.find((x) => x.id === s.criterion);
            return (
              <section key={s.criterion} data-cited={cited.includes(s.criterion) || undefined}>
                <div className="section-head"><h3>{c.name}</h3><span>{s.score.toFixed(1)}</span></div>
                <p>{s.text}</p>
                <p className="soft">Counts for {c.weight}% of the score.{cited.includes(s.criterion) ? ' Found by your question.' : ''}</p>
              </section>
            );
          })}
        </div>
      ) : null}
    </dialog>
  );
}
