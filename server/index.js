// ANSA Studio server (Express, ESM). Compatibility engine API + build/gate jobs + built client.
// Nothing is ever flashed; the F411 source folder is never edited (builds go to <repo>/build_out/<id>/).
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { execFileSync, spawn } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, '..');

// Shared engine: ./shared (Docker) if it exists, else ../client/src/data (local checkout).
const SHARED = fs.existsSync(path.join(__dirname, 'shared', 'engine.js'))
  ? path.join(__dirname, 'shared') : path.join(REPO, 'client', 'src', 'data');
const { checkConfig, buildCommand } = await import(pathToFileURL(path.join(SHARED, 'engine.js')).href);
const { CATALOG } = await import(pathToFileURL(path.join(SHARED, 'catalog.js')).href);

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const F411 = process.env.ANSA_F411_DIR || '/home/nezami/Documents/spaceborn/ANSA-0.3-F411';
const OUT = path.join(REPO, 'build_out');
const ARM_BIN = '/opt/gcc-arm-none-eabi-10-2020-q4-major/bin';

// built client: ./public (Docker) or ../client/dist (local); image folders for photos
const publicDir = [path.join(__dirname, 'public'), path.join(REPO, 'client', 'dist')].find((d) => fs.existsSync(d)) || null;
const imgDir = [publicDir && path.join(publicDir, 'img'), path.join(REPO, 'client', 'public', 'img')]
  .find((d) => d && fs.existsSync(d)) || null;

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

// ------------------------------------------------------------------ jobs
const JOBS = new Map();
let busy = false; // one build/gate at a time

function runJob(job, cmds, env) {
  return new Promise((resolve) => {
    if (busy) { Object.assign(job, { state: 'failed', log: 'Another build or gate is already running. Wait for it.\n' }); return resolve(); }
    busy = true;
    job.state = 'running';
    const finish = (state, extra = {}) => { Object.assign(job, { state, ended: Date.now() / 1000 }, extra); busy = false; resolve(); };
    const next = (i) => {
      if (i >= cmds.length) return finish('passed');
      const [cmd, cwd] = cmds[i];
      job.log += '$ ' + cmd.join(' ') + '\n';
      let p;
      try { p = spawn(cmd[0], cmd.slice(1), { cwd, env }); } catch (e) { job.log += `\nERROR: ${e.message}\n`; return finish('failed'); }
      p.stdout.on('data', (d) => { job.log += d; });
      p.stderr.on('data', (d) => { job.log += d; });
      p.on('error', (e) => { job.log += `\nERROR: ${e.message}\n`; finish('failed'); });
      p.on('close', (code) => { if (code !== 0) finish('failed', { rc: code }); else next(i + 1); });
    };
    next(0);
  });
}

function startJob(kind, cmds, after) {
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 8);
  const job = { id, kind, state: 'queued', log: '', started: Date.now() / 1000 };
  JOBS.set(id, job);
  const env = { ...process.env, PATH: ARM_BIN + ':' + (process.env.PATH || '') };
  runJob(job, cmds, env).then(() => { if (after && job.state === 'passed') after(job); });
  return job;
}

function fileInfo(p) {
  try {
    const st = fs.statSync(p);
    if (!st.isFile()) return null;
    const d = new Date(st.mtimeMs);
    const pad = (n) => String(n).padStart(2, '0');
    return { path: p, bytes: st.size, modified: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`, sha256: sha256(fs.readFileSync(p)) };
  } catch { return null; }
}

function status() {
  const tools = {};
  for (const t of ['cmake', 'ninja', 'arm-none-eabi-gcc', 'st-flash', 'dfu-util']) {
    const dirs = (process.env.PATH || '').split(path.delimiter).concat(ARM_BIN);
    const p = dirs.map((d) => path.join(d, t)).find((f) => { try { fs.accessSync(f, fs.constants.X_OK); return fs.statSync(f).isFile(); } catch { return false; } }) || null;
    let version = null;
    if (p) {
      try { version = execFileSync(p, ['--version'], { timeout: 5000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n')[0]; } catch { version = 'found'; }
    }
    tools[t] = { path: p, version };
  }
  const binaries = {};
  for (const b of CATALOG.builds) {
    binaries[b.id] = { project: fileInfo(path.join(F411, 'build', b.id, b.file)), studio: fileInfo(path.join(OUT, b.id, b.file)) };
  }
  return { f411_dir: F411, f411_found: fs.existsSync(path.join(F411, 'CMakeLists.txt')), tools, binaries, out_dir: OUT };
}

function generate(cfg) {
  const report = checkConfig(cfg);
  const b = report.build || CATALOG.builds.find((x) => x.id === 'Release');
  const [configure, build] = buildCommand(F411, path.join(OUT, b.id), b.id);
  const doc = { ansa_studio: 'ansa-os-0.1', firmware: 'ANSA 0.3', target: 'ANSA_F411',
    vehicle: cfg.vehicle, frame: cfg.frame, board: cfg.board, sensors: cfg.sensors, purpose: cfg.purpose,
    modes: cfg.modes, safety: cfg.safety, build: b.id, motors_live: b.motors,
    compatibility: report.result, pins: report.pins };
  if (report.propulsion) {
    doc.propulsion = cfg.propulsion;
    if (report.propulsion.tuning) doc.tuning = report.propulsion.tuning;
  }
  const text = JSON.stringify(doc, null, 2);
  return { config: doc, text, sha256: sha256(Buffer.from(text)), commands: [configure.join(' '), build.join(' ')],
    output: path.join(OUT, b.id, b.file), result: report.result, problems: report.problems,
    ...(report.propulsion ? { propulsion: report.propulsion } : {}) };
}

function withPhotos(cat) {
  const out = JSON.parse(JSON.stringify(cat));
  let files = new Set();
  let credits = {};
  if (imgDir) {
    files = new Set(fs.readdirSync(imgDir));
    try { credits = JSON.parse(fs.readFileSync(path.join(imgDir, 'credits.json'), 'utf8')); } catch { /* none */ }
  }
  for (const group of ['vehicles', 'frames', 'boards', 'sensors']) {
    for (const it of out[group]) {
      for (const ext of ['jpg', 'png', 'webp']) {
        if (files.has(`${it.id}.${ext}`)) { it.photo = `/img/${it.id}.${ext}`; it.credit = credits[it.id] || ''; break; }
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ API
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'ansa-studio-web', version: '1.2.0' }));
app.get('/api/catalog', (_req, res) => res.json(withPhotos(CATALOG)));
app.get('/api/status', (_req, res) => res.json(status()));
app.get('/api/job/:id', (req, res) => {
  const job = JOBS.get(req.params.id);
  res.status(job ? 200 : 404).json(job || { error: 'no such job' });
});

const needBody = (req, res, next) => (isObj(req.body) ? next() : res.status(400).json({ error: 'bad JSON' }));
const safe = (fn) => (req, res) => { try { fn(req, res); } catch (e) { res.status(400).json({ error: 'bad configuration: ' + e.message }); } };

app.post('/api/check', needBody, safe((req, res) => res.json(checkConfig(req.body))));
app.post('/api/generate', needBody, safe((req, res) => res.json(generate(req.body))));

app.post('/api/build', needBody, (req, res) => {
  const bid = req.body.build;
  const cmds = typeof bid === 'string' ? buildCommand(F411, path.join(OUT, bid), bid) : null;
  if (!cmds) return res.status(400).json({ error: 'unknown build' });
  const [configure, build, b] = cmds;
  if (b.motors && !req.body.motors_live_ack) return res.status(400).json({ error: 'Flight build needs motors_live_ack' });
  const size = [path.join(ARM_BIN, 'arm-none-eabi-size'), path.join(OUT, bid, b.file.replace('.bin', '.elf'))];
  const after = (job) => {
    const info = fileInfo(path.join(OUT, bid, b.file));
    job.artifact = info;
    try { job.log += '\n$ ' + size.join(' ') + '\n' + execFileSync(size[0], size.slice(1), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { /* size tool optional */ }
    if (info) job.log += `\nOutput: ${info.path}\n${info.bytes} bytes, SHA-256 ${info.sha256}\n`;
  };
  res.json(startJob('build:' + bid, [[configure, REPO], [build, REPO]], after));
});
app.post('/api/gate', needBody, (_req, res) => res.json(startJob('gate', [[['sh', 'tools/check_all.sh', '--fast'], F411]])));

// The ANSA 0.3 F411 test suite (from the F411 repo). Only these exact commands can run.
const TESTS = [
  { id: 'gate_fast', group: 'Regression gate', name: 'check_all.sh --fast', cmd: ['sh', 'tools/check_all.sh', '--fast'], desc: 'All firmware builds, host tests, F411 SITL sweeps, safety and ELF checks (skips the 16 MHz build and baseline SITL).' },
  { id: 'gate_full', group: 'Regression gate', name: 'check_all.sh (full)', cmd: ['sh', 'tools/check_all.sh'], desc: 'Clean rebuild of every firmware variant plus everything above. Takes several minutes.' },
  { id: 'host_unit', group: 'Host tests (PC)', name: 'Unit tests (B1)', cmd: ['sh', 'tests/host/run_unit_tests.sh'], desc: 'Estimator, bridge, PID, mixer, FSM with fixed inputs.' },
  { id: 'host_drivers', group: 'Host tests (PC)', name: 'Sensor drivers', cmd: ['sh', 'tests/host/run_host_tests.sh'], desc: 'Real F411 sensor driver sources against fake buses.' },
  { id: 'host_dshot', group: 'Host tests (PC)', name: 'DShot driver', cmd: ['sh', 'tests/host/run_dshot_tests.sh'], desc: 'Encode/CRC, clamping, DShot600 timing at 84 MHz, DMA2 flag.' },
  { id: 'host_ibus', group: 'Host tests (PC)', name: 'iBUS parser', cmd: ['sh', 'tests/host/run_ibus_tests.sh'], desc: 'Pure iBUS parser tests.' },
  { id: 'host_rc', group: 'Host tests (PC)', name: 'RC manual flight', cmd: ['sh', 'tests/host/run_rc_manual_tests.sh'], desc: 'RC decode, arm/disarm, FSM manual build, bridge kill, manual attitude.' },
  { id: 'host_replay', group: 'Host tests (PC)', name: 'Sensor log replay (B3)', cmd: ['sh', 'tests/host/run_replay_tests.sh'], desc: 'Sensor log format/parse and replay end to end.' },
  { id: 'sitl_f411', group: 'SITL (simulated quad)', name: 'F411 SITL, one flight', cmd: ['sh', 'tools/run_sitl_f411.sh', '--quiet'], desc: 'MPU6050 + BMP388 model, no mag/GPS: rest, arm, take off to 2 m, hover, roll push, land.' },
  { id: 'sitl_f411_sweep', group: 'SITL (simulated quad)', name: 'F411 SITL sweep', cmd: ['sh', 'tools/run_sitl_f411.sh', '--sweep'], desc: 'Seeds 1–5, fast gyro on and off (10 flights).' },
  { id: 'sitl_manual', group: 'SITL (simulated quad)', name: 'Manual-flight SITL', cmd: ['sh', 'tools/run_sitl_manual.sh', '--quiet'], desc: 'Real RC code + bridge + controller + mixer against the quad plant.' },
  { id: 'sitl_manual_sweep', group: 'SITL (simulated quad)', name: 'Manual-flight SITL sweep', cmd: ['sh', 'tools/run_sitl_manual.sh', '--sweep'], desc: 'Seeds, kill/RC-loss, disturbance 0–0.1, model mismatch (15 runs).' },
  { id: 'sitl_baseline', group: 'SITL (simulated quad)', name: 'Baseline SITL (Pixhawk sensors)', cmd: ['sh', 'tools/run_sitl_baseline.sh', '--quiet'], desc: 'Older harness with mag + GPS.' },
];
// ---- read-only project info for the Studio pages (Documentation, Module Library, Research)
const PLAN_DIR = process.env.ANSA_PLAN_DIR || '/home/nezami/Documents/spaceborn/ANSA 0.5/tex';
const DOCS = [
  { id: 'claude', file: 'CLAUDE.md', title: 'ANSA 0.3 F411: project guide', desc: 'What the firmware is, how it is built and its rules.' },
  { id: 'flight_test', file: 'HARDWARE_FLIGHT_TEST.md', title: 'Hardware flight test', desc: 'Step-by-step bring-up from power-on to first hover.' },
  { id: 'plan', file: 'PLAN.md', title: 'Development plan', desc: 'Phases, tasks and what is done.' },
  { id: 'kernel_review', file: 'KERNEL_ZIP_REVIEW.md', title: 'Kernel review', desc: 'Review notes on the RTOS kernel.' },
];
app.get('/api/docs', (_req, res) => res.json(DOCS.map((d) => ({ ...d, found: fs.existsSync(path.join(F411, d.file)) }))));
app.get('/api/docs/:id', (req, res) => {
  const d = DOCS.find((x) => x.id === req.params.id);
  if (!d) return res.status(404).json({ error: 'no such document' });
  try { res.json({ ...d, text: fs.readFileSync(path.join(F411, d.file), 'utf8') }); } catch { res.status(404).json({ error: `${d.file} not found` }); }
});
const MODULES = [
  ['Control_stack', 'Control stack', 'Attitude and rate PID, mixer (Quad X + geometric), failsafe manager, motor model, DShot driver.'],
  ['Fsm', 'Flight state machine', 'Arming, modes, RC manual flight, the control bridge.'],
  ['Sensors', 'Sensors', 'MPU6050, BMP388, attitude estimator, gyro calibration.'],
  ['Protocols', 'Protocols', 'iBUS receiver and other link protocols.'],
  ['safety_runtime', 'Safety runtime', 'Health checks, watchdog and emergency handling.'],
  ['mission_runtime', 'Mission runtime', 'Mission sequencing.'],
  ['policy_runtime', 'Policy runtime', 'Policy rules.'],
  ['security_runtime', 'Security runtime', 'Security checks.'],
  ['Port', 'RTOS port', 'Kernel port layer for the STM32F411.'],
  ['Board', 'Board support', 'Clock, pins and peripherals of the Black Pill.'],
  ['Src', 'Application', 'main(), tasks and runtime glue.'],
  ['integration', 'Integration', 'Glue between the layers.'],
];
function listFiles(dir) {
  const out = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (/\.(c|h)$/.test(e.name)) out.push(path.relative(F411, f)); } };
  try { walk(dir); } catch { /* missing folder */ }
  return out.sort();
}
app.get('/api/modules', (_req, res) => res.json(MODULES.map(([dir, name, desc]) => {
  const files = listFiles(path.join(F411, dir));
  return { id: dir, name, desc, found: files.length > 0, c: files.filter((f) => f.endsWith('.c')).length, h: files.filter((f) => f.endsWith('.h')).length, files };
})));
app.get('/api/research', (_req, res) => {
  let files = [];
  try { files = fs.readdirSync(PLAN_DIR).filter((f) => f.endsWith('.pdf')).sort(); } catch { /* folder missing */ }
  res.json(files.map((f) => ({ id: f, title: f.replace(/\.pdf$/, '').replace(/_/g, ' '), bytes: fs.statSync(path.join(PLAN_DIR, f)).size })));
});
app.get('/api/research/:file', (req, res) => {
  const f = path.basename(req.params.file);
  if (!f.endsWith('.pdf') || f !== req.params.file) return res.status(400).json({ error: 'bad file' });
  const full = path.join(PLAN_DIR, f);
  if (!fs.existsSync(full)) return res.status(404).json({ error: 'not found' });
  res.type('application/pdf').sendFile(full);
});

app.get('/api/tests', (_req, res) => res.json(TESTS.map(({ cmd, ...t }) => ({ ...t, command: cmd.join(' '), found: fs.existsSync(path.join(F411, cmd[1])) }))));
app.post('/api/test', needBody, (req, res) => {
  const t = TESTS.find((x) => x.id === req.body?.id);
  if (!t) return res.status(400).json({ error: 'unknown test' });
  if (!fs.existsSync(path.join(F411, t.cmd[1]))) return res.status(404).json({ error: `${t.cmd[1]} not found in ${F411}` });
  res.json(startJob('test:' + t.id, [[t.cmd, F411]]));
});

// Old endpoint, kept working through the new engine. Old ids are mapped; the old UI never modelled RC/ESC, so they are assumed present.
const LEGACY_BOARDS = { f411: ['f411_blackpill', 'F411_BLACKPILL'], f401: ['f401', 'F401_BLACKPILL'], l476: ['l476', 'L476_NUCLEO'],
  elara: ['elara', 'ELARA_SB_F7'], pixhawk: ['pixhawk6x', 'PX4_FMU_V6X'], elio: ['elio', 'SB_ELIO_V02'] };
app.post('/api/compatibility', needBody, safe((req, res) => {
  const { vehicle = 'multirotor', board = 'f411', sensors = [], app: appName = '' } = req.body;
  const [boardId, pack] = LEGACY_BOARDS[board] || LEGACY_BOARDS.f411;
  const ids = (Array.isArray(sensors) ? sensors : []).filter((s) => typeof s === 'string');
  const needsGps = ['Autonomous', 'Surveying', 'Long-Range'].some((w) => String(appName).includes(w));
  const cfg = { vehicle: vehicle === 'multirotor' ? 'drone' : vehicle, frame: 'quad_x', board: boardId, purpose: needsGps ? 'waypoint' : 'manual_angle',
    modes: [], safety: [], build: 'Release',
    sensors: [...new Set([...ids, 'ibus_rx', 'dshot_esc'])].map((id) => ({ id })) };
  const r = checkConfig(cfg);
  const has = (step, sev) => r.problems.some((p) => p.step === step && (!sev || p.severity === sev));
  const sc = (n) => r.sensors.flatMap((s) => s.checks.filter((c) => c.check.startsWith(n)));
  const pass = (n) => sc(n).every((c) => c.status === 'pass');
  const mandatory = !r.problems.some((p) => p.severity === 'block' && /mandatory/.test(p.text)) && !(needsGps && !r.purposes.find((p) => p.id === 'waypoint').available);
  const warn = sc('5').some((c) => c.status === 'warn');
  const checks = [
    { label: '1. Board supports vehicle', ok: ![1, 2, 3].some((s) => has(s, 'block')) },
    { label: '2. Required buses available', ok: pass('1') && pass('2') },
    { label: '3. Pin & peripheral resources', ok: pass('3') },
    { label: '4. No shared-bus conflicts', ok: pass('4') },
    { label: '5. C RTOS drivers available', ok: !warn, warn },
    { label: '6. App mandatory sensors', ok: mandatory },
  ];
  const status = r.result === 'supported' ? 'FULLY SUPPORTED' : r.result === 'partial' ? 'PARTIALLY SUPPORTED' : 'INCOMPATIBLE';
  res.json({ status, checks, boardPack: pack, report: r });
}));

app.all('/api/*', (_req, res) => res.status(404).json({ error: 'not found' }));

// ------------------------------------------------------------------ client
if (publicDir) {
  app.use((req, res, next) => (req.path.includes('..') ? res.status(404).json({ error: 'not found' }) : next()));
  app.use(express.static(publicDir));
  app.get('*', (_req, res) => res.sendFile(path.join(publicDir, 'index.html')));
}

// JSON errors (bad JSON, too large) -> 400, never an HTML stack trace
app.use((err, _req, res, _next) => {
  const code = err.status && err.status >= 400 && err.status < 500 ? 400 : 500;
  res.status(code).json({ error: code === 400 ? 'bad JSON' : 'server error' });
});

app.listen(PORT, HOST, () => console.log(`ANSA Studio server listening on http://${HOST}:${PORT} (F411: ${F411})`));
