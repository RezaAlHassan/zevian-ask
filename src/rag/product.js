// Lists and counts for the product team sample: what shipped, what is ready to build, what users write about most.
// Everything here is read from the status and the topic of each record, never from the language model.
import { inside } from './retrieve.js';
import { content, MONTHS, niceDate } from './text.js';

export const isProduct = (index) => index.data.sample === 'product';
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const PLATFORMS = [['Android', /\bandroid\b/], ['iOS', /\b(ios|iphone|ipad)\b/], ['web', /\b(web|website|site|browser)\b/]];
const STATES = [
  { state: 'blocked', when: /\b(blocked|blockers?|blocking|stuck|on hold|held up|waiting (on|for))\b/, say: (n) => `${plural(n, 'item')} ${n === 1 ? 'is' : 'are'} blocked` },
  { state: 'review', when: /\b(in|under|needs?|for|awaiting) (review|feedback|comments)\b/, say: (n) => `${plural(n, 'design')} ${n === 1 ? 'is' : 'are'} in review` },
  { state: 'ready', when: /\b(ready|approved|hand(ed)? ?(off|over)|(can|to) (be )?(build|built|develop\w*|implement\w*))\b/, say: (n) => `${plural(n, 'design')} ${n === 1 ? 'is' : 'are'} ready to build` },
  { state: 'shipped', when: /\b(ship(s|ped|ping)?|releas\w+|launch\w*|deploy\w*|(went|gone|go|is|are) live|came out|new in)\b/, say: (n) => `${plural(n, 'change')} shipped`, dated: true },
  { state: 'building', when: /\b(in progress|under ?way|being (built|made|developed|worked on)|(are|is) (we|the team|everyone) (building|working on|developing|making)|working on)\b/, say: (n) => `${plural(n, 'change')} ${n === 1 ? 'is' : 'are'} in progress` },
  { state: 'open', when: /\b(bugs?|open issues?)\b/, say: (n) => `${plural(n, 'bug')} ${n === 1 ? 'is' : 'are'} open` },
];
const MOST = /\b(most|top|common\w*|often|biggest|main|frequent\w*|keeps?|keep on|recurr\w+|repeat\w*|again)\b/;
const USERS = /\b(users?|customers?|clients?|reviews?|support|complain\w*|complaints?|report\w*|request\w*|ask\w*|problems?|issues?|feedback)\b/;
const REQUEST = /\b(request\w*|wants?|wish\w*|features?|ask(ing|ed)? for|need)\b/;
const PROBLEM = /\b(problems?|issues?|report\w*|complain\w*|bugs?|broken|trouble)\b/;
// Words these questions may hold. Any other word is a topic, and the search answers it.
const PLAIN = new RegExp(`^(${[...PLATFORMS.map((p) => p[1]), MOST, USERS, REQUEST, PROBLEM].map((r) => r.source).join('|')}|blocked|blockers?|blocking|stuck|hold|held|waiting|on|under|needs?|awaiting|comments|ready|approved|hand\\w*|off|over|build|built|building|develop\\w*|implement\\w*|ship\\w*|releas\\w*|launch\\w*|deploy\\w*|live|went|gone|go|came|out|new|progress|way|being|working|work|worked|making|bugs?|next|plans?|planned|priorit\\w*|roadmap|should|summar\\w*|recap|overview|going|changed|not|hasnt|havent|isnt|arent|didnt|open|still|left|known|now|right|currently|current|yet|already|all|every|everything|items?|changes?|updates?|versions?|designs?|designers?|screens?|mockups?|apps?|product|products|mobile|phones?|latest|recent\\w*|newest|last|june|july|month|today|day|days|so|far|whats|whos|happens|coming|come|back|up|see|seeing|hear|hearing|writing|write|raising|raise|mostly|time|times|many|much|number|start|started|next|developers?|engineers?|engineering|figma|github|gmail|google|play|email|emails|store|both|\\d+)$`);

function platformsIn(q) { return PLATFORMS.filter(([, re]) => re.test(q)).map(([name]) => name); }
const onPlatform = (c, list) => !list.length || (c.on ?? '').split(' ').some((x) => list.includes(x)) || (c.on === 'web and phones');
const quote = (c) => ({ id: c.id, person: c.person, name: c.name, date: c.date, label: c.label, contact: c.contact, text: c.text, mark: '' });

function when(index, scope) {
  const { weeks } = index.data;
  if (scope.from === scope.to) return `on ${niceDate(scope.from)}`;
  const week = weeks.find((w) => w === scope.to);
  if (week && (Date.parse(scope.to) - Date.parse(scope.from)) / 864e5 === 4) return `in the week ending ${niceDate(week)}`;
  return `from ${niceDate(scope.from)} to ${niceDate(scope.to < weeks.at(-1) ? scope.to.replace(/06-31$/, '06-30') : weeks.at(-1))}`;
}

// How far the team is with a topic, from the design and the code that name it.
function progress(index, scope, topic, reports) {
  const linked = index.chunks.filter((c) => c.topic === topic && c.state && scope.tools.includes(c.tool)).sort((a, b) => b.date.localeCompare(a.date));
  const by = (state) => linked.find((c) => c.state === state);
  const done = by('shipped');
  if (done) {
    const since = reports.filter((r) => r.date > done.date).length;
    return `Shipped on ${niceDate(done.date)}${since ? `, ${plural(since, 'report')} since` : ''}`;
  }
  if (by('blocked')) return 'Fix is blocked';
  if (by('building')) return 'In progress';
  return by('ready') ? 'Design is ready to build' : '';
}

export function productAnswer(index, question, scope) {
  const q = question.toLowerCase().replace(/['’]s\b/g, '').replace(/[’']/g, '');
  const names = new Set([...index.data.people.flatMap((p) => p.name.toLowerCase().split(' ')), ...MONTHS.map((m) => m.toLowerCase())]);
  if (content(q).some((w) => !names.has(w) && !PLAIN.test(w))) return null;
  const on = platformsIn(q), place = on.length ? ` ${on.includes('web') && on.length === 1 ? 'on the web' : `in the ${and(on)} app${on.length > 1 ? 's' : ''}`}` : '';
  const say = (text, rest = {}) => ({ kind: 'list', text, cited: [], count: 0, ...rest });
  const pool = index.chunks.filter((c) => inside(scope, c));
  const newest = (list) => list.toSorted((a, b) => b.date.localeCompare(a.date) || a.contact.localeCompare(b.contact));

  if (/\b(next|plans?|planned|priorit\w*|roadmap)\b/.test(q)) {
    const plans = newest(pool.filter((c) => c.kind === 'meeting' && c.contact === 'Team')).slice(0, 2);
    return plans.length ? say('The newest team meetings hold the plan.', { count: pool.length, noun: ['record', 'records'], quotes: plans.map(quote) }) : null;
  }
  if (/\b(why|how(?! many)|should)\b/.test(q)) return null;
  if (/\b(summar\w*|happen\w*|recap|overview|going on|changed)\b/.test(q) && !scope.named.length) {
    const of = (state) => pool.filter((c) => c.state === state && onPlatform(c, on)), users = pool.filter((c) => c.topic && !c.state && onPlatform(c, on)).length;
    const parts = [of('shipped').length && `${plural(of('shipped').length, 'change')} shipped`, of('ready').length && `${plural(of('ready').length, 'design')} became ready to build`,
      of('open').length && `${plural(of('open').length, 'bug')} came in`, users && `users sent ${plural(users, 'message')}`].filter(Boolean);
    if (parts.length) return say(`${and(parts)}${place} ${when(index, scope)}.`.replace(/^u/, 'U'), { count: pool.length, noun: ['record', 'records'], quotes: newest([...of('shipped'), ...of('ready')]).slice(0, 6).map(quote) });
  }
  if (/\b(not|hasnt|havent|isnt|arent|didnt)\b/.test(q)) {
    const left = newest(pool.filter((c) => ['building', 'ready', 'review', 'blocked'].includes(c.state) && onPlatform(c, on)));
    if (!/\b(ship\w*|releas\w*|launch\w*|live|done|finished|built)\b/.test(q) || !left.length) return null;
    return say(`${plural(left.length, 'item')} ${left.length === 1 ? 'has' : 'have'} not shipped yet: ${and(left.map((c) => c.contact))}.`, { count: pool.length, noun: ['record', 'records'], quotes: left.slice(0, 6).map(quote) });
  }

  if (USERS.test(q) && (MOST.test(q) || /\b(requests?|complaints?|feedback)\b/.test(q))) {
    const type = PROBLEM.test(q) ? 'problem' : REQUEST.test(q) && !/\bsupport\b/.test(q) ? 'request' : null;
    const back = /\b(keeps?|recurr\w+|repeat\w*|again|back)\b/.test(q);
    const { topics } = index.data;
    // Reports are saved by the person on support, so a named teammate does not narrow them.
    const reports = index.chunks.filter((c) => c.topic && !c.state && scope.tools.includes(c.tool) && c.date >= scope.from && c.date <= scope.to && onPlatform(c, on) && (!type || topics[c.topic].type === type));
    const weekOf = (c) => index.data.weeks.find((w) => w >= c.date);
    const rows = Object.keys(topics).map((id) => ({ id, list: reports.filter((r) => r.topic === id) })).filter((x) => x.list.length > (back ? 1 : 0))
      .map((x) => ({ ...x, weeks: new Set(x.list.map(weekOf)).size })).filter((x) => !back || x.weeks > 1).sort((a, b) => b.list.length - a.list.length);
    if (!rows.length) return { kind: 'declined', cited: [], text: `There are no ${type === 'request' ? 'requests' : 'reports'} from users ${when(index, scope)}${place}.` };
    const unit = type === 'request' ? 'request' : type === 'problem' ? 'report' : 'message';
    const top = rows.filter((x) => x.list.length === rows[0].list.length);
    const low = (x) => topics[x.id].name.replace(/^\w/, (l) => l.toLowerCase()), many = top.length > 1;
    const thing = { problem: 'reported problem', request: 'requested feature' }[type];
    const lead = back ? `${plural(rows.length, type === 'request' ? 'request' : type ? 'problem' : 'topic')} came back in more than one week. The most frequent is ${low(rows[0])}, in ${rows[0].weeks} different weeks.`
      : `${thing ? `The most ${thing}` : 'The topic users write about most'}${place}${many ? ' is a tie between' : ' is'} ${and(top.map(low))}, with ${plural(top[0].list.length, unit)}${many ? ' each' : ''} ${when(index, scope)}.`;
    return say(lead, {
      count: reports.length, noun: ['message from users', 'messages from users'],
      groups: [{ measure: 'topics', title: { problem: 'Problems users report', request: 'What users ask for' }[type] ?? 'What users write about',
        rows: rows.map((x) => ({ person: x.id, name: topics[x.id].name, value: x.list.length, actual: String(x.list.length), note: back ? `in ${x.weeks} weeks` : x.list.length === 1 ? unit : `${unit}s`, detail: progress(index, scope, x.id, x.list) })) }],
      quotes: top[0].list.toSorted((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map(quote) });
  }

  const kind = STATES.find((s) => s.when.test(q));
  if (!kind) return null;
  // "What is Elin working on?" is about one person, so that person's newest records answer it.
  if (kind.state === 'building' && scope.named.length) return null;
  const designs = /\b(designs?|screens?|mockups?)\b/.test(q), state = designs && kind.state === 'shipped' ? 'built' : kind.state;
  // "Which designs shipped?" and "Which bugs are blocked?" stay within that kind of record.
  const found = pool.filter((c) => c.state === state && onPlatform(c, on) && (!designs || c.kind === 'design')).sort((a, b) => b.date.localeCompare(a.date) || a.contact.localeCompare(b.contact));
  if (designs && !found.length) return null;
  const who = scope.named.length ? ` by ${and(scope.people.map((p) => index.names[p]))}` : '';
  if (!found.length) return { kind: 'declined', cited: [], text: `Nothing ${{ shipped: 'shipped', ready: 'became ready to build', blocked: 'was blocked', review: 'went into review', building: 'was in progress', open: 'was reported as an open bug' }[kind.state]}${place}${who} ${when(index, scope)}.` };
  const twice = (c) => found.filter((x) => x.contact === c.contact).length > 1;
  const list = found.slice(0, 6), title = (c) => (twice(c) ? `${c.contact} (${c.on})` : c.contact);
  const narrowed = kind.dated || scope.from !== index.data.start || scope.to < index.data.weeks.at(-1);
  const lead = state === 'built' ? `${plural(found.length, 'design')} ${found.length === 1 ? 'is' : 'are'} built` : kind.say(found.length);
  return say(`${lead}${place}${who}${narrowed ? ` ${when(index, scope)}` : ''}${found.length > list.length ? `. The newest are ` : ': '}${and(list.map(title))}.`,
    { count: pool.length, noun: ['record', 'records'], quotes: list.map(quote) });
}
