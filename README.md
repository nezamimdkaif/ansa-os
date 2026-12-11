# ANSA Studio — Spaceborn

Web preview and interactive configurator for **ANSA Studio**, built with **React + Vite + Tailwind CSS**, **Node.js (Express)**, and **Docker**.

## Run with Docker

```bash
docker compose up --build
```

Then open http://localhost:3000.

## Run Locally (Development)

```bash
# 1. Start the Node.js backend
cd server
npm install
npm start

# 2. In another terminal, start the React + Tailwind dev server
cd client
npm install
npm run dev
```

## ANSA Studio app (`/ansa-studio`)

The website stays at `/`. The ANSA Studio app, built after the team's design (`client/public/assets/ansa-studio-hero.jpg`), lives at **`/ansa-studio`**:

- **Home**: the design's dashboard (Create Something New, Spaceborn Ecosystem, ANSA panel with real activity).
- **Projects → 9 steps**: vehicle → frame → board → sensors & propulsion → purpose → control → safety → Firmware Studio → flash & check (`/ansa-studio/project/1` … `/9`).
- **Compatibility engine** (`client/src/data/engine.js` + `catalog.js`): the six checks against the ANSA 0.3 STM32F411 profile. It is checked against the Python reference (`tools/parity.py`). It includes the SimonK 30A (PWM only, 2–3S), the A2212 1000KV, 1045 props and 3S/4S LiPo, and starting tune values from the prop size.
- **ANSA 0.3 F411 integration** (server): real CMake + ARM GCC builds (`build_out/`), the F411 regression gate, host tests and SITL runs (Simulations, Monitoring), F411 docs (Documentation) and modules (Module Library). Nothing is ever flashed.
- **3D models** (`client/src/three/`): three.js models for frames, boards, sensors and propulsion parts.

### Run it

```bash
cd client && npm install && npm run build
cd ../server && npm install && PORT=3000 node index.js     # http://localhost:3000/ansa-studio
```

The server finds the F411 project through `ANSA_F411_DIR` and the planning PDFs through `ANSA_PLAN_DIR`. The firmware tools (CMake, Ninja, ARM GCC) must be installed on the same PC.

### Regression gate

```bash
sh check.sh    # engine tests, JS-vs-Python parity, client build, API smoke, 3D models, headless-Firefox UI smoke
```
