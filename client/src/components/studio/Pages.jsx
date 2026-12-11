// Sidebar pages backed by real data: Research (planning PDFs), Documentation (F411 docs),
// Module Library (F411 firmware modules), Extensions (tools on this PC) and Settings.
import { useEffect, useState } from 'react';
import { Icon } from './Shell';

const get = (p) => fetch(p).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));
const Title = ({ t, sub }) => (
  <div className="mb-5">
    <h3 className="font-sans font-semibold tracking-tight text-lg text-zinc-950">{t}</h3>
    {sub && <p className="text-[13px] text-zinc-600 mt-1 leading-relaxed">{sub}</p>}
  </div>
);
const Offline = ({ err }) => (err ? <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[12px] text-amber-800">Could not load from the Studio server ({err}). Is it running?</div> : null);

// ---------------------------------------------------------------- tiny markdown reader
function inline(text) {
  const parts = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0; let m; let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith('`')) parts.push(<code key={k++} className="px-1 py-0.5 rounded bg-zinc-100 font-mono text-[12px]">{t.slice(1, -1)}</code>);
    else if (t.startsWith('**')) parts.push(<b key={k++}>{t.slice(2, -2)}</b>);
    else { const [, label] = t.match(/\[([^\]]+)\]/); parts.push(<span key={k++} className="underline decoration-zinc-300">{label}</span>); }
    last = m.index + t.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
export function Markdown({ text }) {
  const out = []; const lines = text.split('\n'); let i = 0; let k = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith('```')) {
      const buf = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++; out.push(<pre key={k++} className="my-3 p-3 rounded-lg bg-zinc-950 text-zinc-200 font-mono text-[11.5px] overflow-auto">{buf.join('\n')}</pre>); continue;
    }
    if (l.trim().startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(lines[i++]);
      const cells = rows.filter((r) => !/^\s*\|?\s*:?-{2,}/.test(r)).map((r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      out.push(
        <div key={k++} className="my-3 overflow-auto"><table className="text-[12px] border-collapse">
          <tbody>{cells.map((r, ri) => <tr key={ri} className={ri === 0 ? 'font-semibold bg-zinc-50' : ''}>{r.map((c, ci) => <td key={ci} className="border border-zinc-200 px-2 py-1 align-top">{inline(c)}</td>)}</tr>)}</tbody>
        </table></div>,
      ); continue;
    }
    const h = l.match(/^(#{1,4})\s+(.*)/);
    if (h) {
      const size = ['text-xl', 'text-lg', 'text-base', 'text-sm'][h[1].length - 1];
      out.push(<div key={k++} className={`${size} font-semibold text-zinc-950 mt-5 mb-2`}>{inline(h[2])}</div>); i++; continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++]);
      out.push(<ul key={k++} className="my-2 space-y-1">{items.map((it, ii) => {
        const depth = (it.match(/^\s*/)[0].length / 2) | 0;
        return <li key={ii} className="text-[13px] text-zinc-700 flex gap-2" style={{ marginLeft: depth * 16 }}><span className="text-zinc-400">•</span><span>{inline(it.replace(/^\s*([-*]|\d+\.)\s+/, ''))}</span></li>;
      })}</ul>); continue;
    }
    if (l.trim() === '' || /^---+$/.test(l.trim())) { i++; continue; }
    out.push(<p key={k++} className="text-[13px] text-zinc-700 leading-relaxed my-2">{inline(l)}</p>); i++;
  }
  return <div>{out}</div>;
}

// ---------------------------------------------------------------- pages
export function ResearchPage() {
  const [list, setList] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { get('/api/research').then(setList).catch((e) => setErr(e.message)); }, []);
  return (
    <div className="max-w-4xl">
      <Title t="Research" sub="The ANSA v0.5 planning documents: plan, literature analysis, onboarding and roadmap. Opens the PDF in a new tab." />
      <Offline err={err} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(list || []).map((d) => (
          <a key={d.id} href={`/api/research/${encodeURIComponent(d.id)}`} target="_blank" rel="noreferrer"
            className="rounded-xl border border-zinc-200 p-4 flex items-center gap-3 hover:border-zinc-400 transition-colors">
            <span className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center text-[10px] font-bold shrink-0">PDF</span>
            <span className="min-w-0"><span className="block text-[13px] font-semibold text-zinc-950 truncate">{d.title}</span>
              <span className="block text-[11px] text-zinc-500">{(d.bytes / 1024).toFixed(0)} KB</span></span>
            <Icon n="arrowR" className="w-4 h-4 ml-auto text-zinc-400 shrink-0" />
          </a>
        ))}
        {list && list.length === 0 && <p className="text-[13px] text-zinc-500">No PDFs found in the planning folder.</p>}
      </div>
    </div>
  );
}

export function DocsPage() {
  const [list, setList] = useState(null); const [doc, setDoc] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { get('/api/docs').then((l) => { setList(l); const first = l.find((d) => d.found); if (first) get(`/api/docs/${first.id}`).then(setDoc); }).catch((e) => setErr(e.message)); }, []);
  return (
    <div className="max-w-5xl">
      <Title t="Documentation" sub="The ANSA 0.3 F411 firmware documents, read straight from its repository." />
      <Offline err={err} />
      <div className="flex gap-5 items-start">
        <div className="w-56 shrink-0 space-y-1.5 sticky top-0">
          {(list || []).map((d) => (
            <button key={d.id} disabled={!d.found} onClick={() => get(`/api/docs/${d.id}`).then(setDoc)}
              className={`w-full text-left p-3 rounded-xl border transition-colors disabled:opacity-40 ${doc?.id === d.id ? 'border-zinc-950 bg-zinc-50' : 'border-zinc-200 hover:border-zinc-400'}`}>
              <div className="text-[12px] font-semibold text-zinc-950">{d.title}</div>
              <div className="text-[11px] text-zinc-500 mt-0.5 leading-snug">{d.desc}</div>
            </button>
          ))}
        </div>
        <article className="flex-1 min-w-0 rounded-xl border border-zinc-200 p-6">
          {doc ? <><div className="font-mono text-[11px] text-zinc-400 mb-2">{doc.file}</div><Markdown text={doc.text} /></> : <p className="text-[13px] text-zinc-500">Choose a document.</p>}
        </article>
      </div>
    </div>
  );
}

export function ModulesPage() {
  const [list, setList] = useState(null); const [open, setOpen] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { get('/api/modules').then(setList).catch((e) => setErr(e.message)); }, []);
  return (
    <div className="max-w-4xl">
      <Title t="Module Library" sub="The building blocks of the ANSA 0.3 F411 firmware: each folder of its repository, with its source files." />
      <Offline err={err} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(list || []).filter((m) => m.found).map((m) => (
          <div key={m.id} className={`rounded-xl border p-4 ${open === m.id ? 'border-zinc-950 sm:col-span-2' : 'border-zinc-200'}`}>
            <button onClick={() => setOpen(open === m.id ? null : m.id)} className="w-full text-left flex items-start gap-3">
              <span className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0"><Icon n="grid" /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2"><span className="text-[13px] font-semibold text-zinc-950">{m.name}</span><span className="font-mono text-[10px] text-zinc-400">{m.id}/</span></span>
                <span className="block text-[12px] text-zinc-500 mt-0.5 leading-snug">{m.desc}</span>
                <span className="block text-[11px] text-zinc-400 mt-1">{m.c} .c · {m.h} .h</span>
              </span>
              <Icon n="chevR" className={`w-4 h-4 text-zinc-400 transition-transform ${open === m.id ? 'rotate-90' : ''}`} />
            </button>
            {open === m.id && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5 font-mono text-[11px] text-zinc-600">
                {m.files.map((f) => <div key={f} className="truncate">{f}</div>)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ExtensionsPage({ status }) {
  const tools = status?.tools || {};
  const about = {
    cmake: 'Configures the firmware build.', ninja: 'Runs the build fast.', 'arm-none-eabi-gcc': 'ARM GCC: compiles C for the STM32.',
    'st-flash': 'Flashes the board through an ST-Link V2.', 'dfu-util': 'Flashes the board over USB (DFU mode).',
  };
  const install = { 'st-flash': 'sudo apt install stlink-tools', 'dfu-util': 'sudo apt install dfu-util', cmake: 'sudo apt install cmake', ninja: 'sudo apt install ninja-build' };
  return (
    <div className="max-w-4xl">
      <Title t="Extensions" sub="Tools ANSA Studio uses on this PC to build, test and flash firmware." />
      {!status && <Offline err="no status" />}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Object.entries(tools).map(([k, v]) => (
          <div key={k} className="rounded-xl border border-zinc-200 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-zinc-950 font-mono">{k}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${v.path ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-zinc-100 text-zinc-500 border-zinc-200'}`}>{v.path ? 'Installed' : 'Not installed'}</span>
            </div>
            <div className="text-[12px] text-zinc-500 mt-1">{about[k] || ''}</div>
            <div className="font-mono text-[11px] text-zinc-400 mt-2 truncate">{v.path ? (v.version || v.path) : install[k] ? `$ ${install[k]}` : ''}</div>
          </div>
        ))}
        <div className="rounded-xl border border-zinc-200 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-zinc-950">ANSA 0.3 F411 project</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${status?.f411_found ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-zinc-100 text-zinc-500 border-zinc-200'}`}>{status?.f411_found ? 'Connected' : 'Not found'}</span>
          </div>
          <div className="text-[12px] text-zinc-500 mt-1">The firmware source the Studio builds and tests.</div>
          <div className="font-mono text-[11px] text-zinc-400 mt-2 truncate">{status?.f411_dir}</div>
        </div>
      </div>
    </div>
  );
}

export function SettingsPage({ prefs, setPrefs, onClear, status }) {
  const Toggle = ({ k, label, sub }) => (
    <label className="flex items-center justify-between gap-4 p-4 rounded-xl border border-zinc-200 cursor-pointer">
      <span><span className="block text-[13px] font-semibold text-zinc-950">{label}</span><span className="block text-[12px] text-zinc-500">{sub}</span></span>
      <span className={`w-10 h-6 rounded-full p-0.5 transition-colors ${prefs[k] ? 'bg-zinc-950' : 'bg-zinc-300'}`}>
        <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${prefs[k] ? 'translate-x-4' : ''}`} />
      </span>
      <input type="checkbox" className="hidden" checked={!!prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} />
    </label>
  );
  return (
    <div className="max-w-3xl space-y-3">
      <Title t="Settings" sub="Saved in this browser." />
      <Toggle k="autoRotate" label="Rotate 3D models" sub="Slowly turn the model in the 3D views." />
      <Toggle k="spinProps" label="Spin propellers" sub="Animate props and rotors in the 3D views." />
      <div className="p-4 rounded-xl border border-zinc-200">
        <div className="text-[13px] font-semibold text-zinc-950">Firmware project</div>
        <div className="font-mono text-[12px] text-zinc-500 mt-1">{status?.f411_dir || '—'}</div>
        <div className="text-[12px] text-zinc-500 mt-1">Set by the server (environment variable ANSA_F411_DIR). Builds go to <span className="font-mono">build_out/</span>.</div>
      </div>
      <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 flex items-center justify-between gap-4">
        <span><span className="block text-[13px] font-semibold text-zinc-950">Clear local data</span><span className="block text-[12px] text-zinc-500">Removes the saved project, checklist and activity from this browser.</span></span>
        <button onClick={onClear} className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[12px] font-medium shrink-0">Clear</button>
      </div>
    </div>
  );
}
