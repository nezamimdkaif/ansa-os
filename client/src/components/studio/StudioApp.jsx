// ANSA Studio configurator: the web_sample flow (vehicle -> frame -> board -> sensors -> purpose ->
// modes -> safety -> firmware -> flash) on the shared engine (data/engine.js), with 3D models.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG } from '../../data/catalog';
import { checkConfig, tuningFromProps } from '../../data/engine';
import Viewer3D from '../../three/Viewer3D';
import { useThumb } from '../../three/thumbs';
import { modelFor, viewerOpts } from './modelMap';
import { Sidebar, TopBar, HomePage, AnsaPanel, ComingLater, Icon, NAV_MAIN, NAV_TOOLS } from './Shell';
import { ResearchPage, DocsPage, ModulesPage, ExtensionsPage, SettingsPage } from './Pages';

const STEPS = [
  { n: 1, t: 'Vehicle' }, { n: 2, t: 'Drone type' }, { n: 3, t: 'Controller & board' },
  { n: 4, t: 'Sensors & propulsion' }, { n: 5, t: 'Purpose' }, { n: 6, t: 'Control architecture' },
  { n: 7, t: 'Safety & failsafe' }, { n: 8, t: 'Firmware Studio' }, { n: 9, t: 'Flash & check' },
];
const ENG = [
  { id: 'pins', t: 'Pin map' }, { id: 'db', t: 'Hardware database' },
  { id: 'gate', t: 'Build tools test' }, { id: 'tools', t: 'Toolchain' },
];
const DEFAULT = {
  vehicle: null, frame: null, board: null, sensors: [], purpose: null, modes: [], safety: [],
  build: 'Release', motors_live_ack: false, propulsion: { motor: null, prop: null, battery: null },
};
const KEY = 'ansa.os.cfg';
const BASE = '/ansa-studio';
// URL <-> page: /ansa-studio/step/3, /ansa-studio/pins ...
// Sidebar pages (team design) + the project steps.
const PAGES = ['home', 'projects', 'machines', 'research', 'simulations', 'robobench', 'modules', 'extensions',
  'builds', 'monitoring', 'docs', 'settings'];
function parsePath(path) {
  const rest = path.replace(/\/+$/, '').slice(BASE.length).split('/').filter(Boolean);
  if (rest[0] === 'project' && Number(rest[1]) >= 1 && Number(rest[1]) <= 9) return { k: 'step', n: Number(rest[1]) };
  if (PAGES.includes(rest[0])) return { k: rest[0] };
  return { k: 'home' };
}
const pathFor = (pg) => (pg.k === 'step' ? `${BASE}/project/${pg.n}` : pg.k === 'home' ? BASE : `${BASE}/${pg.k}`);
const byId = (list, id) => (list || []).find((x) => x.id === id);

function demoCfg(cat) {
  return {
    ...structuredClone(DEFAULT), vehicle: 'drone', frame: 'quad_x', board: 'f411_blackpill',
    sensors: cat.sensors.filter((s) => s.default).map((s) => ({ id: s.id, addr: s.default_addr })),
    purpose: 'manual_angle', modes: ['angle', 'manual_throttle'],
    safety: ['rc_loss_disarm', 'kill_ch5', 'arm_checks', 'imu_stop_cut'],
    propulsion: { motor: 'a2212_1000', prop: 'p1045', battery: 'lipo3s' },
  };
}
function simonkCfg(cat) {
  const c = demoCfg(cat);
  c.sensors = c.sensors.filter((s) => s.id !== 'dshot_esc').concat([{ id: 'simonk30a_x4' }]);
  c.propulsion = { motor: 'a2212_1000', prop: 'p1045', battery: 'lipo4s' };
  return c;
}

// ------------------------------------------------------------------ small UI pieces
const Pill = ({ tone = 'zinc', children }) => {
  const t = {
    ok: 'bg-emerald-50 text-emerald-700 border-emerald-200', warn: 'bg-amber-50 text-amber-700 border-amber-200',
    bad: 'bg-rose-50 text-rose-700 border-rose-200', zinc: 'bg-zinc-100 text-zinc-600 border-zinc-200',
    live: 'bg-rose-600 text-white border-rose-600',
  }[tone];
  return <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded-sm border shrink-0 ${t}`}>{children}</span>;
};
const statusPill = (st) => (st === 'available' ? <Pill tone="ok">AVAILABLE</Pill> : st === 'planned' ? <Pill>PLANNED</Pill> : st === 'later' ? <Pill>LATER</Pill> : null);
const RESULT = {
  supported: { label: 'FULLY SUPPORTED', tone: 'ok' }, partial: { label: 'PARTIALLY SUPPORTED', tone: 'warn' },
  incompatible: { label: 'INCOMPATIBLE', tone: 'bad' },
};
const H = ({ title, sub }) => (
  <div className="mb-4">
    <h3 className="font-sans font-semibold tracking-tight text-lg text-zinc-950">{title}</h3>
    {sub && <p className="text-xs text-zinc-600 mt-1 leading-relaxed">{sub}</p>}
  </div>
);
const Btn = ({ primary, danger, className = '', ...p }) => (
  <button
    {...p}
    className={`px-3.5 py-2 rounded-md font-sans font-medium text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
      danger ? 'bg-rose-600 hover:bg-rose-700 text-white' : primary ? 'bg-zinc-950 hover:bg-zinc-800 text-white' : 'bg-[#f5f5f7] hover:bg-zinc-200 border border-zinc-200 text-zinc-900'
    } ${className}`}
  />
);
const Log = ({ children, className = '' }) => (
  <pre className={`p-3.5 rounded-md bg-zinc-950 border border-zinc-800 font-mono text-[11px] text-zinc-200 overflow-auto leading-relaxed whitespace-pre-wrap ${className}`}>{children}</pre>
);
const Checks = ({ checks }) => (
  <div className="space-y-1">
    {checks.map((c) => (
      <div key={c.check} className="flex gap-2 text-[11px] font-mono items-start">
        <span className={`w-4 font-bold shrink-0 ${c.status === 'pass' ? 'text-emerald-700' : c.status === 'warn' || c.status === 'partial' ? 'text-amber-600' : 'text-rose-600'}`}>
          {c.status === 'pass' ? '✓' : c.status === 'warn' || c.status === 'partial' ? '!' : '✕'}
        </span>
        <span className="text-zinc-900 shrink-0">{c.check}</span>
        <span className="text-zinc-500">{c.reason}</span>
      </div>
    ))}
  </div>
);

function Thumb({ model, opts, size = 56 }) {
  const url = useThumb(model, opts, 160);
  return (
    <div style={{ width: size, height: size }} className="rounded-md bg-[#f5f5f7] border border-zinc-200 shrink-0 flex items-center justify-center overflow-hidden">
      {url ? <img src={url} alt="" className="w-full h-full object-contain" /> : <span className="w-3 h-3 rounded-full bg-zinc-300 animate-pulse" />}
    </div>
  );
}

function Card({ on, off, onClick, model, opts, title, sub, right, children }) {
  return (
    <button
      onClick={onClick}
      className={`text-left p-3 rounded-md border transition-all flex items-center gap-3 w-full ${on ? 'bg-[#f5f5f7] border-zinc-950' : 'bg-white border-zinc-200 hover:border-zinc-400'} ${off ? 'opacity-60' : ''}`}
    >
      {model && <Thumb model={model} opts={opts} />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-sans font-semibold tracking-tight text-sm text-zinc-950 truncate">{title}</span>
          {right}
        </div>
        {sub && <div className="text-[12px] text-zinc-500 mt-1 leading-snug line-clamp-2">{sub}</div>}
        {children}
      </div>
    </button>
  );
}

const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

async function api(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}

// ------------------------------------------------------------------ main
export default function StudioApp() {
  const [cat, setCat] = useState(CATALOG);
  const [S, setS] = useState(() => {
    try { return { ...structuredClone(DEFAULT), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return structuredClone(DEFAULT); }
  });
  const [page, setPage] = useState(() => parsePath(window.location.pathname));
  const [photo, setPhoto] = useState(null);
  // The team's design is drawn for a ~1280 px window: scale the whole app up on bigger screens.
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const f = () => setZoom(Math.round(Math.min(1.25, Math.max(1, window.innerWidth / 1440)) * 100) / 100);
    f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f);
  }, []);
  const go = (pg) => {
    setPage(pg);
    const url = pathFor(pg);
    if (window.location.pathname !== url) window.history.pushState(pg, '', url);
  };
  useEffect(() => {
    const onPop = () => setPage(parsePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    if (window.location.pathname !== pathFor(page)) window.history.replaceState(page, '', pathFor(page));
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [focus, setFocus] = useState(null); // { model, opts, title, note }
  const [online, setOnline] = useState(false);
  const [status, setStatus] = useState(null);
  const [gen, setGen] = useState(null);
  const [job, setJob] = useState(null);
  const [gateJob, setGateJob] = useState(null);
  const [tests, setTests] = useState([]);
  const [testJob, setTestJob] = useState(null);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(() => JSON.parse(localStorage.getItem('ansa.os.hw') || '{}'));
  const [recent, setRecent] = useState(() => { try { return JSON.parse(localStorage.getItem('ansa.os.recent')) || []; } catch { return []; } });
  const [note, setNote] = useState('');
  const [seenAt, setSeenAt] = useState(() => Number(localStorage.getItem('ansa.os.seen') || 0));
  const [prefs, setPrefs] = useState(() => { try { return { autoRotate: true, spinProps: true, ...JSON.parse(localStorage.getItem('ansa.os.prefs')) }; } catch { return { autoRotate: true, spinProps: true }; } });
  useEffect(() => { localStorage.setItem('ansa.os.prefs', JSON.stringify(prefs)); }, [prefs]);
  useEffect(() => { localStorage.setItem('ansa.os.seen', String(seenAt)); }, [seenAt]);
  const log = (t, ok = true) => setRecent((r) => [{ t, ok, at: Date.now() }, ...r].slice(0, 20));
  useEffect(() => { localStorage.setItem('ansa.os.recent', JSON.stringify(recent)); }, [recent]);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(S)); }, [S]);
  useEffect(() => { localStorage.setItem('ansa.os.hw', JSON.stringify(done)); }, [done]);
  useEffect(() => {
    api('/api/catalog').then((c) => { if (c?.sensors && c?.frames) setCat(c); setOnline(true); }).catch(() => setOnline(false));
    api('/api/status').then(setStatus).catch(() => {});
    api('/api/tests').then(setTests).catch(() => {});
  }, []);

  const R = useMemo(() => checkConfig(S, cat), [S, cat]);
  const set = (patch) => { setS((s) => ({ ...s, ...patch })); setGen(null); };
  const setProp = (patch) => set({ propulsion: { ...S.propulsion, ...patch } });

  const prop = byId(cat.props, S.propulsion?.prop);
  const batt = byId(cat.batteries, S.propulsion?.battery);
  const tuning = prop ? tuningFromProps(prop.inch, batt?.cells || 0) : null;
  const droneOpts = { frame: S.frame || 'quad_x', propInch: prop?.inch || 10, frameMm: 450 };

  // what the big 3D view shows: last focused item, else the current drone
  const view = focus || (S.vehicle === 'drone' && S.frame
    ? { model: modelFor('frame', S.frame), opts: viewerOpts('frame', S.frame, droneOpts), title: byId(cat.frames, S.frame)?.name }
    : S.vehicle ? { model: modelFor('vehicle', S.vehicle), opts: {}, title: byId(cat.vehicles, S.vehicle)?.name }
      : { model: 'drone', opts: droneOpts, title: 'Quad X' });
  const show = (kind, item) => setFocus({ model: modelFor(kind, item.id), opts: viewerOpts(kind, item.id, droneOpts), title: item.name, photo: item.photo, credit: item.credit });

  const stepState = (n) => {
    const p = R.problems.filter((x) => x.step === n);
    if (p.some((x) => x.severity === 'block')) return 'bad';
    if (p.some((x) => x.severity === 'partial')) return 'warn';
    return { 1: S.vehicle, 2: S.frame, 3: S.board, 4: S.sensors.length, 5: S.purpose, 6: S.modes.length, 7: S.safety.length, 8: gen, 9: false }[n] ? 'ok' : '';
  };

  async function runJob(path, body, setter) {
    setErr('');
    try {
      let j = await api(path, body);
      setter(j);
      while (j.state === 'queued' || j.state === 'running') {
        await new Promise((r) => setTimeout(r, 700));
        j = await api(`/api/job/${j.id}`);
        setter(j);
      }
      api('/api/status').then(setStatus).catch(() => {});
      const what = j.kind === 'gate' ? 'Build tools test (F411 gate)' : j.kind?.startsWith('test:') ? `F411 test: ${tests.find((t) => 'test:' + t.id === j.kind)?.name || j.kind}` : `Firmware build ${j.kind?.replace('build:', '') || ''}`;
      log(`${what} ${j.state === 'passed' ? 'passed' : 'failed'}`, j.state === 'passed');
    } catch (e) { setErr(String(e.message || e)); log(`${path} failed: ${e.message || e}`, false); }
  }

  // ---------------------------------------------------------------- step views
  const views = {
    1: () => (
      <>
        <H title="Select vehicle" sub="ANSA step 1 is drones. Ground and other robots are listed so the plan is visible; they are not available yet." />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {cat.vehicles.map((v) => (
            <Card key={v.id} on={S.vehicle === v.id} off={v.status !== 'available'} model={modelFor('vehicle', v.id)}
              onClick={() => { set({ vehicle: v.id }); show('vehicle', v); }} title={v.name} sub={v.desc} right={statusPill(v.status)} />
          ))}
        </div>
      </>
    ),
    2: () => {
      const groups = [...new Set(cat.frames.map((f) => f.group))];
      const fr = byId(cat.frames, S.frame);
      return (
        <>
          <H title="Drone type" sub="The frame decides the mixer: which motor helps roll, pitch and yaw. ANSA 0.3 has the Quad X mixer; the others are planned, in the order of the v0.5 plan." />
          {groups.map((g) => (
            <div key={g} className="mb-4">
              <div className="font-mono text-[11px] text-zinc-500 mb-2">{g.toUpperCase()}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {cat.frames.filter((f) => f.group === g).map((f) => (
                  <Card key={f.id} on={S.frame === f.id} off={f.status !== 'available'} model={modelFor('frame', f.id)} opts={viewerOpts('frame', f.id, droneOpts)}
                    onClick={() => { set({ frame: f.id }); show('frame', f); }} title={f.name} sub={`${f.motors} motor${f.motors > 1 ? 's' : ''} · ${f.desc}`} right={statusPill(f.status)} />
                ))}
              </div>
            </div>
          ))}
          {fr?.motor_layout && (
            <div className="p-3.5 rounded-md bg-[#f5f5f7] border border-zinc-200">
              <div className="font-sans text-xs font-semibold mb-2">Motor layout ({fr.name})</div>
              <table className="w-full font-mono text-[11px]">
                <thead><tr className="text-zinc-500 text-left"><th>M</th><th>Position</th><th>Spin</th><th>Pin</th></tr></thead>
                <tbody>{fr.motor_layout.map((m) => <tr key={m.m}><td>{m.m}</td><td>{m.pos}</td><td className={m.spin === 'CW' ? 'text-rose-600' : 'text-emerald-700'}>{m.spin}</td><td>{m.pin}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </>
      );
    },
    3: () => {
      const b = byId(cat.boards, S.board);
      return (
        <>
          <H title="Controller & board" sub="A board profile lists its pins, buses and built-in sensors. Only the STM32F411 Black Pill has a written profile and a firmware target (ANSA 0.3)." />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {cat.boards.map((x) => (
              <Card key={x.id} on={S.board === x.id} off={x.status !== 'available'} model={modelFor('board', x.id)}
                onClick={() => { set({ board: x.id }); show('board', x); }} title={x.name}
                sub={[x.mcu, x.clock].filter(Boolean).join(' · ') || x.desc} right={statusPill(x.status)} />
            ))}
          </div>
          {b && (
            <div className="mt-4 p-3.5 rounded-md bg-[#f5f5f7] border border-zinc-200 text-xs space-y-2">
              <div className="font-semibold">{b.name}</div>
              <div className="font-mono text-[11px] text-zinc-600">{[b.mcu, b.core, b.clock, b.flash && `${b.flash} flash`, b.ram && `${b.ram} RAM`, b.package].filter(Boolean).join(' · ')}</div>
              {b.desc && <p className="text-zinc-600">{b.desc}</p>}
              {b.builtin_note && <p className="text-amber-700">{b.builtin_note}</p>}
              {b.buses && (
                <table className="w-full font-mono text-[11px]">
                  <thead><tr className="text-zinc-500 text-left"><th>Bus</th><th>Pins</th><th>Note</th></tr></thead>
                  <tbody>{Object.entries(b.buses).map(([k, v]) => <tr key={k} className="align-top"><td className="pr-2">{k}</td><td className="pr-2">{v.pins.join(' ')}</td><td className="text-zinc-600">{v.note}</td></tr>)}</tbody>
                </table>
              )}
              {(b.warnings || []).map((w) => <p key={w} className="text-rose-700">⚠ {w}</p>)}
            </div>
          )}
        </>
      );
    },
    4: () => {
      const kinds = [...new Set(cat.sensors.map((s) => s.kind_name))];
      const sel = (id) => S.sensors.find((s) => s.id === id);
      const pr = R.propulsion;
      return (
        <>
          <H title="Sensors & peripherals" sub="Every part runs the six checks against the board profile. ON parts are wired; the engine tells you if the firmware will use them." />
          {S.board !== 'f411_blackpill' && <div className="mb-3 p-2.5 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-800">Choose the STM32F411 board first: it is the only board with a pin profile.</div>}
          <div className="space-y-3">
            {kinds.map((k) => (
              <div key={k} className="rounded-md bg-[#f5f5f7] border border-zinc-200 p-3">
                <div className="font-mono text-[11px] text-zinc-600 mb-2">{k.toUpperCase()}</div>
                <div className="space-y-2">
                  {cat.sensors.filter((s) => s.kind_name === k).map((s) => {
                    const on = sel(s.id);
                    const rep = R.sensors.find((x) => x.id === s.id);
                    const tone = rep ? { supported: 'ok', partial: 'warn', incompatible: 'bad' }[rep.status] : null;
                    return (
                      <div key={s.id} className={`rounded-md border bg-white ${on ? 'border-zinc-950' : 'border-zinc-200'}`}>
                        <div className="flex items-center gap-3 p-2.5">
                          <button onClick={() => show('sensor', s)} title="Show in 3D"><Thumb model={modelFor('sensor', s.id)} size={48} /></button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold text-zinc-950">{s.name}</span>
                              {rep && <Pill tone={tone}>{rep.status.toUpperCase()}</Pill>}
                              {s.driver !== 'yes' && <Pill>{s.driver === 'disabled' ? 'DRIVER OFF' : 'NO DRIVER'}</Pill>}
                            </div>
                            <div className="font-mono text-[10px] text-zinc-500 mt-0.5">{s.bus} · {s.pins.join(' ')}{s.rate ? ` · ${s.rate}` : ''}</div>
                          </div>
                          {on && s.addr_options?.length > 1 && (
                            <select value={on.addr || s.default_addr} onChange={(e) => set({ sensors: S.sensors.map((x) => (x.id === s.id ? { ...x, addr: e.target.value } : x)) })}
                              className="font-mono text-[11px] border border-zinc-200 rounded px-1.5 py-1 bg-white">
                              {s.addr_options.map((a) => <option key={a}>{a}</option>)}
                            </select>
                          )}
                          <button
                            onClick={() => { set({ sensors: on ? S.sensors.filter((x) => x.id !== s.id) : [...S.sensors, { id: s.id, addr: s.default_addr }] }); show('sensor', s); }}
                            className={`font-mono text-[10px] px-2.5 py-1 rounded-sm ${on ? 'bg-zinc-950 text-white' : 'bg-zinc-100 text-zinc-500'}`}
                          >{on ? 'ON' : 'OFF'}</button>
                        </div>
                        {on && (
                          <div className="px-2.5 pb-2.5 space-y-1.5">
                            <p className="text-[11px] text-zinc-600">{s.purpose}</p>
                            {rep && (
                              <details className="group" open={rep.status !== 'supported'}>
                                <summary className="cursor-pointer list-none text-[11px] font-medium text-zinc-700 flex items-center gap-1.5">
                                  <span className="group-open:rotate-90 transition-transform">›</span>
                                  {rep.checks.filter((c) => c.status === 'pass').length}/{rep.checks.length} checks passed
                                </summary>
                                <div className="mt-1.5"><Checks checks={rep.checks} /></div>
                              </details>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="rounded-md bg-[#f5f5f7] border border-zinc-200 p-3">
              <div className="font-mono text-[11px] text-zinc-600 mb-2">PROPULSION (MOTOR · PROPELLER · BATTERY)</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[['motor', cat.motors], ['prop', cat.props], ['battery', cat.batteries]].map(([k, list]) => (
                  <div key={k} className="space-y-2">
                    {(list || []).map((it) => (
                      <Card key={it.id} on={S.propulsion?.[k] === it.id} model={modelFor(k, it.id)}
                        onClick={() => { setProp({ [k]: S.propulsion?.[k] === it.id ? null : it.id }); show(k, it); }}
                        title={it.name}
                        sub={k === 'motor' ? `${it.kv} KV · ${it.cells[0]}–${it.cells[1]}S · max ${it.maxA} A` : k === 'prop' ? `${it.inch} in · pitch ${it.pitchIn} in` : `${it.cells}S · ${it.vNom} V · full ${it.vFull} V`} />
                    ))}
                  </div>
                ))}
              </div>
              {pr?.checks?.length > 0 && <div className="mt-3 p-2.5 rounded-md bg-white border border-zinc-200"><Checks checks={pr.checks} /></div>}
              <p className="text-[10px] text-zinc-500 mt-2">Motor and ESC numbers are typical datasheet / shop values, not measured by us. Check the label of your own parts.</p>
            </div>
          </div>
        </>
      );
    },
    5: () => (
      <>
        <H title="Purpose" sub="The purpose decides which sensors are mandatory. Availability comes from the engine: parts you have + what ANSA 0.3 really does." />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {cat.purposes.map((p) => {
            const rp = R.purposes.find((x) => x.id === p.id);
            return (
              <Card key={p.id} on={S.purpose === p.id} onClick={() => set({ purpose: p.id })} title={p.name} sub={p.desc}
                right={rp?.available ? <Pill tone="ok">AVAILABLE</Pill> : <Pill tone="warn">NOT YET</Pill>}>
                {!rp?.available && <div className="text-[10px] text-amber-700 mt-1">{rp?.reason}</div>}
              </Card>
            );
          })}
        </div>
      </>
    ),
    6: () => (
      <>
        <H title="Control architecture" sub="Flight modes this airframe, board and parts can offer, and starting tuning values from the propeller size." />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {cat.modes.map((m) => {
            const rm = R.modes.find((x) => x.id === m.id);
            return (
              <Card key={m.id} on={S.modes.includes(m.id)} off={!rm?.available} onClick={() => set({ modes: toggle(S.modes, m.id) })} title={m.name} sub={m.desc}
                right={rm?.available ? <Pill tone="ok">AVAILABLE</Pill> : <Pill>NOT IN 0.3</Pill>}>
                {!rm?.available && <div className="text-[10px] text-zinc-500 mt-1">{rm?.reason}</div>}
              </Card>
            );
          })}
        </div>
        <div className="mt-4 p-3.5 rounded-md bg-[#f5f5f7] border border-zinc-200">
          <div className="font-sans text-xs font-semibold">Starting values from the propeller {prop ? `(${prop.inch} in${batt ? `, ${batt.cells}S` : ''})` : ''}</div>
          <p className="text-[11px] text-zinc-500 mt-1 mb-2">ArduPilot / Mission Planner "Initial Tune" formulas, used as a reference only. These are safe first-hover settings, not a tune.</p>
          {tuning ? (
            <table className="w-full font-mono text-[11px]">
              <tbody>
                {[
                  ['Gyro low-pass filter', `${tuning.gyro} Hz`], ['Rate D / target filter', `${tuning.filt} Hz`], ['Thrust curve expo', tuning.expo],
                  ['Max roll/pitch accel', `${Math.round(tuning.accelRP / 100)} °/s²`], ['Max yaw accel', `${Math.round(tuning.accelY / 100)} °/s²`],
                  ['Acro yaw P', tuning.acroYawP],
                  ...(batt ? [['Battery max / min (unverified)', `${tuning.battMax?.toFixed?.(1)} V / ${tuning.battMin?.toFixed?.(1)} V`]] : []),
                ].map(([k, v]) => <tr key={k}><td className="text-zinc-500 py-0.5">{k}</td><td className="text-right text-zinc-950">{v}</td></tr>)}
              </tbody>
            </table>
          ) : <p className="text-[11px] text-zinc-500">Choose a propeller in step 4.</p>}
        </div>
      </>
    ),
    7: () => (
      <>
        <H title="Safety & failsafe" sub="What the drone does when something goes wrong. Rules marked FIXED are always built into ANSA 0.3." />
        <div className="space-y-2">
          {cat.safety.map((x) => {
            const rs = R.safety.find((y) => y.id === x.id);
            const on = x.fixed || S.safety.includes(x.id);
            return (
              <Card key={x.id} on={on} off={!rs?.available} onClick={() => !x.fixed && set({ safety: toggle(S.safety, x.id) })} title={x.name} sub={x.desc}
                right={x.fixed ? <Pill tone="ok">FIXED</Pill> : rs?.available ? <Pill tone="ok">AVAILABLE</Pill> : <Pill>{rs?.reason?.toUpperCase()}</Pill>} />
            );
          })}
        </div>
      </>
    ),
    8: () => {
      const b = byId(cat.builds, S.build);
      return (
        <>
          <H title="Firmware Studio" sub="Choose a build variant, generate the configuration, and build ANSA 0.3 with CMake + Ninja + ARM GCC on this PC. Nothing is flashed." />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {cat.builds.map((x) => (
              <Card key={x.id} on={S.build === x.id} onClick={() => set({ build: x.id, motors_live_ack: false })} title={x.id} sub={`${x.file} · ${x.desc}`}
                right={x.motors ? <Pill tone="live">MOTORS LIVE</Pill> : <Pill tone="ok">MOTORS OFF</Pill>} />
            ))}
          </div>
          {b?.motors && (
            <label className="mt-3 flex gap-2 items-start p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800 cursor-pointer">
              <input type="checkbox" checked={!!S.motors_live_ack} onChange={(e) => set({ motors_live_ack: e.target.checked })} className="mt-0.5" />
              <span><b>I understand this firmware spins the motors.</b> Props OFF until test step 10. Never plug USB into a PC with ESCs connected.</span>
            </label>
          )}
          <div className="flex flex-wrap gap-2 mt-4 items-center">
            <Btn onClick={async () => { setErr(''); try { const g = await api('/api/generate', S); setGen(g); log(`Configuration generated (${g.result})`); } catch (e) { setErr(e.message); } }} disabled={!online}>Generate configuration</Btn>
            <Btn primary={!b?.motors} danger={b?.motors} disabled={!online || R.result === 'incompatible' || (job && ['queued', 'running'].includes(job.state))}
              onClick={() => runJob('/api/build', { build: S.build, motors_live_ack: S.motors_live_ack }, setJob)}>Build {S.build}</Btn>
            <span className="font-mono text-[11px] text-zinc-500">
              {!online ? 'Server offline: start the Node server to build.' : R.result === 'incompatible' ? 'Build locked: fix the errors first.' : `Output: build_out/${S.build}/${b?.file}`}
            </span>
          </div>
          {gen && (
            <div className="mt-3 space-y-2">
              <div className="font-mono text-[11px] text-zinc-600">SHA-256 {gen.sha256}</div>
              <Log className="max-h-48">{gen.commands?.map((c) => `$ ${c}`).join('\n')}</Log>
              <Log className="max-h-64">{gen.text}</Log>
            </div>
          )}
          {job && (
            <div className="mt-3">
              <div className="font-mono text-[11px] mb-1">BUILD {job.kind} · <span className={job.state === 'passed' ? 'text-emerald-700' : job.state === 'failed' ? 'text-rose-600' : 'text-amber-600'}>{job.state?.toUpperCase()}</span></div>
              <Log className="h-64">{job.log || job.error}</Log>
            </div>
          )}
        </>
      );
    },
    9: () => {
      const b = byId(cat.builds, S.build);
      const bin = `build_out/${S.build}/${b?.file}`;
      const have = status?.tools?.['st-flash']?.path || status?.tools?.['dfu-util']?.path;
      const checks = [['4a', 'Power + console on PA2/PA3', 'Boot banner prints with SYSCLK=84MHz.'], ['4b', 'Tasks running', '[STATE], [HEALTH], [TIMING] every second; no watchdog reset for 5 minutes.'],
        ['4c', 'Bus', 'MPU6050 found at 0x68; BMP388 chip ID 0x50.'], ['4d', 'Raw data', 'Board flat: accel z ≈ +1 g, gyro ≈ 0.'],
        ['4e', 'Attitude signs', 'Right side down → roll positive; nose down → pitch positive. If wrong, STOP.'], ['5', 'RC check (ESCs unpowered)', '[RC] link=1/1 sw=0 thr=0%.'],
        ['6', 'DShot on a logic analyser', 'Clean frames on PA8–PA11, no ESCs.'], ['7', 'Motors, NO propellers', 'Order and direction match the Quad X diagram.'],
        ['8', 'ESC throttle range', 'As in the test document.'], ['9', 'Before the first prop test', 'All checks above passed.'], ['10', 'Tethered hover (props ON)', 'Only now do propellers go on.'], ['11', 'First free hover', '']];
      return (
        <>
          <H title="Flash & check" sub="Flash the firmware at 0x08000000, then confirm every sensor started. This page does not flash by itself." />
          <div className={`p-2.5 rounded-md border text-xs mb-3 ${have ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
            {have ? 'A flash tool was found on this PC.' : 'No flash tool installed yet (st-flash / dfu-util not found).'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><div className="text-xs font-semibold mb-1">Option A · ST-Link V2</div><Log>{`sudo apt install stlink-tools\nst-flash write ${bin} 0x08000000`}</Log></div>
            <div><div className="text-xs font-semibold mb-1">Option B · USB DFU</div><Log>{`# Hold BOOT0, tap NRST, release BOOT0. ESCs disconnected!\nsudo apt install dfu-util\ndfu-util -a 0 -s 0x08000000:leave -D ${bin}`}</Log></div>
          </div>
          <div className="mt-4 text-xs font-semibold mb-1">Hardware bring-up checklist <span className="font-normal text-zinc-500">(HARDWARE_FLIGHT_TEST.md · saved in this browser · props OFF until step 10)</span></div>
          <div className="space-y-1.5">
            {checks.map(([id, t, d]) => (
              <label key={id} className="flex gap-2 items-start text-xs p-2 rounded-md bg-white border border-zinc-200 cursor-pointer">
                <input type="checkbox" checked={!!done[id]} onChange={(e) => setDone({ ...done, [id]: e.target.checked })} className="mt-0.5" />
                <span><b>{id}. {t}</b> {id === '10' && <Pill tone="live">PROPS ON</Pill>}<span className="block text-zinc-500">{d}</span></span>
              </label>
            ))}
          </div>
        </>
      );
    },
  };

  const engViews = {
    pins: () => (
      <>
        <H title="Pin map" sub="Who owns each pin of the STM32F411 with the current parts (from the compatibility engine)." />
        <table className="w-full font-mono text-[11px]">
          <thead><tr className="text-left text-zinc-500"><th>Pin</th><th>Used by</th></tr></thead>
          <tbody>{Object.entries(R.pins || {}).sort().map(([p, u]) => <tr key={p} className="border-t border-zinc-100"><td className="py-1 pr-3">{p}</td><td>{u}</td></tr>)}</tbody>
        </table>
      </>
    ),
    db: () => (
      <>
        <H title="Hardware database" sub="Everything the engine knows. Click a row to see it in 3D." />
        {[['Boards', 'board', cat.boards], ['Sensors & parts', 'sensor', cat.sensors], ['Motors', 'motor', cat.motors], ['Propellers', 'prop', cat.props], ['Batteries', 'battery', cat.batteries]].map(([t, k, list]) => (
          <div key={t} className="mb-4">
            <div className="font-mono text-[11px] text-zinc-500 mb-1.5">{t.toUpperCase()}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(list || []).map((it) => (
                <Card key={it.id} model={modelFor(k, it.id)} onClick={() => show(k, it)} title={it.name}
                  sub={it.status ? `${it.status}${it.mcu ? ' · ' + it.mcu : ''}` : it.bus ? `${it.bus} · driver: ${it.driver}` : ''} />
              ))}
            </div>
          </div>
        ))}
      </>
    ),
    gate: () => (
      <>
        <H title="Build tools test" sub="Runs the ANSA 0.3 F411 regression gate (tools/check_all.sh --fast) on this PC." />
        <Btn primary disabled={!online || (gateJob && ['queued', 'running'].includes(gateJob.state))} onClick={() => runJob('/api/gate', {}, setGateJob)}>Run gate</Btn>
        {gateJob && <div className="mt-3"><div className="font-mono text-[11px] mb-1">GATE · {gateJob.state?.toUpperCase()}</div><Log className="h-72">{gateJob.log}</Log></div>}
      </>
    ),
    tools: () => (
      <>
        <H title="Toolchain" sub="What the server found on this PC." />
        {!status ? <p className="text-xs text-zinc-500">Server offline.</p> : (
          <table className="w-full font-mono text-[11px]">
            <tbody>
              <tr><td className="text-zinc-500 pr-3">F411 project</td><td>{status.f411_found ? '✓ ' : '✕ '}{status.f411_dir}</td></tr>
              {Object.entries(status.tools || {}).map(([k, v]) => <tr key={k}><td className="text-zinc-500 pr-3 py-0.5">{k}</td><td>{v.path ? `✓ ${v.version || v.path}` : '✕ not found'}</td></tr>)}
            </tbody>
          </table>
        )}
      </>
    ),
  };

  const res = RESULT[R.result] || RESULT.incompatible;
  const frameName = byId(cat.frames, S.frame)?.name;
  const boardName = byId(cat.boards, S.board)?.name;
  const projName = S.vehicle ? [byId(cat.vehicles, S.vehicle)?.name, frameName, boardName].filter(Boolean).join(' · ') : 'No project yet';
  const stepsDone = STEPS.filter((x) => stepState(x.n) === 'ok').length;

  const create = (kind) => {
    if (kind === 'demo') { setS(demoCfg(cat)); log('Project created from template: F411 Quad X'); go({ k: 'step', n: 1 }); return; }
    if (kind === 'simonk') { setS(simonkCfg(cat)); log('Project created: SimonK + A2212 + 1045 + 4S'); go({ k: 'step', n: 4 }); return; }
    const fresh = { ...structuredClone(DEFAULT), vehicle: kind };
    setS(fresh); setFocus(null); setGen(null);
    log(`New project: ${byId(cat.vehicles, kind)?.name || kind}`);
    go({ k: 'step', n: kind === 'drone' ? 2 : 1 });
  };
  const nav = (id) => {
    setNote('');
    if (id === 'new') {
      if (S.vehicle && !window.confirm('Start a new project? The current configuration will be replaced.')) return;
      setS(structuredClone(DEFAULT)); setFocus(null); setGen(null); log('New project started');
      go({ k: 'step', n: 1 }); return;
    }
    go({ k: id });
  };
  const ask = (q) => {
    if (/drone|uav|quad|hexa|octo|multirotor|copter|fly/i.test(q)) { create('drone'); return; }
    setNote(q.trim() ? "ANSA's AI assistant is not connected in this version. Pick a machine type below, or type a drone idea (e.g. \"quad X drone\")." : 'Type an idea first.');
  };

  const running = job && ['queued', 'running'].includes(job.state);
  const gateRunning = gateJob && ['queued', 'running'].includes(gateJob.state);
  const activity = running ? { tag: 'Building', tone: 'bg-blue-50 text-blue-700', text: `Building ANSA 0.3 firmware (${S.build}) with CMake + ARM GCC…`, pct: 60 }
    : testJob && ['queued', 'running'].includes(testJob.state) ? { tag: 'Testing', tone: 'bg-blue-50 text-blue-700', text: `Running ${tests.find((t) => 'test:' + t.id === testJob.kind)?.name || 'F411 test'} on the ANSA 0.3 F411 code…`, pct: 50 }
    : gateRunning ? { tag: 'Testing', tone: 'bg-blue-50 text-blue-700', text: 'Running the ANSA 0.3 F411 regression gate…', pct: 50 }
      : S.vehicle ? { tag: res.label.split(' ')[0] === 'FULLY' ? 'Ready' : res.label.split(' ')[0] === 'PARTIALLY' ? 'Warnings' : 'Checking',
        tone: res.tone === 'ok' ? 'bg-emerald-50 text-emerald-700' : res.tone === 'warn' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700',
        text: `Checking compatibility for ${[frameName, boardName].filter(Boolean).join(' + ') || 'your vehicle'}: ${res.label.toLowerCase()}.`, pct: Math.round((stepsDone / 9) * 100) }
        : { tag: 'Idle', tone: 'bg-zinc-100 text-zinc-600', text: 'No project open. Create one to start.', pct: 0 };
  const firstProblem = R.problems.find((p) => p.severity === 'block') || R.problems[0];
  const suggestions = [
    ...(S.vehicle && firstProblem ? [{ t: `Fix: ${STEPS[firstProblem.step - 1]?.t}`, i: 'bulb', go: () => go({ k: 'step', n: firstProblem.step }) }] : []),
    { t: 'Run a simulation (F411 SITL)', i: 'play', go: () => go({ k: 'simulations' }) },
    { t: 'Run the F411 test suite', i: 'play', go: () => go({ k: 'monitoring' }) },
    { t: 'Review hardware compatibility', i: 'check', go: () => go({ k: 'step', n: 4 }) },
    ...(!S.vehicle ? [{ t: 'Open the F411 Quad X template', i: 'cube', go: () => create('demo') }] : []),
  ].slice(0, 4);

  const crumb = page.k === 'step' ? `Projects / ${projName} / ${page.n}. ${STEPS[page.n - 1]?.t}`
    : { home: 'Home', projects: 'Projects', machines: 'Machines', research: 'Research', simulations: 'Simulations', robobench: 'RoboBench', modules: 'Module Library',
      extensions: 'Extensions', builds: 'Builds & Deployments', monitoring: 'Monitoring', docs: 'Documentation', settings: 'Settings' }[page.k];
  useEffect(() => { document.title = `${crumb} — ANSA Studio`; }, [crumb]);
  const activeNav = page.k === 'step' ? 'projects' : page.k;

  const SHORT = ['Vehicle', 'Frame', 'Board', 'Parts', 'Purpose', 'Control', 'Safety', 'Firmware', 'Flash'];
  const stepper = (
    <div className="mb-6 flex items-start">
      {STEPS.map((x, i) => {
        const st = stepState(x.n);
        const cur = page.n === x.n;
        const dot = cur ? 'bg-zinc-950 text-white border-zinc-950' : st === 'ok' ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
          : st === 'warn' ? 'bg-amber-50 text-amber-700 border-amber-300' : st === 'bad' ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-white text-zinc-500 border-zinc-200';
        return (
          <div key={x.n} className="flex-1 flex items-start min-w-0">
            <button onClick={() => go({ k: 'step', n: x.n })} title={x.t} className="flex flex-col items-center gap-1.5 w-full min-w-0 group">
              <span className={`w-8 h-8 rounded-full border text-[12px] font-semibold flex items-center justify-center transition-colors ${dot} group-hover:border-zinc-500`}>
                {st === 'ok' && !cur ? <Icon n="check" className="w-3.5 h-3.5" sw={2.4} /> : x.n}
              </span>
              <span className={`text-[11px] truncate max-w-full ${cur ? 'text-zinc-950 font-semibold' : 'text-zinc-500'}`}>{SHORT[i]}</span>
            </button>
            {i < STEPS.length - 1 && <span className={`h-px flex-1 mt-4 -mx-3 ${stepState(x.n) === 'ok' ? 'bg-emerald-300' : 'bg-zinc-200'}`} />}
          </div>
        );
      })}
    </div>
  );

  const projectsPage = () => (
    <>
      <H title="Projects" sub="Projects are saved in this browser. Export one as .ansa.json to share it, or import a file." />
      <div className="rounded-xl border border-zinc-200 p-4 flex items-center gap-4">
        <Thumb model={view.model} opts={view.opts} size={72} />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-zinc-950 truncate">{projName}</div>
          <div className="font-mono text-[11px] text-zinc-500 mt-1">{S.sensors.length} parts · build {S.build} · {stepsDone}/9 steps done</div>
        </div>
        <Pill tone={res.tone}>{res.label}</Pill>
        <Btn primary onClick={() => go({ k: 'step', n: 1 })} disabled={!S.vehicle}>Open</Btn>
      </div>
      <div className="flex flex-wrap gap-2 mt-4">
        <Btn onClick={() => create('demo')}>New from template: F411 Quad X</Btn>
        <Btn onClick={() => create('simonk')}>New: SimonK + A2212 + 1045 + 4S</Btn>
        <Btn onClick={() => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
          a.download = 'project.ansa.json'; a.click(); log('Project exported');
        }} disabled={!S.vehicle}>Export JSON</Btn>
        <label className="px-3.5 py-2 rounded-md bg-[#f5f5f7] hover:bg-zinc-200 border border-zinc-200 text-xs font-medium cursor-pointer">
          Import JSON
          <input type="file" accept=".json" className="hidden" onChange={async (e) => {
            try { const j = JSON.parse(await e.target.files[0].text()); setS({ ...structuredClone(DEFAULT), ...j }); log('Project imported'); go({ k: 'step', n: 1 }); }
            catch { setErr('That file is not a valid project JSON.'); }
          }} />
        </label>
      </div>
    </>
  );

  const testBusy = testJob && ['queued', 'running'].includes(testJob.state);
  const testPanel = (groups, title, sub) => {
    const list = tests.filter((t) => groups.includes(t.group));
    const summary = (testJob?.log || '').split('\n').filter((l) => /^(SUMMARY|\[PASS\]|\[FAIL\]|.*PASSED|.*FAILED|ALL .*|.* passed|.* failed)/.test(l.trim())).slice(-30);
    return (
      <>
        <H title={title} sub={sub} />
        {!online && <p className="text-xs text-zinc-500">Server offline: start the Node server to run tests.</p>}
        {groups.map((g) => list.some((t) => t.group === g) && (
          <div key={g} className="mb-4">
            <div className="font-mono text-[11px] text-zinc-500 mb-2">{g.toUpperCase()}</div>
            <div className="space-y-2">
              {list.filter((t) => t.group === g).map((t) => {
                const mine = testJob?.kind === 'test:' + t.id;
                return (
                  <div key={t.id} className="rounded-xl border border-zinc-200 p-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-semibold text-zinc-950 flex items-center gap-2">{t.name}
                        {mine && <Pill tone={testJob.state === 'passed' ? 'ok' : testJob.state === 'failed' ? 'bad' : 'warn'}>{testJob.state.toUpperCase()}</Pill>}
                        {!t.found && <Pill tone="bad">SCRIPT MISSING</Pill>}</div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">{t.desc}</div>
                      <div className="font-mono text-[10px] text-zinc-400 mt-0.5">$ {t.command}</div>
                    </div>
                    <Btn primary disabled={!online || testBusy || !t.found} onClick={() => runJob('/api/test', { id: t.id }, setTestJob)}>{mine && testBusy ? 'Running…' : 'Run'}</Btn>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {testJob && list.some((t) => 'test:' + t.id === testJob.kind) && (
          <div className="mt-3 space-y-2">
            {summary.length > 0 && <Log className="max-h-48">{summary.join('\n')}</Log>}
            <details><summary className="text-[11px] text-zinc-600 cursor-pointer">Full log</summary><Log className="h-72 mt-2">{testJob.log}</Log></details>
          </div>
        )}
      </>
    );
  };

  const later = {
    robobench: ['RoboBench', 'box', 'The modular simulator ecosystem will connect here. Until then, the F411 SITL runs are in Simulations.'],
  };
  const clearAll = () => {
    if (!window.confirm('Clear the saved project, checklist and activity from this browser?')) return;
    ['ansa.os.cfg', 'ansa.os.hw', 'ansa.os.recent', 'ansa.os.seen'].forEach((k) => localStorage.removeItem(k));
    setS(structuredClone(DEFAULT)); setDone({}); setRecent([]); setSeenAt(0); setGen(null); setJob(null); setTestJob(null);
  };

  // everything the top-bar search can find
  const searchItems = [
    ...[...NAV_MAIN, ...NAV_TOOLS].map((x) => ({ kind: 'page', id: x.id, label: x.t })),
    ...STEPS.map((x) => ({ kind: 'step', id: x.n, label: `${x.n}. ${x.t}`, sub: 'Project step' })),
    ...cat.boards.map((x) => ({ kind: 'board', id: x.id, label: x.name, sub: [x.mcu, x.status].filter(Boolean).join(' · '), item: x })),
    ...cat.sensors.map((x) => ({ kind: 'part', id: x.id, label: x.name, sub: `${x.kind_name} · ${x.bus}`, item: x })),
    ...cat.frames.map((x) => ({ kind: 'frame', id: x.id, label: x.name, sub: `${x.group} · ${x.motors} motors`, item: x })),
    ...(cat.motors || []).map((x) => ({ kind: 'motor', id: x.id, label: x.name, item: x })),
    ...(cat.props || []).map((x) => ({ kind: 'prop', id: x.id, label: x.name, item: x })),
    ...(cat.batteries || []).map((x) => ({ kind: 'battery', id: x.id, label: x.name, item: x })),
    ...tests.map((x) => ({ kind: 'test', id: x.id, label: x.name, sub: x.group })),
  ];
  const pickSearch = (it) => {
    if (it.kind === 'page') return nav(it.id);
    if (it.kind === 'step') return go({ k: 'step', n: it.id });
    if (it.kind === 'test') return go({ k: it.id.startsWith('sitl') ? 'simulations' : 'monitoring' });
    const kind = { board: 'board', part: 'sensor', frame: 'frame', motor: 'motor', prop: 'prop', battery: 'battery' }[it.kind];
    show(kind, it.item);
    go({ k: 'step', n: { board: 3, part: 4, frame: 2, motor: 4, prop: 4, battery: 4 }[it.kind] });
  };

  const mainContent = () => {
    if (page.k === 'home') return <HomePage onNav={nav} onCreate={create} onAsk={ask} note={note} />;
    if (page.k === 'step') return (
      <div className="max-w-4xl">
        {stepper}
        {views[page.n]()}
        <div className="flex justify-between pt-6">
          {page.n > 1 ? <Btn onClick={() => go({ k: 'step', n: page.n - 1 })}>← {STEPS[page.n - 2].t}</Btn> : <span />}
          {page.n < 9 && <Btn primary onClick={() => go({ k: 'step', n: page.n + 1 })}>{STEPS[page.n].t} →</Btn>}
        </div>
      </div>
    );
    if (page.k === 'projects') return <div className="max-w-4xl">{projectsPage()}</div>;
    if (page.k === 'research') return <ResearchPage />;
    if (page.k === 'docs') return <DocsPage />;
    if (page.k === 'modules') return <ModulesPage />;
    if (page.k === 'extensions') return <ExtensionsPage status={status} />;
    if (page.k === 'settings') return <SettingsPage prefs={prefs} setPrefs={setPrefs} onClear={clearAll} status={status} />;
    if (page.k === 'machines') return <div className="max-w-4xl">{engViews.db()}</div>;
    if (page.k === 'builds') return <div className="max-w-4xl space-y-10">{views[8]()}<div className="pt-6 border-t border-zinc-200">{views[9]()}</div></div>;
    if (page.k === 'simulations') return <div className="max-w-4xl">{testPanel(['SITL (simulated quad)'], 'Simulations', 'ANSA 0.3 F411 software-in-the-loop: the real control stack flies a simulated quad on this PC. Certainty will connect here later.')}</div>;
    if (page.k === 'monitoring') return <div className="max-w-4xl space-y-10">{testPanel(['Regression gate', 'Host tests (PC)'], 'Monitoring', 'The ANSA 0.3 F411 test suite from its repo: the regression gate and the PC host tests. Results come from the real scripts.')}<div className="pt-6 border-t border-zinc-200">{engViews.tools()}</div><div className="pt-6 border-t border-zinc-200">{engViews.pins()}</div></div>;
    const [t, i, x] = later[page.k] || ['Not found', 'x', ''];
    return <ComingLater title={t} icon={i} text={x} />;
  };

  const showModel = page.k === 'step' || ['projects', 'machines', 'builds'].includes(page.k);

  return (
    <div id="ansa-studio" className="flex bg-white text-[#1d1d1f] overflow-hidden" style={{ zoom, height: `calc(100vh / ${zoom})` }}>
      <Sidebar active={activeNav} onNav={nav} />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar crumb={crumb} items={searchItems} onPick={pickSearch} recent={recent} seenAt={seenAt} onSeen={() => setSeenAt(Date.now())} />
        <div className="flex-1 min-h-0 flex">
          <main key={`${page.k}-${page.n}`} className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden px-8 py-6 panel-fade bg-white">
            {mainContent()}
            {err && <div className="mt-3 max-w-4xl p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">{err}</div>}
          </main>
          <AnsaPanel online={online} activity={activity} onNav={(id) => (id === 'project' ? go({ k: 'step', n: 1 }) : nav(id))}
            project={{ name: projName, to: S.vehicle ? 'project' : 'projects' }} suggestions={suggestions} recent={recent}>
            {showModel && (
              <>
                <div className="rounded-xl border border-zinc-200 overflow-hidden">
                  <div className="px-3 py-2 border-b border-zinc-200 flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-zinc-950 truncate flex items-center gap-2"><Icon n="cube" />{view.title || '3D model'}</span>
                    <span className="text-[10px] text-zinc-400">drag to rotate</span>
                  </div>
                  <Viewer3D modelId={view.model} opts={view.opts} height={220} autoRotate={prefs.autoRotate} spinProps={prefs.spinProps} />
                  {view.photo && (
                    <button className="w-full px-3 py-1.5 border-t border-zinc-200 text-[11px] text-zinc-600 hover:text-zinc-950 text-left"
                      onClick={() => setPhoto({ src: view.photo, caption: `${view.title}${view.credit ? ' — Photo: ' + view.credit : ''}` })}>
                      View real photo →
                    </button>
                  )}
                </div>
                <div className="rounded-xl border border-zinc-200 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[12px] font-semibold text-zinc-950 flex items-center gap-2"><Icon n="check" />Compatibility</span>
                    <Pill tone={res.tone}>{res.label}</Pill>
                  </div>
                  {R.problems.length === 0 ? <div className="text-[11px] text-emerald-700">Everything checks out for ANSA 0.3.</div> : (
                    <ul className="space-y-1.5 max-h-56 overflow-auto">
                      {R.problems.map((p, i) => (
                        <li key={i}>
                          <button onClick={() => go({ k: 'step', n: p.step })}
                            className={`w-full text-left text-[11px] p-2 rounded-lg border ${p.severity === 'block' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                            <b>{STEPS[p.step - 1]?.t}:</b> {p.text}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </AnsaPanel>
        </div>
      </div>

      {photo && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6" onClick={() => setPhoto(null)}>
          <figure className="max-w-4xl max-h-full" onClick={(e) => e.stopPropagation()}>
            <img src={photo.src} alt="" className="max-h-[80vh] w-auto rounded-md" />
            <figcaption className="text-xs text-zinc-300 mt-2">{photo.caption}</figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
