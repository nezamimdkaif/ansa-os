"""ANSA Studio sample: hardware database + compatibility engine (pure Python, no deps).

Every fact about the STM32F411 target comes from
/home/nezami/Documents/spaceborn/ANSA-0.3-F411/CLAUDE.md and HARDWARE_FLIGHT_TEST.md.
The engine runs the six checks from the ANSA Studio vision document and returns an
honest result: "supported", "partial" or "incompatible", always with reasons.
"""

# ---------------------------------------------------------------- hardware database
CATALOG = {
    "vehicles": [
        {"id": "drone", "name": "Drone (aerial)", "status": "available",
         "desc": "Multirotors, planes and VTOLs. This is ANSA's step 1."},
        {"id": "rover", "name": "Wheeled rover", "status": "later",
         "desc": "4- or 6-wheel ground robot (skid or Ackermann steering)."},
        {"id": "tracked", "name": "Tracked robot", "status": "later",
         "desc": "Tank-style tracks for rough ground."},
        {"id": "humanoid", "name": "Humanoid", "status": "later",
         "desc": "Two-legged robot with arms and balance control."},
        {"id": "quadruped", "name": "Quadruped (robot dog)", "status": "later",
         "desc": "Four-legged walking robot."},
        {"id": "arm", "name": "Robotic arm", "status": "later",
         "desc": "Fixed manipulator with 4-6 joints and a gripper."},
        {"id": "mobile_manip", "name": "Mobile manipulator", "status": "later",
         "desc": "A rover with an arm on top."},
        {"id": "balancer", "name": "Self-balancing robot", "status": "later",
         "desc": "Two wheels, balances like a Segway."},
        {"id": "boat", "name": "Boat (USV)", "status": "later",
         "desc": "Surface vessel with thrusters or a rudder."},
        {"id": "underwater", "name": "Underwater ROV / AUV", "status": "later",
         "desc": "Submarine robot with 4-8 thrusters."},
    ],
    "frames": [
        {"id": "quad_x", "name": "Quad X", "motors": 4, "status": "available", "group": "Multirotor",
         "desc": "4 motors in an X. Props in (Betaflight default).",
         "motor_layout": [
             {"m": 1, "pos": "front-right", "spin": "CCW", "pin": "PA8"},
             {"m": 2, "pos": "front-left", "spin": "CW", "pin": "PA9"},
             {"m": 3, "pos": "rear-left", "spin": "CCW", "pin": "PA10"},
             {"m": 4, "pos": "rear-right", "spin": "CW", "pin": "PA11"}]},
        {"id": "quad_plus", "name": "Quad +", "motors": 4, "status": "planned", "group": "Multirotor",
         "desc": "4 motors in a plus shape, one arm forward. Needs its own mixer table."},
        {"id": "quad_h", "name": "Quad H", "motors": 4, "status": "planned", "group": "Multirotor",
         "desc": "Wide H frame, common for camera drones."},
        {"id": "tri_y", "name": "Tricopter (Y3)", "motors": 3, "status": "planned", "group": "Multirotor",
         "desc": "3 motors + a tail servo for yaw."},
        {"id": "hexa_x", "name": "Hexa X", "motors": 6, "status": "planned", "group": "Multirotor",
         "desc": "6 motors. Can survive one motor failure. Needs 6 outputs and a hexa mixer."},
        {"id": "hexa_plus", "name": "Hexa +", "motors": 6, "status": "planned", "group": "Multirotor",
         "desc": "6 motors, one arm pointing forward."},
        {"id": "y6", "name": "Y6 coaxial", "motors": 6, "status": "planned", "group": "Multirotor",
         "desc": "3 arms with 2 motors each (top + bottom)."},
        {"id": "octo_x", "name": "Octo X", "motors": 8, "status": "planned", "group": "Multirotor",
         "desc": "8 motors, heavy lift."},
        {"id": "x8", "name": "Octo X8 coaxial", "motors": 8, "status": "planned", "group": "Multirotor",
         "desc": "Quad X arms with 2 motors each: compact heavy lift."},
        {"id": "fixed_wing", "name": "Fixed-wing plane", "motors": 1, "status": "planned", "group": "Winged",
         "desc": "Plane with ailerons, elevator and rudder servos. Needs a different allocator."},
        {"id": "flying_wing", "name": "Flying wing", "motors": 1, "status": "planned", "group": "Winged",
         "desc": "No tail; two elevons mix pitch and roll."},
        {"id": "vtol", "name": "VTOL quadplane", "motors": 5, "status": "planned", "group": "VTOL",
         "desc": "4 lift motors + 1 pusher: takes off like a quad, flies like a plane."},
        {"id": "tiltrotor", "name": "VTOL tilt-rotor", "motors": 3, "status": "planned", "group": "VTOL",
         "desc": "Motors tilt from up to forward during flight."},
        {"id": "tailsitter", "name": "VTOL tail-sitter", "motors": 2, "status": "planned", "group": "VTOL",
         "desc": "Sits on its tail, takes off vertical, then pitches over."},
        {"id": "heli", "name": "Helicopter", "motors": 1, "status": "planned", "group": "Rotorcraft",
         "desc": "Single main rotor with swashplate + tail rotor."},
        {"id": "coax_heli", "name": "Coaxial helicopter", "motors": 2, "status": "planned", "group": "Rotorcraft",
         "desc": "Two counter-rotating main rotors, no tail rotor."},
    ],
    "boards": [
        {"id": "f411_blackpill", "name": "STM32F411 Black Pill", "status": "available",
         "target": "ANSA_F411 (ANSA 0.3)",
         "mcu": "STM32F411CEU6", "core": "ARM Cortex-M4F (FPU)",
         "clock": "84 MHz (internal HSI + PLL)", "flash": "512 KB", "ram": "128 KB",
         "package": "48-pin UFQFPN, GPIO ports A, B, C, H only",
         "builtin_sensors": [],
         "builtin_note": "The Black Pill has NO built-in IMU or barometer. Every sensor is external and must be wired.",
         "buses": {
             "I2C1": {"type": "i2c", "pins": ["PB6", "PB7"], "note": "SCL PB6, SDA PB7, 400 kHz"},
             "SPI2": {"type": "spi", "pins": ["PB10", "PB14", "PB15"], "note": "SCK PB10, MISO PB14, MOSI PB15, mode 0"},
             "USART2": {"type": "uart", "pins": ["PA2", "PA3"], "note": "Debug console 115200 8N1", "fixed_use": "debug console"},
             "USART6": {"type": "uart", "pins": ["PA12"], "note": "RX only on PA12, used for iBUS"},
             "USART1": {"type": "uart", "pins": ["PA9", "PA10"], "note": "PA9/PA10: shared with TIM1 CH2/CH3 (motors 2 and 3)"},
             "TIM1": {"type": "timer", "pins": ["PA8", "PA9", "PA10", "PA11"], "note": "DShot CH1-CH4, DMA2"},
         },
         "fixed_pins": {"PA2": "Debug UART TX", "PA3": "Debug UART RX", "PC13": "On-board LED"},
         "warnings": ["PA11/PA12 are also the USB data pins: never plug USB into a PC while ESCs are connected."]},
        {"id": "f405", "name": "STM32F405 (generic FC)", "status": "planned",
         "mcu": "STM32F405RG", "core": "Cortex-M4F", "clock": "168 MHz", "flash": "1 MB", "ram": "192 KB",
         "desc": "Common flight controller chip. Board profile not written yet."},
        {"id": "pixhawk", "name": "Pixhawk (STM32F427)", "status": "planned",
         "mcu": "STM32F427", "core": "Cortex-M4F", "clock": "168 MHz", "flash": "2 MB", "ram": "256 KB",
         "desc": "ANSA 0.3.1 SITL passed 11/11 with Pixhawk inputs, but this Studio sample has no Pixhawk target yet."},
        {"id": "elara", "name": "ELARA (Spaceborn)", "status": "planned",
         "desc": "Spaceborn's own board. Profile pending."},
    ],
    # Where each part attaches on the F411 profile. "driver": yes | disabled | no.
    "sensors": [
        {"id": "mpu6050", "name": "MPU6050", "kind": "imu", "kind_name": "IMU (gyro + accel)",
         "bus": "I2C1", "addr_options": ["0x68", "0x69"], "default_addr": "0x68",
         "pins": ["PB6", "PB7"], "driver": "yes", "in_target": True,
         "rate": "500 Hz IMU task, I2C 400 kHz (~0.4 ms read)",
         "purpose": "Measures rotation speed (gyro) and gravity direction (accel). The flight controller cannot fly without it.",
         "default": True},
        {"id": "bmp388", "name": "BMP388", "kind": "baro", "kind_name": "Barometer",
         "bus": "SPI2", "cs": "PB13", "pins": ["PB10", "PB14", "PB15", "PB13"],
         "driver": "yes", "in_target": True, "rate": "chip ID 0x50 expected at boot",
         "purpose": "Measures air pressure, which gives height. In 0.3 it is read and logged; altitude hold is not in this firmware.",
         "default": True},
        {"id": "ibus_rx", "name": "FlySky iBUS receiver", "kind": "rc", "kind_name": "RC receiver",
         "bus": "USART6", "pins": ["PA12"], "driver": "yes", "in_target": True,
         "rate": "iBUS 115200, CH5 = arm/kill switch",
         "purpose": "Brings the pilot's sticks into the drone. CH5 is the arm / kill switch.",
         "default": True},
        {"id": "dshot_esc", "name": "4x DShot ESC", "kind": "motor", "kind_name": "Motor output (ESC)",
         "bus": "TIM1", "pins": ["PA8", "PA9", "PA10", "PA11"], "driver": "yes", "in_target": True,
         "rate": "DShot300/600, TIM1 CH1-CH4 + DMA2",
         "purpose": "Speed controllers that spin the 4 motors. Live only in the MANUAL FLIGHT build.",
         "default": True},
        {"id": "hmc5883l", "name": "HMC5883L", "kind": "mag", "kind_name": "Magnetometer (compass)",
         "bus": "I2C1", "addr_options": ["0x1E"], "default_addr": "0x1E",
         "pins": ["PB6", "PB7"], "driver": "disabled", "in_target": False,
         "purpose": "Gives heading (north). Without it yaw drifts slowly. Driver exists in Sensors_disabled/, not built in 0.3.",
         "default": False},
        {"id": "icm42688", "name": "ICM-42688-P", "kind": "imu", "kind_name": "IMU (SPI, higher grade)",
         "bus": "SPI2", "cs": "PB12", "pins": ["PB10", "PB14", "PB15", "PB12"], "driver": "no", "in_target": False,
         "purpose": "Better IMU on SPI. PB12 is reserved as its CS (held high), but no driver exists in 0.3.",
         "default": False},
        {"id": "mpu6050_b", "name": "Second MPU6050", "kind": "imu", "kind_name": "IMU (redundant)",
         "bus": "I2C1", "addr_options": ["0x68", "0x69"], "default_addr": "0x68",
         "pins": ["PB6", "PB7"], "driver": "yes", "in_target": False,
         "purpose": "A second IMU for redundancy. Same chip, so the I2C address must differ (AD0 pin high = 0x69).",
         "default": False},
        {"id": "gps_m8n", "name": "u-blox M8N GPS", "kind": "gps", "kind_name": "GPS",
         "bus": "USART1", "pins": ["PA9", "PA10"], "driver": "no", "in_target": False,
         "purpose": "Position on Earth. Needed for waypoints, position hold and return-home.",
         "default": False},
    ],
    "purposes": [
        {"id": "manual_angle", "name": "Manual / angle-mode flight",
         "desc": "Pilot flies with sticks; the drone self-levels. First flights.",
         "requires": ["imu", "rc", "motor"], "in_target": True},
        {"id": "fpv_acro", "name": "FPV racing (acro)",
         "desc": "Rate mode, no self-level. Fast and agile.",
         "requires": ["imu", "rc", "motor"], "in_target": False,
         "missing_note": "Acro/rate mode is not exposed in the 0.3 flight build (angle mode only)."},
        {"id": "photo", "name": "Photography / position hold",
         "desc": "Hover in place for steady shots.",
         "requires": ["imu", "rc", "motor", "baro", "gps", "mag"], "in_target": False},
        {"id": "waypoint", "name": "Autonomous waypoint flight",
         "desc": "Fly a mission of GPS points by itself.",
         "requires": ["imu", "rc", "motor", "baro", "gps", "mag"], "in_target": False},
    ],
    "modes": [
        {"id": "angle", "name": "Angle (self-level)", "requires": ["imu", "rc"], "in_target": True,
         "desc": "Stick = tilt angle, max 30 deg. Yaw stick = rate, max 120 deg/s."},
        {"id": "manual_throttle", "name": "Manual throttle", "requires": ["rc"], "in_target": True,
         "desc": "The pilot controls height directly with the throttle stick."},
        {"id": "acro", "name": "Acro / rate", "requires": ["imu", "rc"], "in_target": False,
         "desc": "Stick = rotation rate. Not in the 0.3 build."},
        {"id": "alt_hold", "name": "Altitude hold", "requires": ["baro"], "in_target": False,
         "desc": "Holds height with the barometer. Not in the 0.3 build."},
        {"id": "pos_hold", "name": "Position hold", "requires": ["gps", "mag"], "in_target": False,
         "desc": "Holds position with GPS."},
        {"id": "mission", "name": "Mission (waypoints)", "requires": ["gps", "mag", "baro"], "in_target": False,
         "desc": "Flies GPS waypoints."},
    ],
    "safety": [
        {"id": "rc_loss_disarm", "name": "RC lost -> hold level 1 s, then disarm", "requires": ["rc"],
         "in_target": True, "fixed": True,
         "desc": "First second holds level with last throttle, then motors stop (drone falls). Fly low."},
        {"id": "kill_ch5", "name": "Kill switch on CH5", "requires": ["rc"], "in_target": True, "fixed": True,
         "desc": "Switch OFF read on 2 frames in a row (~20 ms) stops motors. Re-arm needs OFF->ON with throttle low."},
        {"id": "arm_checks", "name": "Arm checks (throttle low, level, sensors fresh)", "requires": ["imu", "rc"],
         "in_target": True, "fixed": True,
         "desc": "Arming is refused if throttle is not low, the frame tilts > limit, or IMU/baro data is stale."},
        {"id": "imu_stop_cut", "name": "IMU data stops -> motors cut (~130 ms)", "requires": ["imu"],
         "in_target": True, "fixed": True,
         "desc": "A sensor fault puts the FSM in EMERGENCY; the pilot keeps control unless IMU data really stops."},
        {"id": "batt_low_rth", "name": "Battery low -> return home", "requires": ["battery", "gps"],
         "in_target": False, "fixed": False,
         "desc": "Needs a battery monitor and GPS. 0.3 has neither: use a LiPo alarm."},
        {"id": "gps_lost_land", "name": "GPS lost -> land", "requires": ["gps"], "in_target": False, "fixed": False,
         "desc": "Needs GPS."},
    ],
    "builds": [
        {"id": "Debug", "file": "ANSA_F411.bin", "motors": False, "flags": ["-DCMAKE_BUILD_TYPE=Debug"],
         "desc": "Debug symbols, motors compiled out. Safe on the bench."},
        {"id": "Release", "file": "ANSA_F411.bin", "motors": False, "flags": ["-DCMAKE_BUILD_TYPE=Release"],
         "desc": "Optimised, motors compiled out. Sensor bring-up (test steps 4a-4e)."},
        {"id": "Bench", "file": "ANSA_F411_BENCH.bin", "motors": False,
         "flags": ["-DCMAKE_BUILD_TYPE=Release", "-DANSA_BENCH_ARM_TEST=ON"],
         "desc": "UART 'arm'/'disarm' commands. Bench only, never for flight."},
        {"id": "Flight", "file": "ANSA_F411_FLIGHT.bin", "motors": True,
         "flags": ["-DCMAKE_BUILD_TYPE=Release", "-DANSA_FLIGHT_MANUAL=ON"],
         "desc": "MOTORS LIVE: iBUS PA12 + DShot PA8-PA11. Props OFF until test step 10."},
    ],
}

KIND_NAMES = {"imu": "IMU", "rc": "RC receiver", "motor": "motor outputs (ESC)", "baro": "barometer",
              "gps": "GPS", "mag": "magnetometer", "battery": "battery monitor"}


def _by_id(items, item_id):
    for it in items:
        if it["id"] == item_id:
            return it
    return None


def _check(name, ok, reason, level="fail"):
    return {"check": name, "status": "pass" if ok else level, "reason": reason}


def check_config(cfg):
    """Run the compatibility engine on a user configuration.

    cfg = {vehicle, frame, board, sensors: [{id, addr?}], purpose, modes: [], safety: [], build}
    Returns {result, summary, steps: {...}, sensors: [...], pins: {...}, problems: [...]}.
    """
    cfg = cfg or {}
    problems = []   # (severity, step, text); severity: block | partial | info

    def add(sev, step, text):
        problems.append({"severity": sev, "step": step, "text": text})

    # ---- steps 1-3
    vehicle = _by_id(CATALOG["vehicles"], cfg.get("vehicle"))
    frame = _by_id(CATALOG["frames"], cfg.get("frame"))
    board = _by_id(CATALOG["boards"], cfg.get("board"))
    if not vehicle:
        add("block", 1, "Choose a vehicle.")
    elif vehicle["status"] != "available":
        add("block", 1, f"{vehicle['name']} is not available in this version (drones first).")
    if not frame:
        add("block", 2, "Choose a frame.")
    elif frame["status"] != "available":
        add("block", 2, f"{frame['name']}: no vehicle-layer data (mixer) in ANSA 0.3 yet.")
    if not board:
        add("block", 3, "Choose a controller board.")
    elif board["status"] != "available":
        add("block", 3, f"{board['name']}: board profile not written yet, so there is no firmware target.")

    sensor_reports, pin_owner = [], {}
    have_kinds = set()
    if board and board["status"] == "available":
        for pin, use in board["fixed_pins"].items():
            pin_owner[pin] = use

        chosen = cfg.get("sensors") or []
        known = []
        for s in chosen:
            part = _by_id(CATALOG["sensors"], s.get("id"))
            if not part:
                add("block", 4, f"Unknown part '{s.get('id')}'.")
                continue
            addr = s.get("addr") or part.get("default_addr")
            if part.get("addr_options") and addr not in part["addr_options"]:
                add("block", 4, f"{part['name']}: address {addr} is not possible (options {part['addr_options']}).")
                addr = part["default_addr"]
            if any(k[0]["id"] == part["id"] for k in known):
                add("block", 4, f"{part['name']} was added twice.")
                continue
            known.append((part, addr))
        # Claim pins in database order, so the result never depends on click order.
        order = [p["id"] for p in CATALOG["sensors"]]
        known.sort(key=lambda k: order.index(k[0]["id"]))

        # pre-compute address use per bus and pin use, to find conflicts
        i2c_use, cs_use = {}, {}
        for part, addr in known:
            if addr:
                i2c_use.setdefault((part["bus"], addr), []).append(part["name"])
            if part.get("cs"):
                cs_use.setdefault(part["cs"], []).append(part["name"])

        for part, addr in known:
            checks = []
            bus = board["buses"].get(part["bus"])
            # 1 supported by board
            checks.append(_check("1. Supported by board", bus is not None,
                                 f"{part['bus']} exists on {board['name']}" if bus else f"{board['name']} has no {part['bus']}"))
            # 2 bus available
            fixed = bus.get("fixed_use") if bus else None
            checks.append(_check("2. Bus available", bus is not None and not fixed,
                                 (f"{part['bus']}: {bus['note']}" if bus and not fixed else
                                  f"{part['bus']} is reserved for the {fixed}" if fixed else "no bus")))
            # 3 pins free (pins of a *shared* bus are fine for the same bus type; only foreign owners clash)
            clashes = []
            for p in part["pins"]:
                owner = pin_owner.get(p)
                if owner and not owner.startswith(part["bus"] + " "):
                    clashes.append(f"{p} already used by {owner}")
            checks.append(_check("3. Pins free", not clashes,
                                 "; ".join(clashes) if clashes else "pins " + ", ".join(part["pins"]) + " free"))
            # 4 no conflicts (I2C address, SPI chip-select)
            conf = []
            if addr and len(i2c_use.get((part["bus"], addr), [])) > 1:
                conf.append(f"I2C address {addr} on {part['bus']} is also used by "
                            + ", ".join(n for n in i2c_use[(part['bus'], addr)] if n != part['name']) or "another part")
            if part.get("cs") and len(cs_use.get(part["cs"], [])) > 1:
                conf.append(f"chip-select {part['cs']} shared")
            checks.append(_check("4. No conflicts", not conf,
                                 "; ".join(conf) if conf else (f"address {addr} unique on {part['bus']}" if addr else
                                                              f"CS {part['cs']}" if part.get("cs") else "no shared address")))
            # 5 driver exists
            drv = part["driver"]
            checks.append(_check("5. Driver exists", drv == "yes",
                                 {"yes": "driver in ANSA 0.3", "disabled": "driver exists but is disabled (Sensors_disabled/)",
                                  "no": "no driver yet"}[drv], level="warn"))
            # 6 firmware target supports
            checks.append(_check("6. Firmware target supports it", part["in_target"],
                                 "built into ANSA_F411" if part["in_target"] else
                                 "the ANSA_F411 0.3 build does not use this part", level="warn"))

            hard_fail = any(c["status"] == "fail" for c in checks)
            soft = any(c["status"] == "warn" for c in checks)
            status = "incompatible" if hard_fail else ("partial" if soft else "supported")
            if status == "incompatible":
                add("block", 4, f"{part['name']}: " + "; ".join(c["reason"] for c in checks if c["status"] == "fail"))
            elif status == "partial":
                add("partial", 4, f"{part['name']} can be wired, but firmware will ignore it ("
                    + "; ".join(c["reason"] for c in checks if c["status"] == "warn") + ").")
            else:
                have_kinds.add(part["kind"])
            # claim pins (bus pins tagged with bus name so the same bus can be shared)
            for p in part["pins"]:
                if p not in pin_owner:
                    pin_owner[p] = f"{part['bus']} ({part['name']})" if part.get("cs") != p else f"{part['name']} CS"
            sensor_reports.append({"id": part["id"], "name": part["name"], "addr": addr, "bus": part["bus"],
                                   "status": status, "checks": checks})

        for k, label in (("imu", "IMU"), ("rc", "RC receiver")):
            if k not in have_kinds:
                add("block", 4, f"A working {label} is mandatory for any flying vehicle.")

    # ---- step 5 purpose
    purpose = _by_id(CATALOG["purposes"], cfg.get("purpose"))
    purpose_report = []
    for p in CATALOG["purposes"]:
        missing = [KIND_NAMES[k] for k in p["requires"] if k not in have_kinds]
        avail = not missing and p["in_target"]
        why = ("available" if avail else
               ("needs " + ", ".join(missing)) if missing else p.get("missing_note", "not in the 0.3 firmware"))
        purpose_report.append({"id": p["id"], "available": avail, "reason": why})
    if not purpose:
        add("block", 5, "Choose a purpose.")
    else:
        pr = _by_id(purpose_report, purpose["id"])
        if not pr["available"]:
            add("partial", 5, f"Purpose '{purpose['name']}' is not available: {pr['reason']}.")
            if "motor" not in have_kinds:
                add("block", 5, "Motor outputs (ESC) are missing: the drone cannot fly.")

    # ---- step 6 modes
    mode_report = []
    for m in CATALOG["modes"]:
        missing = [KIND_NAMES[k] for k in m["requires"] if k not in have_kinds]
        avail = not missing and m["in_target"]
        mode_report.append({"id": m["id"], "available": avail,
                            "reason": "available" if avail else ("needs " + ", ".join(missing) if missing else "not in the 0.3 firmware")})
    for mid in cfg.get("modes") or []:
        mr = _by_id(mode_report, mid)
        if mr and not mr["available"]:
            add("partial", 6, f"Mode '{_by_id(CATALOG['modes'], mid)['name']}' cannot be offered: {mr['reason']}.")

    # ---- step 7 safety
    safety_report = []
    for s in CATALOG["safety"]:
        missing = [KIND_NAMES[k] for k in s["requires"] if k not in have_kinds]
        avail = not missing and s["in_target"]
        safety_report.append({"id": s["id"], "available": avail,
                              "reason": "built in" if avail else ("needs " + ", ".join(missing) if missing else "not in 0.3")})
    for sid in cfg.get("safety") or []:
        sr = _by_id(safety_report, sid)
        if sr and not sr["available"]:
            add("partial", 7, f"Safety rule '{_by_id(CATALOG['safety'], sid)['name']}' needs a part you don't have: {sr['reason']}.")

    # ---- step 8 build
    build = _by_id(CATALOG["builds"], cfg.get("build") or "Release")
    if build and build["motors"] and not cfg.get("motors_live_ack"):
        add("block", 8, "The Flight build makes MOTORS LIVE: tick the confirmation first.")

    sev = {p["severity"] for p in problems}
    result = "incompatible" if "block" in sev else ("partial" if "partial" in sev else "supported")
    return {"result": result, "problems": problems, "sensors": sensor_reports,
            "purposes": purpose_report, "modes": mode_report, "safety": safety_report,
            "pins": pin_owner, "build": build}


def build_command(f411_dir, out_dir, build_id):
    b = _by_id(CATALOG["builds"], build_id)
    if not b:
        return None
    configure = ["cmake", "-S", f411_dir, "-B", out_dir, "-G", "Ninja",
                 f"-DCMAKE_TOOLCHAIN_FILE={f411_dir}/arm-none-eabi-gcc.cmake"] + b["flags"]
    return configure, ["cmake", "--build", out_dir], b
