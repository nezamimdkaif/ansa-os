import { useState, useEffect, useMemo } from 'react';
import { VEHICLES as DEFAULT_VEHICLES, BOARDS as DEFAULT_BOARDS, SENSORS as DEFAULT_SENSORS } from '../data/hardwareData';

function VehicleSvg({ id }) {
  switch (id) {
    case 'multirotor':
      return (
        <svg className="w-11 h-11 text-zinc-800 shrink-0" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6">
          <line x1="16" y1="16" x2="48" y2="48" />
          <line x1="48" y1="16" x2="16" y2="48" />
          <rect x="26" y="26" width="12" height="12" rx="3" fill="#ffffff" />
          <circle cx="16" cy="16" r="8" className="rotor-spin" strokeDasharray="6 3" />
          <circle cx="48" cy="16" r="8" className="rotor-spin" strokeDasharray="6 3" />
          <circle cx="16" cy="48" r="8" className="rotor-spin" strokeDasharray="6 3" />
          <circle cx="48" cy="48" r="8" className="rotor-spin" strokeDasharray="6 3" />
        </svg>
      );
    case 'rover':
      return (
        <svg className="w-11 h-11 text-zinc-800 shrink-0" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="16" y="20" width="32" height="24" rx="4" fill="#ffffff" />
          <rect x="10" y="16" width="8" height="12" rx="2" />
          <rect x="46" y="16" width="8" height="12" rx="2" />
          <rect x="10" y="36" width="8" height="12" rx="2" />
          <rect x="46" y="36" width="8" height="12" rx="2" />
          <circle cx="32" cy="32" r="4" className="flow-dot" fill="currentColor" />
        </svg>
      );
    case 'fixedwing':
      return (
        <svg className="w-11 h-11 text-zinc-800 shrink-0" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M32 10 L36 28 L56 36 L56 41 L36 37 L35 50 L43 54 L43 57 L32 54 L21 57 L21 54 L29 50 L28 37 L8 41 L8 36 L28 28 Z" fill="#ffffff" />
        </svg>
      );
    case 'humanoid':
      return (
        <svg className="w-11 h-11 text-zinc-800 shrink-0" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="32" cy="14" r="5" fill="#ffffff" />
          <rect x="24" y="22" width="16" height="18" rx="3" fill="#ffffff" />
          <path d="M24 25 L15 36 M40 25 L49 36 M28 40 L25 56 M36 40 L39 56" />
          <circle cx="15" cy="36" r="2" className="flow-dot" fill="currentColor" />
          <circle cx="49" cy="36" r="2" className="flow-dot" fill="currentColor" />
        </svg>
      );
    default:
      return (
        <svg className="w-11 h-11 text-zinc-800 shrink-0" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6">
          <polygon points="32,10 52,22 52,42 32,54 12,42 12,22" fill="#ffffff" />
          <circle cx="32" cy="32" r="6" className="flow-dot" />
          <line x1="32" y1="10" x2="32" y2="26" />
          <line x1="52" y1="42" x2="37" y2="35" />
          <line x1="12" y1="42" x2="27" y2="35" />
        </svg>
      );
  }
}

function BoardThumb({ id }) {
  if (id === 'elara') {
    return <img src="/assets/elara_fc_front.jpg" alt="ELARA F7" className="w-11 h-11 rounded-md object-cover border border-zinc-200 shrink-0" />;
  }
  if (id === 'elio') {
    return <img src="/photo_2026-11-25_19-57-07.jpg" alt="SB ELIO" className="w-11 h-11 rounded-md object-contain bg-zinc-950 border border-zinc-200 shrink-0" />;
  }
  if (id === 'l476') {
    return <img src="/assets/setup_runtime.jpg" alt="STM32 Nucleo" className="w-11 h-11 rounded-md object-cover border border-zinc-200 shrink-0" />;
  }
  return (
    <div className="w-11 h-11 rounded-md bg-[#f5f5f7] border border-zinc-200 flex items-center justify-center text-zinc-800 shrink-0">
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3" />
      </svg>
    </div>
  );
}

export default function Configurator({ onOpenLightbox }) {
  const [vehicles, setVehicles] = useState(DEFAULT_VEHICLES);
  const [boards, setBoards] = useState(DEFAULT_BOARDS);
  const [sensorsList, setSensorsList] = useState(DEFAULT_SENSORS);

  const [step, setStep] = useState(1);
  const [vehicle, setVehicle] = useState('multirotor');
  const [boardId, setBoardId] = useState('f411');
  const [selectedSensors, setSelectedSensors] = useState(['mpu6050', 'bmp280', 'ist8310', 'neom9n']);
  const [appName, setAppName] = useState('Autonomous Navigation');
  const [failsafe, setFailsafe] = useState({
    gps: 'Return to Home',
    batt: 'Emergency Land / Safe Stop',
    fault: 'Safe State & Disarm',
  });

  const [built, setBuilt] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('IDLE — READY TO BUILD');
  const [targetState, setTargetState] = useState('Standby');
  const [isRunningRtos, setIsRunningRtos] = useState(false);
  const [consoleLog, setConsoleLog] = useState('Ready. Click "1. Build Firmware" to run CMake + Ninja + ARM GCC.\n');

  useEffect(() => {
    fetch('/api/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        // The server now serves the ANSA Studio catalog (different shape); only use the old one.
        if (data?.vehicles && data?.boards?.[0]?.vehicles && data?.sensors?.[0]?.vehicles) {
          setVehicles(data.vehicles);
          setBoards(data.boards);
          setSensorsList(data.sensors);
        }
      })
      .catch(() => {});
  }, []);

  const currentVehicle = useMemo(() => vehicles.find((v) => v.id === vehicle) || vehicles[0], [vehicles, vehicle]);
  const currentBoard = useMemo(() => boards.find((b) => b.id === boardId) || boards[0], [boards, boardId]);

  const compatibility = useMemo(() => {
    const selected = sensorsList.filter((s) => selectedSensors.includes(s.id));
    const busOk = selected.every((s) => currentBoard.buses.includes(s.bus));
    const hasImu = selected.some((s) => s.group === 'IMU');
    const needsGps = appName.includes('Autonomous') || appName.includes('Surveying') || appName.includes('Long-Range');
    const hasGps = selected.some((s) => s.group === 'GNSS / Positioning');
    const experimentalUsed = selected.some((s) => s.experimental);

    const checks = [
      { label: '1. Board supports vehicle', ok: currentBoard.vehicles.includes(vehicle) },
      { label: '2. Required buses available', ok: busOk },
      { label: '3. Pin & peripheral resources', ok: selected.length <= 6 },
      { label: '4. No shared-bus conflicts', ok: !(selected.filter((s) => s.bus === 'I2C').length > 4) },
      { label: '5. C RTOS drivers available', ok: !experimentalUsed, warn: experimentalUsed },
      { label: '6. App mandatory sensors', ok: hasImu && (!needsGps || hasGps) },
    ];

    let status = 'FULLY SUPPORTED';
    let pillClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (!busOk || !hasImu || (needsGps && !hasGps) || !currentBoard.vehicles.includes(vehicle)) {
      status = 'INCOMPATIBLE';
      pillClass = 'bg-rose-50 text-rose-700 border-rose-200';
    } else if (experimentalUsed) {
      status = 'PARTIALLY SUPPORTED';
      pillClass = 'bg-amber-50 text-amber-700 border-amber-200';
    }

    return { checks, status, pillClass, needsGps, hasGps, hasImu, busOk };
  }, [sensorsList, selectedSensors, currentBoard, appName, vehicle]);

  const handleSelectVehicle = (id) => {
    setVehicle(id);
    const v = vehicles.find((x) => x.id === id);
    if (v) setAppName(v.apps[0]);
    const validBoards = boards.filter((b) => b.vehicles.includes(id));
    if (validBoards.length && !validBoards.some((b) => b.id === boardId)) {
      setBoardId(validBoards[0].id);
    }
    setBuilt(false);
  };

  const handleSelectBoard = (id) => {
    setBoardId(id);
    const b = boards.find((x) => x.id === id);
    if (b?.integrated?.length) {
      setSelectedSensors((prev) => Array.from(new Set([...prev, ...b.integrated])));
    }
    setBuilt(false);
  };

  const handleToggleSensor = (id) => {
    if (currentBoard.integrated.includes(id)) return;
    setSelectedSensors((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setBuilt(false);
  };

  const handleReset = () => {
    setStep(1);
    setVehicle('multirotor');
    setBoardId('f411');
    setSelectedSensors(['mpu6050', 'bmp280', 'ist8310', 'neom9n']);
    setAppName('Autonomous Navigation');
    setBuilt(false);
    setProgress(0);
    setStatusLabel('IDLE — READY TO BUILD');
    setTargetState('Standby');
    setIsRunningRtos(false);
    setConsoleLog('Ready. Click "1. Build Firmware" to run CMake + Ninja + ARM GCC.\n');
  };

  const runBuild = (callback) => {
    if (compatibility.status === 'INCOMPATIBLE') {
      const reason = `${!compatibility.hasImu ? 'Missing IMU. ' : ''}${compatibility.needsGps && !compatibility.hasGps ? 'Selected application requires a GNSS receiver. ' : ''}${!compatibility.busOk ? 'Required bus not available on selected board.' : ''}`;
      setConsoleLog(`[COMPATIBILITY ERROR] Build blocked.\nReason: ${reason}`);
      setStatusLabel('BUILD BLOCKED BY COMPATIBILITY ENGINE');
      setProgress(0);
      return;
    }

    const drivers = sensorsList.filter((s) => selectedSensors.includes(s.id)).map((s) => s.driver).join(', ');
    setStatusLabel('COMPILING FIRMWARE (CMAKE + NINJA)...');
    setProgress(35);
    setConsoleLog(`$ cmake --preset ${currentBoard.pack.toLowerCase()} -DVEHICLE=${vehicle}\n-- Configuring ANSA C11/C17 RTOS...\n-- Generating board.json manifest\n`);

    setTimeout(() => {
      setProgress(70);
      setConsoleLog((prev) => `${prev}$ cmake --build --preset ${currentBoard.pack.toLowerCase()}\n[1/14] Compiling kernel/scheduler.c\n[6/14] Compiling drivers/${drivers}\n[14/14] Linking ansa_fw_v1.1.elf\n`);
    }, 450);

    setTimeout(() => {
      setBuilt(true);
      setProgress(100);
      setStatusLabel('BUILD SUCCEEDED (ELF / HEX / BIN READY)');
      setConsoleLog((prev) => `${prev}arm-none-eabi-objcopy -O binary ansa_fw_v1.1.elf ansa_fw_v1.1.bin\n[OK] Output: ansa_fw_v1.1.bin (48.2 KB) · SHA256: 8f3a..c91d\n`);
      if (callback) callback();
    }, 950);
  };

  const executeFlash = () => {
    setStatusLabel('FLASHING TARGET VIA SWD...');
    setProgress(25);
    setConsoleLog((prev) => `${prev}\n$ STM32_Programmer_CLI -c port=SWD -w ansa_fw_v1.1.bin 0x08000000 -v -rst\nTarget verified: ${currentBoard.name} (${currentBoard.mcu})\nErasing sectors...`);

    setTimeout(() => {
      setProgress(75);
      setConsoleLog((prev) => `${prev}\nProgramming 48.2 KB... Verifying checksum...`);
    }, 500);

    setTimeout(() => {
      setProgress(100);
      setStatusLabel('FLASH & VERIFY COMPLETE · TARGET RUNNING');
      setTargetState('Running RTOS');
      setIsRunningRtos(true);
      setConsoleLog((prev) => `${prev}\n[SUCCESS] Target reset. RTOS heartbeats active.\n`);
    }, 1050);
  };

  const runFlash = () => {
    if (!built) {
      setConsoleLog((prev) => `${prev}\n[INFO] Running build before flash...\n`);
      runBuild(() => executeFlash());
    } else {
      executeFlash();
    }
  };

  const sensorGroups = useMemo(() => {
    const filtered = sensorsList.filter((s) => s.vehicles.includes(vehicle));
    return [...new Set(filtered.map((s) => s.group))];
  }, [sensorsList, vehicle]);

  const activeSensorNames = useMemo(
    () => sensorsList.filter((s) => selectedSensors.includes(s.id)).map((s) => s.name).join(', ') || 'None',
    [sensorsList, selectedSensors]
  );

  const steps = [
    { num: 1, code: '01', label: 'Vehicle' },
    { num: 2, code: '02', label: 'Board / Controller' },
    { num: 3, code: '03', label: 'Sensors' },
    { num: 4, code: '04', label: 'Application & Safety' },
    { num: 5, code: '05', label: 'Build & Flash' },
  ];

  return (
    <section id="studio-demo" className="py-16 lg:py-24 bg-white border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-sans font-semibold text-2xl sm:text-3xl tracking-tight text-zinc-950">
              ANSA Studio Configurator
            </h2>
            <p className="text-sm text-zinc-600 mt-1.5 max-w-2xl leading-relaxed">
              Walk through the configuration pipeline in your browser: select a vehicle, choose a controller board, attach sensors, inspect compatibility checks, and simulate firmware generation and flashing.
            </p>
          </div>

          <button
            onClick={handleReset}
            className="self-start md:self-auto px-3.5 py-2 rounded-md bg-[#f5f5f7] hover:bg-zinc-200 border border-zinc-200 font-sans font-medium text-xs text-zinc-900 transition-colors"
          >
            Reset Configuration
          </button>
        </div>

        <div className="reveal-item reveal-window rounded-md bg-white border border-zinc-200 overflow-hidden shadow-sm">
          <div className="px-4 py-3 bg-[#f5f5f7] border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-300" />
              <span className="ml-2 font-sans font-medium text-xs text-zinc-800">ANSA Studio — Project Configurator</span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="text-zinc-500">COMPATIBILITY:</span>
              <span className={`px-2 py-0.5 rounded-sm border ${compatibility.pillClass}`}>{compatibility.status}</span>
            </div>
          </div>

          <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex flex-wrap gap-2 font-sans text-xs font-medium">
            {steps.map((s) => (
              <button
                key={s.num}
                onClick={() => setStep(s.num)}
                className={`px-3 py-1.5 rounded-md border transition-colors ${
                  step === s.num
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-white text-zinc-600 border-zinc-200 hover:text-zinc-950'
                }`}
              >
                <span className="font-mono mr-1">{s.code}</span> {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-8 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-zinc-200 min-h-[430px] flex flex-col justify-between bg-white">
              {step === 1 && (
                <div className="panel-fade space-y-5">
                  <div>
                    <h3 className="font-sans font-semibold tracking-tight text-lg text-zinc-950">Select Vehicle Category</h3>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      Your vehicle choice filters compatible controllers, required sensors, control loops, and failsafe behaviors.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {vehicles.map((v, idx) => (
                      <button
                        key={v.id}
                        onClick={() => handleSelectVehicle(v.id)}
                        style={{ transitionDelay: `${idx * 60}ms` }}
                        className={`text-left p-4 rounded-md border transition-all duration-500 flex items-center gap-3.5 ${
                          v.id === vehicle ? 'bg-[#f5f5f7] border-zinc-950' : 'bg-white border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        <VehicleSvg id={v.id} />
                        <div className="min-w-0">
                          <div className="font-sans font-semibold tracking-tight text-sm text-zinc-950">{v.name}</div>
                          <div className="font-mono text-[11px] text-zinc-500 mt-1">{v.sub}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => setStep(2)}
                      className="px-4 py-2 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white font-sans font-medium text-xs transition-colors"
                    >
                      Next: Select Board &rarr;
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="panel-fade space-y-5">
                  <div>
                    <h3 className="font-sans font-semibold tracking-tight text-lg text-zinc-950">Select Controller / Board Pack</h3>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      Validated hardware profiles define MCU specs, peripheral buses, integrated sensors, and CMake firmware targets.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {boards.map((b) => {
                      const supported = b.vehicles.includes(vehicle);
                      return (
                        <button
                          key={b.id}
                          onClick={() => handleSelectBoard(b.id)}
                          className={`text-left p-4 rounded-md border transition-all flex items-center gap-3.5 ${
                            b.id === boardId ? 'bg-[#f5f5f7] border-zinc-950' : 'bg-white border-zinc-200 hover:border-zinc-400'
                          } ${!supported ? 'opacity-50' : ''}`}
                        >
                          <BoardThumb id={b.id} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-sans font-semibold tracking-tight text-sm text-zinc-950 truncate">{b.name}</span>
                              <span
                                className={`font-mono text-[10px] px-1.5 py-0.5 rounded-sm shrink-0 border ${
                                  supported ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                {supported ? 'COMPATIBLE' : 'UNSUPPORTED'}
                              </span>
                            </div>
                            <div className="font-mono text-[11px] text-zinc-600 mt-1">{b.mcu}</div>
                            <div className="font-mono text-[10px] text-zinc-500 mt-1.5">BUSES: {b.buses.join(' · ')}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex justify-between pt-2">
                    <button onClick={() => setStep(1)} className="px-4 py-2 rounded-md bg-[#f5f5f7] border border-zinc-200 text-zinc-800 font-sans font-medium text-xs">&larr; Back</button>
                    <button onClick={() => setStep(3)} className="px-4 py-2 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white font-sans font-medium text-xs transition-colors">Next: Configure Sensors &rarr;</button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="panel-fade space-y-5">
                  <div>
                    <h3 className="font-sans font-semibold tracking-tight text-lg text-zinc-950">Configure Sensors &amp; Peripherals</h3>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      Integrated board sensors are pre-detected. Toggle external sensors to test bus, pin, and driver compatibility in real time.
                    </p>
                  </div>
                  <div className="space-y-4">
                    {sensorGroups.map((g) => (
                      <div key={g} className="rounded-md bg-[#f5f5f7] border border-zinc-200 p-3.5">
                        <div className="font-mono text-[11px] text-zinc-600 mb-2.5">{g.toUpperCase()}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {sensorsList
                            .filter((s) => s.group === g && s.vehicles.includes(vehicle))
                            .map((s) => {
                              const isInt = currentBoard.integrated.includes(s.id);
                              const checked = isInt || selectedSensors.includes(s.id);
                              const busMissing = !currentBoard.buses.includes(s.bus);
                              return (
                                <button
                                  key={s.id}
                                  onClick={() => handleToggleSensor(s.id)}
                                  className={`flex items-center justify-between p-2.5 rounded-md border text-left transition-colors ${
                                    checked ? 'bg-white border-zinc-950' : 'bg-white border-zinc-200 hover:border-zinc-400'
                                  }`}
                                >
                                  <div>
                                    <div className="text-xs font-medium text-zinc-950">{s.name}</div>
                                    <div className={`font-mono text-[10px] ${busMissing && checked ? 'text-rose-600' : 'text-zinc-500'}`}>
                                      {s.bus} · {isInt ? 'INTEGRATED' : 'EXTERNAL'}
                                    </div>
                                  </div>
                                  <span className={`font-mono text-[10px] px-2 py-0.5 rounded-sm ${checked ? 'bg-zinc-950 text-white' : 'bg-zinc-100 text-zinc-500'}`}>
                                    {checked ? 'ON' : 'OFF'}
                                  </span>
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between pt-2">
                    <button onClick={() => setStep(2)} className="px-4 py-2 rounded-md bg-[#f5f5f7] border border-zinc-200 text-zinc-800 font-sans font-medium text-xs">&larr; Back</button>
                    <button onClick={() => setStep(4)} className="px-4 py-2 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white font-sans font-medium text-xs transition-colors">Next: Application &amp; Safety &rarr;</button>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="panel-fade space-y-5">
                  <div>
                    <h3 className="font-sans font-semibold tracking-tight text-lg text-zinc-950">Application Purpose &amp; Failsafe Rules</h3>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      Application selection marks mandatory sensors and configures vehicle-specific fault responses.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentVehicle.apps.map((a) => (
                      <button
                        key={a}
                        onClick={() => { setAppName(a); setBuilt(false); }}
                        className={`text-left p-3.5 rounded-md border transition-all ${
                          a === appName ? 'bg-[#f5f5f7] border-zinc-950' : 'bg-white border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        <div className="font-sans font-semibold tracking-tight text-sm text-zinc-950">{a}</div>
                      </button>
                    ))}
                  </div>
                  <div className="p-4 rounded-md bg-[#f5f5f7] border border-zinc-200 space-y-3">
                    <div className="font-sans text-xs text-zinc-950 font-semibold">Safety &amp; Failsafe Responses</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="block font-mono text-[10px] text-zinc-500 mb-1">SIGNAL / GPS LOSS</label>
                        <select
                          value={failsafe.gps}
                          onChange={(e) => setFailsafe({ ...failsafe, gps: e.target.value })}
                          className="w-full bg-white border border-zinc-200 rounded-md px-2.5 py-2 font-sans text-xs text-zinc-900"
                        >
                          <option value="Return to Home">Return to Home</option>
                          <option value="Controlled Land / Stop">Controlled Land / Stop</option>
                          <option value="Hold Position">Hold Position</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-mono text-[10px] text-zinc-500 mb-1">CRITICAL BATTERY</label>
                        <select
                          value={failsafe.batt}
                          onChange={(e) => setFailsafe({ ...failsafe, batt: e.target.value })}
                          className="w-full bg-white border border-zinc-200 rounded-md px-2.5 py-2 font-sans text-xs text-zinc-900"
                        >
                          <option value="Emergency Land / Safe Stop">Emergency Land / Safe Stop</option>
                          <option value="RTL Immediately">RTL Immediately</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-mono text-[10px] text-zinc-500 mb-1">MOTOR / SENSOR FAULT</label>
                        <select
                          value={failsafe.fault}
                          onChange={(e) => setFailsafe({ ...failsafe, fault: e.target.value })}
                          className="w-full bg-white border border-zinc-200 rounded-md px-2.5 py-2 font-sans text-xs text-zinc-900"
                        >
                          <option value="Safe State & Disarm">Safe State &amp; Disarm</option>
                          <option value="Degraded Fallback">Degraded Fallback</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between pt-2">
                    <button onClick={() => setStep(3)} className="px-4 py-2 rounded-md bg-[#f5f5f7] border border-zinc-200 text-zinc-800 font-sans font-medium text-xs">&larr; Back</button>
                    <button onClick={() => setStep(5)} className="px-4 py-2 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white font-sans font-medium text-xs transition-colors">Next: Build &amp; Flash &rarr;</button>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="panel-fade space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-sans font-semibold tracking-tight text-lg text-zinc-950">Firmware Generation, Build &amp; Flash</h3>
                      <p className="text-xs text-zinc-600 mt-1">
                        Simulates local CMake + Ninja + ARM GCC compilation and STM32_Programmer_CLI flashing.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => runBuild()}
                        className="px-3.5 py-2 rounded-md bg-[#f5f5f7] hover:bg-zinc-200 border border-zinc-200 font-sans font-medium text-xs text-zinc-950 transition-colors"
                      >
                        1. Build Firmware
                      </button>
                      <button
                        onClick={runFlash}
                        disabled={compatibility.status === 'INCOMPATIBLE'}
                        className={`px-3.5 py-2 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white font-sans font-medium text-xs transition-colors ${
                          compatibility.status === 'INCOMPATIBLE' ? 'opacity-40 cursor-not-allowed' : ''
                        }`}
                      >
                        2. Flash Target
                      </button>
                    </div>
                  </div>

                  <div className="p-4 rounded-md bg-[#f5f5f7] border border-zinc-200 flex items-center justify-between gap-2 font-mono text-[11px]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-md bg-white border border-zinc-200 flex items-center justify-center text-zinc-900">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                          <path d="M9 15l2 2 4-4" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-zinc-950 font-medium">ansa_fw_v1.1.bin</div>
                        <div className="text-[10px] text-zinc-500">CMake + Ninja</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-zinc-900">
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-900 flow-dot" />
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-900 flow-dot" style={{ animationDelay: '0.25s' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-900 flow-dot" style={{ animationDelay: '0.5s' }} />
                      <span className="text-[10px] text-zinc-500 ml-1">SWD</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-md border flex items-center justify-center transition-colors ${
                          isRunningRtos ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-white border-zinc-200 text-zinc-800'
                        }`}
                      >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                          <rect x="6" y="6" width="12" height="12" rx="2" />
                          <path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-zinc-950 font-medium">{currentBoard.name}</div>
                        <div className={`text-[10px] ${isRunningRtos ? 'text-emerald-700 font-medium' : 'text-zinc-500'}`}>{targetState}</div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between font-mono text-[11px] text-zinc-500">
                      <span>{statusLabel}</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-sm bg-[#f5f5f7] border border-zinc-200 overflow-hidden">
                      <div className="h-full bg-zinc-950 transition-all duration-300" style={{ width: `${progress}%` }} />
                    </div>
                  </div>

                  <pre className="p-4 rounded-md bg-zinc-950 border border-zinc-800 font-mono text-[11px] text-zinc-200 h-56 overflow-y-auto leading-relaxed">
                    {consoleLog}
                  </pre>

                  <div className="flex justify-between">
                    <button onClick={() => setStep(4)} className="px-4 py-2 rounded-md bg-[#f5f5f7] border border-zinc-200 text-zinc-800 font-sans font-medium text-xs">&larr; Back</button>
                    <span className="font-mono text-[11px] text-zinc-500 self-center">Browser Preview · Local Simulation</span>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 p-5 sm:p-6 bg-[#f5f5f7] space-y-5">
              <div>
                <div className="font-sans text-xs font-semibold tracking-tight text-zinc-950 mb-3">Compatibility Engine (6 Checks)</div>
                <div className="space-y-2 font-mono text-[11px]">
                  {compatibility.checks.map((c) => {
                    const icon = c.warn ? '!' : c.ok ? '✓' : '✕';
                    const col = c.warn ? 'text-amber-600' : c.ok ? 'text-emerald-700' : 'text-rose-600';
                    return (
                      <div key={c.label} className="flex items-center justify-between px-2.5 py-1.5 rounded-sm bg-white border border-zinc-200">
                        <span className="text-zinc-700">{c.label}</span>
                        <span className={`${col} font-bold`}>{icon}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200">
                <div className="font-sans text-xs font-semibold tracking-tight text-zinc-950 mb-2.5">Active Configuration</div>
                <div className="space-y-2 text-xs font-mono">
                  <div className="p-2.5 rounded-sm bg-white border border-zinc-200"><span className="text-zinc-500">VEHICLE:</span> <span className="text-zinc-950">{currentVehicle.name}</span></div>
                  <div className="p-2.5 rounded-sm bg-white border border-zinc-200"><span className="text-zinc-500">BOARD PACK:</span> <span className="text-zinc-950">{currentBoard.pack}</span></div>
                  <div className="p-2.5 rounded-sm bg-white border border-zinc-200"><span className="text-zinc-500">SENSORS:</span> <span className="text-zinc-800">{activeSensorNames}</span></div>
                  <div className="p-2.5 rounded-sm bg-white border border-zinc-200"><span className="text-zinc-500">APP:</span> <span className="text-zinc-950">{appName}</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 max-w-4xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-6 reveal-item">
            <h3 className="font-display font-semibold tracking-tight text-2xl sm:text-3xl text-zinc-950">
              Kernel-to-ESC control loop.
            </h3>
            <p className="text-sm sm:text-base text-zinc-600 mt-2 leading-relaxed">
              Routes FSM setpoints through Position and Attitude controllers into simulation or DShot.
            </p>
          </div>
          <div
            onClick={() => onOpenLightbox('/assets/multi_drone.jpg', 'Control Architecture — Kernel, FSM, Controllers, Mixer & DShot')}
            className="reveal-item scroll-glide rounded-md bg-zinc-950 border border-zinc-200 hover:border-zinc-400 overflow-hidden cursor-zoom-in transition-colors shadow-[0_20px_50px_-15px_rgba(0,0,0,0.12)]"
          >
            <img src="/assets/multi_drone.jpg" alt="ANSA Control Architecture" className="w-full h-auto block" />
          </div>
        </div>
      </div>
    </section>
  );
}
