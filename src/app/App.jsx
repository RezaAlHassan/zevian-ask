import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, MotionConfig, useReducedMotion } from 'motion/react';
import { UserIcon } from '@hugeicons/core-free-icons';
import GradientASCII from '../reactbits/GradientASCII.jsx';
import PromptBar from '../reactbits/PromptBar.jsx';
import RubberSegment from '../reactbits/RubberSegment.jsx';
import Turn from './Turn.jsx';
import Reports from './Reports.jsx';
import ReportSheet from './ReportSheet.jsx';
import { DEPTHS, followUps, hasTargets, loadIndex, periods, SAMPLE_TARGET, think } from './engine.js';

const IDEAS = ['Did anyone promise the wrong refund period?', "Why is Daniel's score dropping?", 'Who has the highest average score?', 'Who missed callbacks?'];
const COMMANDS = [
  { key: 'best', name: '/best', description: 'Who has the highest average score?', send: 'Who has the highest average score?' },
  { key: 'improved', name: '/improved', description: 'Who improved the most?', send: 'Who improved the most?' },
  { key: 'slipping', name: '/slipping', description: 'Who is slipping?', send: 'Who is slipping?' },
  { key: 'missing', name: '/missing', description: 'Who did not submit a report?', send: 'Who did not submit a report?' },
];
// Targets are optional: the question about them appears once one is saved.
const SET_TARGET = { key: 'target', name: '/target', description: SAMPLE_TARGET, send: SAMPLE_TARGET };
const BEHIND = { key: 'behind', name: '/behind', description: 'Who is behind target?', send: 'Who is behind target?' };
const COLORS = ['#1e3fd8', '#f6f8ff', '#a5b8ff', '#4a63f0'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const reportInHash = () => (location.hash.startsWith('#report-') ? location.hash.slice(8) : null);

export default function App() {
  const [index, setIndex] = useState(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState(location.hash === '#reports' ? 'reports' : 'ask');
  const [open, setOpen] = useState(null);
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);
  const last = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => { loadIndex().then(setIndex, () => setFailed(true)); }, []);
  useEffect(() => {
    const read = () => {
      setOpen(reportInHash());
      if (location.hash === '#reports') setView('reports');
      if (location.hash === '#ask') setView('ask');
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);

  const period = useMemo(() => (index ? periods(index) : []), [index]);
  const people = useMemo(() => index?.data.people.map((p) => ({ key: p.id, name: p.name, description: p.title, icon: UserIcon })) ?? [], [index]);
  const targeted = hasTargets();
  const commands = useMemo(() => [...COMMANDS, SET_TARGET, ...(targeted ? [BEHIND] : [])], [targeted]);
  const chatting = turns.length > 0;
  const patch = (id, change) => setTurns((list) => list.map((t) => (t.id === id ? { ...t, ...change } : t)));

  async function ask(question, { model, effort } = {}) {
    if (!index || busy) return;
    const id = ++run.current;
    const used = { period: model ?? period[0], effort: effort ?? 'Standard read' };
    setBusy(true);
    setTurns((list) => [...list, { id, question, used, steps: [], working: true }]);
    const { prep, steps, settled, answer } = think(index, question, used.period, used.effort);
    // The search takes a few milliseconds. Steps appear one by one so they can be read.
    for (let i = 1; i <= steps.length; i++) {
      if (run.current !== id) return;
      patch(id, { steps: steps.slice(0, i) });
      await wait(reduce ? 0 : 320);
    }
    const result = await answer;
    if (run.current !== id) return;
    patch(id, { prep, settled, answer: result, working: false });
    setBusy(false);
  }
  function stop() {
    run.current++;
    setTurns((list) => list.map((t) => (t.working ? { ...t, working: false, settled: 'Stopped by you', answer: { kind: 'declined', text: 'You stopped this answer.', cited: [] } } : t)));
    setBusy(false);
  }
  const reset = () => { run.current++; setTurns([]); setBusy(false); location.hash = 'ask'; };

  const lastTurn = turns.at(-1);
  useEffect(() => {
    last.current?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }, [lastTurn?.id, reduce]);

  const cited = useMemo(() => {
    const turn = [...turns].reverse().find((t) => t.answer?.cited?.includes(open));
    return turn?.prep?.hits.filter((h) => h.chunk.reportId === open).map((h) => h.chunk.criterion) ?? [];
  }, [turns, open]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="app" data-chatting={chatting || undefined} data-view={view}>
        {view === 'ask' ? (
          <div className="sky" aria-hidden="true" key={chatting ? 'strip' : 'full'}>
            <GradientASCII colors={COLORS} shape="horizon" cellSize={16} density={0.8} glow={0.2} speed={0.8} fontFamily='"Geist Mono Variable", ui-monospace, monospace' intro={!chatting} mouseInteraction={!chatting} />
          </div>
        ) : null}

        <header className="top">
          <button type="button" className="brand" onClick={reset} aria-label="Zevian Ask, start again"><picture><source media="(max-width: 600px)" srcSet="./logo-mark.png" width="34" height="36" /><img src="./logo-full.png" alt="" width="113" height="48" /></picture></button>
          <RubberSegment aria-label="View" items={[{ value: 'ask', label: 'Ask' }, { value: 'reports', label: 'Reports' }]} value={view} onChange={(v) => { location.hash = v; }} radius={14} />
          {chatting && view === 'ask' ? <button type="button" className="quiet" onClick={reset}>New chat</button> : <span className="quiet-space" />}
        </header>

        <main className="ask" hidden={view !== 'ask'}>
          {chatting ? (
            <div className="log" role="log" aria-label="Conversation">
              {turns.map((t, i) => (
                <div key={t.id} ref={i === turns.length - 1 ? last : null} className="turn" data-last={i === turns.length - 1 || undefined}>
                  <Turn index={index} turn={t} ideas={i === turns.length - 1 && t.answer ? followUps(index, t.question, t) : []} onAsk={(q) => ask(q, { model: t.used.period, effort: t.used.effort })} />
                </div>
              ))}
            </div>
          ) : (
            <motion.div className="hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}>
              <h1>What do you want to know about your team?</h1>
              <p>Every answer comes from their weekly reports and links to its source.</p>
            </motion.div>
          )}
          <div className="composer">
            {failed ? <p role="alert">The reports could not be loaded. Refresh the page to try again.</p> : null}
            {index ? (
              <PromptBar
                placeholder={chatting ? 'Ask a follow up' : 'Ask about your team'}
                inputLabel="Your question" plusLabel="Choose a person" modelLabel="Choose weeks" effortLabel="Choose how much to read"
                sources={people} commands={commands} models={period} efforts={Object.keys(DEPTHS)} defaultEffort="Standard read"
                busy={busy} onSend={ask} onStop={stop} width={720} sparkColor="#4f6dff" autoFocus={matchMedia('(pointer: fine)').matches} />
            ) : failed ? null : <div className="bar-wait" role="status">Loading the reports</div>}
            {!chatting && index ? <div className="ideas">{IDEAS.map((q) => <button type="button" key={q} onClick={() => ask(q)}>{q}</button>)}</div> : null}
            <p className="sample">Sample data. Every person, company and number here is invented.</p>
          </div>
        </main>

        {view === 'reports' && index ? <Reports index={index} /> : null}
        {index ? <ReportSheet index={index} id={open} cited={cited} onClose={() => { location.hash = view; }} /> : null}
      </div>
    </MotionConfig>
  );
}
