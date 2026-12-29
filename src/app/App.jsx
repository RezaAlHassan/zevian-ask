import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, MotionConfig, useReducedMotion } from 'motion/react';
import { UserIcon } from '@hugeicons/core-free-icons';
import GradientASCII from '../reactbits/GradientASCII.jsx';
import PromptBar from '../reactbits/PromptBar.jsx';
import RubberSegment from '../reactbits/RubberSegment.jsx';
import Turn from './Turn.jsx';
import Activity from './Activity.jsx';
import Digest from './Digest.jsx';
import Tools from './Tools.jsx';
import WeekSheet from './WeekSheet.jsx';
import { DEPTHS, followUps, hasTargets, indexFor, loadIndex, periods, PRODUCT, SAMPLE_TARGET, think } from './engine.js';

const IDEAS = PRODUCT ? ['What shipped this week?', 'Which designs are ready to build?', 'What are users reporting most?', 'Which customer problems keep coming back?'] : ['Did anyone promise the wrong refund period?', "Why is Daniel's close rate dropping?", 'Who closed the most calls?', 'Who missed call backs?'];
const COMMANDS = (PRODUCT ? [
  ['shipped', 'What shipped this week?'],
  ['ready', 'Which designs are ready to build?'],
  ['reported', 'What are users reporting most?'],
  ['requests', 'What are users asking for most?'],
  ['blocked', 'What is blocked?'],
] : [
  ['closed', 'Who closed the most calls?'],
  ['improved', 'Who improved the most?'],
  ['slipping', 'Who is slipping?'],
  ['callbacks', 'Who missed call backs?'],
  ['strengths', "What are Priya's strengths?"],
]).map(([key, send]) => ({ key, name: `/${key}`, description: send, send }));
// Targets are optional: the question about them appears once one is saved.
const SET_TARGET = { key: 'target', name: '/target', description: SAMPLE_TARGET, send: SAMPLE_TARGET };
const BEHIND = { key: 'behind', name: '/behind', description: 'Who is behind target?', send: 'Who is behind target?' };
const COLORS = ['#1e3fd8', '#f6f8ff', '#a5b8ff', '#4a63f0'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Digest and Activity are built from call figures, which the product sample does not have.
const VIEWS = PRODUCT ? ['ask', 'tools'] : ['ask', 'digest', 'activity', 'tools'];
const viewInHash = () => VIEWS.find((v) => location.hash === `#${v}`);
// #person-<id>, #record-<id> and #week-<person>-<friday> open the side sheet.
const sheetInHash = () => (/^#(record|week|person)-/.test(location.hash) ? location.hash.slice(1) : null);

export default function App() {
  const [index, setIndex] = useState(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState(viewInHash() ?? 'ask');
  const [open, setOpen] = useState(null);
  const [tools, setTools] = useState(null); // null: every tool is on.
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const shown = useRef(false); // The prompt bar measures itself, so it waits until Ask is first on screen.
  if (view === 'ask') shown.current = true;
  const run = useRef(0);
  const last = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => { loadIndex().then(setIndex, () => setFailed(true)); }, []);
  useEffect(() => {
    const read = () => {
      setOpen(sheetInHash());
      setView((v) => viewInHash() ?? v);
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);

  const period = useMemo(() => (index ? periods(index) : []), [index]);
  const people = useMemo(() => index?.data.people.map((p) => ({ key: p.id, name: p.name, description: p.title, icon: UserIcon })) ?? [], [index]);
  const targeted = hasTargets();
  const commands = useMemo(() => (PRODUCT ? COMMANDS : [...COMMANDS, SET_TARGET, ...(targeted ? [BEHIND] : [])]), [targeted]);
  const chatting = turns.length > 0;
  const patch = (id, change) => setTurns((list) => list.map((t) => (t.id === id ? { ...t, ...change } : t)));

  async function ask(question, { model, effort } = {}) {
    if (!index || busy) return;
    const id = ++run.current;
    const used = { period: model ?? period[0], effort: effort ?? 'Standard read' };
    setBusy(true);
    setTurns((list) => [...list, { id, question, used, steps: [], working: true }]);
    const on = tools ?? index.data.tools.map((t) => t.id);
    const source = await indexFor(index, question, used.period, on);
    if (run.current !== id) return;
    const { prep, steps, settled, answer } = think(source, question, used.period, used.effort, on);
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
          <RubberSegment aria-label="View" items={[{ value: 'ask', label: 'Ask' }, { value: 'digest', label: 'Digest' }, { value: 'activity', label: 'Activity' }, { value: 'tools', label: 'Tools' }].filter((x) => VIEWS.includes(x.value))} value={view} onChange={(v) => { location.hash = v; }} radius={14} />
          {chatting && view === 'ask' ? <button type="button" className="quiet" onClick={reset} aria-label="New chat">New<span> chat</span></button> : <span className="quiet-space" />}
        </header>

        <main className="ask" hidden={view !== 'ask'}>
          {chatting ? (
            <div className="log" role="log" aria-label="Conversation">
              {turns.map((t, i) => (
                <div key={t.id} ref={i === turns.length - 1 ? last : null} className="turn" data-last={i === turns.length - 1 || undefined}>
                  <Turn index={index} turn={t} ideas={i === turns.length - 1 && t.answer ? followUps(index, t.question, t, turns.map((x) => x.question)) : []} onAsk={(q) => ask(q, { model: t.used.period, effort: t.used.effort })} />
                </div>
              ))}
            </div>
          ) : (
            <motion.div className="hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}>
              <h1>What do you want to know about your {PRODUCT ? 'product' : 'team'}?</h1>
              <p>Every answer comes from the tools {PRODUCT ? 'your team already uses' : 'they already use'} and links to its source.</p>
            </motion.div>
          )}
          <div className="composer">
            {failed ? <p role="alert">The activity could not be loaded. Refresh the page to try again.</p> : null}
            {index && shown.current ? (
              <PromptBar
                placeholder={chatting ? 'Ask a follow up' : `Ask about your ${PRODUCT ? 'product' : 'team'}`}
                inputLabel="Your question" plusLabel="Choose a person" modelLabel="Choose weeks" effortLabel="Choose how much to read"
                sources={people} commands={commands} models={period} efforts={Object.keys(DEPTHS)} defaultEffort="Standard read"
                busy={busy} onSend={ask} onStop={stop} width={720} sparkColor="#4f6dff" autoFocus={matchMedia('(pointer: fine)').matches} />
            ) : failed ? null : <div className="bar-wait" role="status">Loading the activity</div>}
            {!chatting && index ? <div className="ideas">{IDEAS.map((q) => <button type="button" key={q} onClick={() => ask(q)}>{q}</button>)}</div> : null}
            <p className="sample">Sample data. Every person, company and number here is invented.</p>
          </div>
        </main>

        {view === 'digest' && index ? <Digest index={index} tools={tools ?? index.data.tools.map((t) => t.id)} /> : null}
        {view === 'activity' && index ? <Activity index={index} /> : null}
        {view === 'tools' && index ? <Tools index={index} on={tools ?? index.data.tools.map((t) => t.id)} onChange={setTools} /> : null}
        {index ? <WeekSheet index={index} tools={tools ?? index.data.tools.map((t) => t.id)} open={open} onClose={() => { location.hash = view; }} /> : null}
      </div>
    </MotionConfig>
  );
}
