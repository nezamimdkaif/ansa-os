// ANSA Studio app shell, drawn after the team's design (client/public/assets/ansa-studio-hero.jpg):
// Spaceborn sidebar with the ANSA robot, top bar, Home dashboard and the ANSA panel on the right.
import { useEffect, useState } from 'react';
import { useThumb } from '../../three/thumbs';

// ---------------------------------------------------------------- brand
// The Spaceborn orbit mark as drawn in the team's design: a thick ring broken twice, a dot at each break.
export function OrbitMark({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <path d="M14.07 4.27A8 8 0 0 0 6.34 17.66" />
      <path d="M9.93 19.73A8 8 0 0 0 17.66 6.34" />
      <circle cx="17.66" cy="6.34" r="1.9" fill="currentColor" stroke="none" />
      <circle cx="6.34" cy="17.66" r="1.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

// The ANSA robot, cut from the team's own design image (client/public/assets/ansa-studio-hero.jpg).
export function Mascot({ className = 'w-24' }) {
  return <img src="/assets/ansa-robot.png" alt="ANSA" draggable="false" className={`${className} h-auto select-none mix-blend-multiply`} />;
}

// ---------------------------------------------------------------- icons (line, 24px)
const P = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  plus: 'M12 5v14M5 12h14',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
  book: 'M3 5a2 2 0 0 1 2-2h5v17H5a2 2 0 0 0-2 2zM21 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z',
  play: 'M7 4l13 8-13 8z',
  box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  puzzle: 'M9 3h4v3a2 2 0 1 0 4 0V3h4v6h-3a2 2 0 1 0 0 4h3v8h-6v-3a2 2 0 1 0-4 0v3H5v-8h3a2 2 0 1 0 0-4H5V3z',
  rocket: 'M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 15l-3-3c2-6 7-9 14-9 0 7-3 12-9 14zM15 9h.01',
  pulse: 'M3 12h4l3-8 4 16 3-8h4',
  doc: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  arrowR: 'M5 12h14M13 6l6 6-6 6',
  chevR: 'M9 6l6 6-6 6', chevL: 'M15 6l-6 6 6 6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  bulb: 'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z',
  check: 'M4 12l5 5L20 6',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  chip: 'M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4',
  x: 'M6 6l12 12M18 6L6 18',
};
export const Icon = ({ n, className = 'w-4 h-4', sw = 1.7 }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d={P[n]} /></svg>
);

// ---------------------------------------------------------------- sidebar
export const NAV_MAIN = [
  { id: 'home', t: 'Home', i: 'home' }, { id: 'new', t: 'New Project', i: 'plus' }, { id: 'projects', t: 'Projects', i: 'folder' },
  { id: 'machines', t: 'Machines', i: 'layers' }, { id: 'research', t: 'Research', i: 'book' }, { id: 'simulations', t: 'Simulations', i: 'play' },
  { id: 'robobench', t: 'RoboBench', i: 'box' }, { id: 'modules', t: 'Module Library', i: 'grid' }, { id: 'extensions', t: 'Extensions', i: 'puzzle' },
];
export const NAV_TOOLS = [
  { id: 'builds', t: 'Builds & Deployments', i: 'rocket' }, { id: 'monitoring', t: 'Monitoring', i: 'pulse' },
  { id: 'docs', t: 'Documentation', i: 'doc' }, { id: 'settings', t: 'Settings', i: 'gear' },
];

export function Sidebar({ active, onNav }) {
  const item = (x) => (
    <button key={x.id} onClick={() => onNav(x.id)}
      className={`w-full flex items-center gap-3 px-3 py-[7px] rounded-lg text-[13px] transition-colors ${active === x.id ? 'bg-zinc-950 text-white' : 'text-zinc-800 hover:bg-zinc-100'}`}>
      <Icon n={x.i} className="w-[17px] h-[17px]" />{x.t}
    </button>
  );
  return (
    <aside className="w-[232px] shrink-0 border-r border-zinc-200 bg-white flex flex-col">
      <div className="h-14 px-5 flex items-center gap-2 text-zinc-950">
        <OrbitMark className="w-[22px] h-[22px]" /><span className="font-sans font-semibold text-[17px] tracking-tight">Spaceborn</span>
      </div>
      <div className="px-4 pt-3 pb-4 flex items-center gap-3">
        <Mascot className="w-16 shrink-0" />
        <div>
          <div className="font-display font-bold text-[15px] text-zinc-950 leading-tight">ANSA Studio</div>
          <div className="text-[11px] text-zinc-500">by Spaceborn</div>
          <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full border border-zinc-200 text-[10px] text-zinc-700">v0.2</span>
        </div>
      </div>
      <nav className="px-3 space-y-0.5 overflow-y-auto">
        {NAV_MAIN.map(item)}
        <div className="h-4" />
        {NAV_TOOLS.map(item)}
      </nav>
      <div className="mt-auto p-3">
        <div className="rounded-xl border border-zinc-200 px-3 py-2.5 flex items-center gap-3">
          <OrbitMark className="w-7 h-7 shrink-0 text-zinc-950" />
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-zinc-950 leading-tight">ANSA Studio</div>
            <div className="text-[11px] italic text-zinc-500 leading-tight">Build Beyond Limits.</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

const ago = (t) => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? `${Math.round(s / 60)}m ago` : s < 86400 ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 86400)}d ago`; };

function useOutside(open, close) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    const onDown = (e) => !e.target.closest?.('[data-pop]') && close();
    window.addEventListener('keydown', onKey); window.addEventListener('mousedown', onDown);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mousedown', onDown); };
  }, [open]);
}

// Top bar: back/forward, page path, search (pages, steps and parts), notifications (real activity), account.
export function TopBar({ crumb, items = [], onPick, recent = [], seenAt = 0, onSeen }) {
  const [pop, setPop] = useState(null); // 'search' | 'bell' | 'me'
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  useOutside(!!pop, () => setPop(null));
  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPop('search'); setQ(''); } };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = items.filter((it) => words.every((w) => (it.label + ' ' + (it.sub || '') + ' ' + it.kind).toLowerCase().includes(w))).slice(0, 9);
  const unread = recent.filter((r) => r.at > seenAt).length;
  const pick = (it) => { setPop(null); setQ(''); onPick(it); };
  const btn = 'w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100';
  return (
    <header className="h-14 shrink-0 border-b border-zinc-200 bg-white flex items-center px-5 gap-3 relative z-30">
      <div className="flex items-center rounded-md bg-zinc-100 px-0.5">
        <button onClick={() => window.history.back()} className="w-6 h-6 flex items-center justify-center text-zinc-600 hover:text-zinc-950" title="Back"><Icon n="chevL" className="w-3.5 h-3.5" /></button>
        <button onClick={() => window.history.forward()} className="w-6 h-6 flex items-center justify-center text-zinc-600 hover:text-zinc-950" title="Forward"><Icon n="chevR" className="w-3.5 h-3.5" /></button>
      </div>
      <span className="ml-2 text-[13px] font-medium text-zinc-900 truncate">{crumb}</span>
      <div className="ml-auto flex items-center gap-2 text-zinc-700">
        <div className="relative" data-pop>
          <button className={btn} title="Search (Ctrl+K)" onClick={() => { setPop(pop === 'search' ? null : 'search'); setQ(''); setHi(0); }}><Icon n="search" className="w-[18px] h-[18px]" /></button>
          {pop === 'search' && (
            <div className="absolute right-0 top-10 w-[420px] rounded-xl border border-zinc-200 bg-white shadow-xl p-2">
              <input autoFocus value={q} placeholder="Search pages, steps and parts…"
                onChange={(e) => { setQ(e.target.value); setHi(0); }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, hits.length - 1)); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
                  if (e.key === 'Enter' && hits[hi]) pick(hits[hi]);
                }}
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 border border-zinc-200 text-[13px] outline-none focus:border-zinc-400" />
              <div className="mt-1 max-h-80 overflow-auto">
                {hits.length === 0 ? <div className="px-3 py-3 text-[12px] text-zinc-400">No matches.</div> : hits.map((it, i) => (
                  <button key={it.kind + it.id} onMouseEnter={() => setHi(i)} onClick={() => pick(it)}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 ${i === hi ? 'bg-zinc-100' : ''}`}>
                    <span className="text-[10px] font-mono uppercase text-zinc-400 w-14 shrink-0">{it.kind}</span>
                    <span className="min-w-0"><span className="block text-[13px] text-zinc-900 truncate">{it.label}</span>{it.sub && <span className="block text-[11px] text-zinc-500 truncate">{it.sub}</span>}</span>
                  </button>
                ))}
              </div>
              <div className="px-3 pt-1.5 text-[10px] text-zinc-400">↑ ↓ to move · Enter to open · Esc to close</div>
            </div>
          )}
        </div>
        <div className="relative" data-pop>
          <button className={btn} title="Notifications" onClick={() => { setPop(pop === 'bell' ? null : 'bell'); onSeen?.(); }}>
            <span className="relative"><Icon n="bell" className="w-[18px] h-[18px]" />{unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-zinc-900" />}</span>
          </button>
          {pop === 'bell' && (
            <div className="absolute right-0 top-10 w-80 rounded-xl border border-zinc-200 bg-white shadow-xl p-3">
              <div className="text-[12px] font-semibold text-zinc-950 mb-2">Notifications</div>
              {recent.length === 0 ? <div className="text-[12px] text-zinc-400">Nothing yet.</div> : (
                <div className="space-y-2 max-h-72 overflow-auto">
                  {recent.slice(0, 12).map((r, i) => (
                    <div key={i} className="flex gap-2 text-[12px]">
                      <Icon n={r.ok === false ? 'x' : 'check'} className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${r.ok === false ? 'text-rose-600' : 'text-emerald-600'}`} />
                      <span className="flex-1 text-zinc-700">{r.t}</span><span className="text-[11px] text-zinc-400 shrink-0">{ago(r.at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="relative" data-pop>
          <button onClick={() => setPop(pop === 'me' ? null : 'me')} className="w-7 h-7 rounded-full bg-zinc-900 text-white text-[10px] font-semibold flex items-center justify-center ml-1" title="Account">AK</button>
          {pop === 'me' && (
            <div className="absolute right-0 top-10 w-64 rounded-xl border border-zinc-200 bg-white shadow-xl p-1.5 text-[12px]">
              <div className="px-3 py-2"><div className="font-semibold text-zinc-950">Local workspace</div><div className="text-[11px] text-zinc-500">Projects and activity are saved in this browser.</div></div>
              <button onClick={() => pick({ kind: 'page', id: 'projects' })} className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-100">Projects</button>
              <button onClick={() => pick({ kind: 'page', id: 'settings' })} className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-100">Settings</button>
              <a href="/" className="block px-3 py-2 rounded-lg hover:bg-zinc-100">Spaceborn website</a>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------- home
function CatCard({ model, opts, label, onClick, off }) {
  const url = useThumb(model, opts, 220);
  return (
    <button onClick={onClick} className={`rounded-xl border border-zinc-200 bg-white hover:border-zinc-400 hover:shadow-sm transition-all p-2 text-left ${off ? 'opacity-90' : ''}`}>
      <div className="h-24 flex items-center justify-center">{url ? <img src={url} alt="" className="h-full object-contain" /> : <span className="w-3 h-3 rounded-full bg-zinc-200 animate-pulse" />}</div>
      <div className="flex items-center justify-between gap-1 px-1.5 pb-1 pt-1 text-[12px] font-medium text-zinc-900"><span className="truncate">{label}</span><Icon n="arrowR" className="w-3.5 h-3.5 shrink-0" /></div>
    </button>
  );
}

function Moon() {
  return (
    <svg className="pointer-events-none absolute -right-36 -top-12 w-[340px] h-[250px] z-0 opacity-90" viewBox="0 0 360 260" fill="none">
      <defs>
        <radialGradient id="moon" cx="35%" cy="35%" r="70%"><stop offset="0" stopColor="#fafafa" /><stop offset=".7" stopColor="#e7e7ea" /><stop offset="1" stopColor="#d4d4d8" /></radialGradient>
        <linearGradient id="fade" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="1" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <path d="M20 120 Q170 10 360 40" stroke="#e4e4e7" strokeWidth="1" />
      <path d="M60 175 Q200 60 360 95" stroke="#ececee" strokeWidth="1" />
      <circle cx="150" cy="58" r="5" fill="#a1a1aa" /><circle cx="70" cy="150" r="3" fill="#d4d4d8" />
      <circle cx="300" cy="150" r="105" fill="url(#moon)" />
      {[[255, 110, 12], [300, 85, 7], [330, 140, 16], [270, 175, 9], [315, 200, 6], [240, 150, 5], [285, 130, 4]].map(([x, y, r]) => (
        <g key={`${x}${y}`}><circle cx={x} cy={y} r={r} fill="#d9d9dd" /><circle cx={x - r * 0.2} cy={y - r * 0.2} r={r * 0.75} fill="#e9e9ec" /></g>
      ))}
    </svg>
  );
}

// 05-11 morning, 12-16 afternoon, 17-04 evening (after midnight is still 'evening', not morning).
const greeting = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Good morning.' : h >= 12 && h < 17 ? 'Good afternoon.' : 'Good evening.'; };

export function HomePage({ onNav, onCreate, onAsk, note }) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  const listen = () => {
    if (!SR) return;
    const r = new SR(); r.lang = 'en-US'; r.interimResults = false;
    r.onresult = (e) => setText((t) => `${t} ${e.results[0][0].transcript}`.trim());
    r.onend = () => setListening(false);
    setListening(true); r.start();
  };
  const [hello, setHello] = useState(greeting);
  useEffect(() => { const t = setInterval(() => setHello(greeting()), 60000); return () => clearInterval(t); }, []);
  const eco = [
    { t: 'ANSA', d: 'Autonomy software platform', i: 'cube', to: 'new' }, { t: 'Certainty', d: 'Unified simulation platform', i: 'play', to: 'simulations' },
    { t: 'RoboBench', d: 'Modular simulator ecosystem', i: 'box', to: 'robobench' }, { t: 'Spaceborn Hardware', d: 'Dev boards, ELARA FCs, ARIA ESCs, HPU (future)', i: 'chip', to: 'machines' },
    { t: 'Extensions', d: 'Tools, integrations and external APIs', i: 'puzzle', to: 'extensions' },
  ];
  return (
    <div className="max-w-[1000px] mx-auto">
      <div className="relative flex items-center gap-6 pt-4">
        <Mascot className="w-36 shrink-0 relative z-10" />
        <div className="relative z-10 pr-24">
          <h1 className="font-display font-bold text-[28px] leading-tight text-zinc-950">{hello}<br />What are we building today?</h1>
          <p className="text-[12px] text-zinc-500 mt-2">Describe your idea, and ANSA will help you research, plan, build, simulate, test and deploy it.</p>
        </div>
        <Moon />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); onAsk(text); }}
        className="mt-6 flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 shadow-[0_4px_20px_-8px_rgba(0,0,0,0.12)]">
        <Icon n="sparkle" className="w-4 h-4 text-zinc-500" />
        <input name="q" value={text} onChange={(e) => setText(e.target.value)} placeholder="Describe your machine, idea or engineering problem..." className="flex-1 text-[13px] outline-none bg-transparent placeholder:text-zinc-400" />
        <button type="button" onClick={listen} disabled={!SR} title={SR ? 'Speak your idea' : 'Voice input is not supported in this browser (try Chrome)'}
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${listening ? 'bg-rose-50 text-rose-600' : 'text-zinc-500 hover:bg-zinc-100'} disabled:opacity-40`}><Icon n="mic" className="w-4 h-4" /></button>
        <button className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center" title="Send"><Icon n="send" className="w-4 h-4" /></button>
      </form>
      {note && <p className="mt-2 text-[12px] text-amber-700">{note}</p>}

      <div className="mt-4 flex flex-wrap justify-center gap-3">
        {[['Build a Machine', 'cube', 'new'], ['Research an Idea', 'book', 'research'], ['Start a Simulation', 'play', 'simulations']].map(([t, i, to]) => (
          <button key={t} onClick={() => onNav(to)} className="px-5 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-[12px] font-medium text-zinc-800 flex items-center gap-2"><Icon n={i} />{t}</button>
        ))}
      </div>
      <div className="mt-4 flex justify-center">
        <button onClick={() => onNav('new')} className="px-6 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-[12px] font-medium flex items-center gap-2"><Icon n="plus" />Create New Project</button>
      </div>

      <section className="mt-7 rounded-2xl border border-zinc-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3"><Icon n="cube" className="w-6 h-6" /><div><div className="text-[15px] font-semibold text-zinc-950">Create Something New</div><div className="text-[11px] text-zinc-500">Start building an autonomous machine with ANSA.</div></div></div>
          <div className="flex gap-2">
            <button onClick={() => onCreate('demo')} className="px-3 py-1.5 rounded-lg border border-zinc-200 text-[11px] hover:bg-zinc-50">From Template</button>
            <button onClick={() => onNav('new')} className="px-3 py-1.5 rounded-lg border border-zinc-200 text-[11px] hover:bg-zinc-50">Describe to ANSA</button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-5 gap-3">
          <CatCard model="drone" opts={{ frame: 'quad_x', propInch: 10, frameMm: 450 }} label="UAV / Drones" onClick={() => onCreate('drone')} />
          <CatCard model="rover" label="Ground Vehicles" onClick={() => onCreate('rover')} off />
          <CatCard model="humanoid" label="Humanoid Robots" onClick={() => onCreate('humanoid')} off />
          <CatCard model="arm" label="Industrial Robotics" onClick={() => onCreate('arm')} off />
          <CatCard model="custom" label="Custom Machines" onClick={() => onCreate('custom')} off />
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-zinc-200 p-4 mb-6">
        <div className="flex items-center gap-3"><OrbitMark className="w-6 h-6" /><div><div className="text-[15px] font-semibold text-zinc-950">The Spaceborn Ecosystem</div><div className="text-[11px] text-zinc-500">A connected platform to design, build, simulate and deploy autonomous systems.</div></div></div>
        <div className="mt-4 grid grid-cols-5 gap-3">
          {eco.map((e) => (
            <button key={e.t} onClick={() => onNav(e.to)} className="text-left rounded-xl border border-zinc-200 p-3 hover:border-zinc-400">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-zinc-950"><Icon n={e.i} />{e.t}</div>
              <div className="text-[11px] text-zinc-500 mt-1 leading-snug">{e.d}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- right panel (ANSA)
function DeskScene() {
  return (
    <div className="flex justify-center py-1">
      <img src="/assets/ansa-robot-desk.png" alt="ANSA at work" draggable="false" className="w-56 h-auto select-none mix-blend-multiply" />
    </div>
  );
}

export function AnsaPanel({ online, activity, project, suggestions, recent, children, onNav }) {
  const [all, setAll] = useState(false);
  return (
    <aside className="hidden xl:flex w-[300px] shrink-0 border-l border-zinc-200 bg-white flex-col overflow-y-auto p-4 gap-3 [&>*]:shrink-0">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <OrbitMark className="w-7 h-7 shrink-0" />
          <div><div className="font-display font-bold text-[15px] text-zinc-950 leading-tight">ANSA</div><div className="text-[11px] text-zinc-500">Your intelligent engineering partner</div></div>
        </div>
        <span className={`shrink-0 whitespace-nowrap text-[10px] px-2 py-0.5 rounded-full border ${online ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-zinc-100 text-zinc-500 border-zinc-200'}`}>● {online ? 'Online' : 'Offline'}</span>
      </div>
      <DeskScene />

      <div className="rounded-xl border border-zinc-200 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-zinc-950"><Icon n="pulse" />Current Activity</div>
          <span className={`text-[10px] px-2 py-0.5 rounded-md ${activity.tone}`}>{activity.tag}</span>
        </div>
        <div className="text-[11px] text-zinc-600 mt-2 leading-snug">{activity.text}</div>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-zinc-100 overflow-hidden"><div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${activity.pct}%` }} /></div>
          <span className="text-[10px] text-zinc-500">{activity.pct}%</span>
        </div>
      </div>

      {children}

      <button onClick={() => onNav(project.to)} className="rounded-xl border border-zinc-200 p-3 flex items-center gap-3 text-left hover:border-zinc-400">
        <Icon n="layers" className="w-5 h-5" />
        <div className="flex-1 min-w-0"><div className="text-[12px] font-semibold text-zinc-950">Project</div><div className="text-[11px] text-zinc-500 truncate">{project.name}</div></div>
        <Icon n="chevR" className="w-3.5 h-3.5 text-zinc-400" />
      </button>

      <div className="rounded-xl border border-zinc-200 p-3">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-zinc-950 mb-2"><Icon n="bulb" />Suggestions for You</div>
        <div className="space-y-1.5">
          {suggestions.map((s) => (
            <button key={s.t} onClick={s.go} className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-200 text-[11px] text-left hover:bg-zinc-50">
              <Icon n={s.i || 'play'} className="w-3.5 h-3.5 shrink-0" /><span className="flex-1">{s.t}</span><Icon n="chevR" className="w-3 h-3 text-zinc-400" />
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 p-3">
        <div className="flex items-center justify-between mb-2"><div className="flex items-center gap-2 text-[12px] font-semibold text-zinc-950"><Icon n="clock" />Recent Activity</div>
          <button onClick={() => setAll(!all)} className="text-[11px] font-medium text-zinc-700 flex items-center gap-1 hover:text-zinc-950">{all ? 'Show less' : 'View All'}<Icon n="arrowR" className="w-3 h-3" /></button></div>
        {recent.length === 0 ? <div className="text-[11px] text-zinc-400">Nothing yet.</div> : (
          <div className="space-y-2">
            {recent.slice(0, all ? 20 : 3).map((r, i) => (
              <div key={i} className="flex items-center gap-2 text-[11px]">
                <Icon n={r.ok === false ? 'x' : 'check'} className={`w-3.5 h-3.5 shrink-0 ${r.ok === false ? 'text-rose-600' : 'text-zinc-700'}`} />
                <span className="flex-1 text-zinc-700 truncate">{r.t}</span><span className="text-zinc-400 shrink-0">{ago(r.at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------- pages that are not built yet
export function ComingLater({ title, icon, text }) {
  return (
    <div className="max-w-xl mx-auto text-center pt-16">
      <div className="mx-auto w-14 h-14 rounded-2xl border border-zinc-200 flex items-center justify-center"><Icon n={icon} className="w-6 h-6" /></div>
      <h1 className="font-display font-bold text-2xl text-zinc-950 mt-4">{title}</h1>
      <p className="text-[13px] text-zinc-500 mt-2 leading-relaxed">{text}</p>
      <span className="inline-block mt-4 text-[11px] px-2.5 py-1 rounded-full border border-zinc-200 text-zinc-600">Not in this version yet</span>
    </div>
  );
}
