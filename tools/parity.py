#!/usr/bin/env python3
"""Parity check: the JS engine must give the same answers as the original Python engine.

Run:  python3 -I tools/parity.py      (from the repo root; needs node on PATH)
The reference is a frozen copy of web_sample/compat.py (tools/parity/compat_reference.py) and its CATALOG
dumped to tools/parity/python_catalog.json. The JS engine is run WITH that original catalog, so later
catalog extensions never change this test. Set ANSA_PARITY_LIVE=<path to compat.py> to compare against another copy.
"""
import importlib.util, json, os, random, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
REF = os.environ.get("ANSA_PARITY_LIVE") or os.path.join(HERE, "parity", "compat_reference.py")
spec = importlib.util.spec_from_file_location("compat_ref", REF)
compat = importlib.util.module_from_spec(spec); spec.loader.exec_module(compat)
CAT = compat.CATALOG

CORE = [{"id": "mpu6050", "addr": "0x68"}, {"id": "bmp388"}, {"id": "ibus_rx"}, {"id": "dshot_esc"}]
SAFE = ["rc_loss_disarm", "kill_ch5", "arm_checks", "imu_stop_cut"]


def cfg(**kw):
    base = dict(vehicle="drone", frame="quad_x", board="f411_blackpill", sensors=list(CORE),
                purpose="manual_angle", modes=["angle", "manual_throttle"], safety=list(SAFE), build="Release")
    base.update(kw)
    return base


def fixed_cases():
    c = [cfg(), cfg(sensors=CORE + [{"id": "mpu6050_b", "addr": "0x68"}]), cfg(sensors=CORE + [{"id": "mpu6050_b", "addr": "0x69"}]),
         cfg(sensors=CORE + [{"id": "gps_m8n"}]), cfg(sensors=[{"id": "gps_m8n"}] + CORE), cfg(purpose="waypoint"),
         cfg(sensors=[s for s in CORE if s["id"] != "mpu6050"]), cfg(sensors=CORE + [{"id": "hmc5883l"}]),
         cfg(build="Flight"), cfg(build="Flight", motors_live_ack=True),
         cfg(vehicle="rover"), cfg(frame="hexa_x"), cfg(board="pixhawk"),
         cfg(modes=["angle", "pos_hold"]), cfg(safety=SAFE + ["gps_lost_land"]),
         {}, None, {"sensors": [{"id": "nope"}]}, cfg(sensors=[{"id": "mpu6050", "addr": "0x99"}]),
         cfg(sensors=CORE + [{"id": "mpu6050"}])]
    return c


def rand_cases(n, seed=20260711):
    r = random.Random(seed)
    sens = [s["id"] for s in CAT["sensors"]]
    out = []
    for _ in range(n):
        good = r.random() < 0.7
        clean = good and r.random() < 0.45     # mostly valid config with a few optional extras
        c = {}
        pick = lambda xs, bad: r.choice(xs) if r.random() > 0.08 else r.choice(bad)
        if good or r.random() < 0.5:
            c["vehicle"] = "drone" if good else pick([v["id"] for v in CAT["vehicles"]], [None, "bogus"])
            c["frame"] = "quad_x" if good else pick([f["id"] for f in CAT["frames"]], [None, "bogus"])
            c["board"] = "f411_blackpill" if good else pick([b["id"] for b in CAT["boards"]], [None, "bogus"])
        else:
            c["vehicle"] = pick([v["id"] for v in CAT["vehicles"]], [None, "bogus"])
            c["frame"] = pick([f["id"] for f in CAT["frames"]], [None, "bogus"])
            c["board"] = pick([b["id"] for b in CAT["boards"]], [None, "bogus"])
        if clean:
            ids = ["mpu6050", "bmp388", "ibus_rx", "dshot_esc"] + [i for i in ("hmc5883l", "mpu6050_b", "icm42688", "gps_m8n") if r.random() < 0.2]
            c["sensors"] = [{"id": i, **({"addr": r.choice(["0x68", "0x69"])} if i in ("mpu6050", "mpu6050_b") and r.random() < 0.8 else {})} for i in ids]
        elif r.random() < 0.85:
            ids = [i for i in sens if r.random() < (0.8 if i in ("mpu6050", "bmp388", "ibus_rx", "dshot_esc") else 0.3)]
            if r.random() < 0.2: ids.append("mystery")
            if r.random() < 0.2: ids.append(r.choice(sens))          # duplicate
            r.shuffle(ids)
            lst = []
            for i in ids:
                s = {"id": i}
                part = next((p for p in CAT["sensors"] if p["id"] == i), None)
                x = r.random()
                if part and part.get("addr_options") and x < 0.8:
                    s["addr"] = r.choice(part["addr_options"])
                elif x < 0.9 and x >= 0.8:
                    s["addr"] = r.choice(["0x99", "", None, "0x68", "0x69", "0x1E"])
                lst.append(s)
            if r.random() < 0.05: lst.append({})
            c["sensors"] = lst
        elif r.random() < 0.5:
            c["sensors"] = r.choice([None, []])
        c["purpose"] = r.choice([p["id"] for p in CAT["purposes"]] + [None, "bogus"]) if r.random() < 0.95 else None
        if r.random() < 0.9:
            c["modes"] = r.sample([m["id"] for m in CAT["modes"]] + ["bogus"], r.randint(0, 4))
        if r.random() < 0.9:
            c["safety"] = r.sample([s["id"] for s in CAT["safety"]] + ["bogus"], r.randint(0, 5))
        if r.random() < 0.9:
            c["build"] = r.choice([b["id"] for b in CAT["builds"]] + [None, "Nope", "", "../x"])
        if r.random() < 0.7:
            c["motors_live_ack"] = r.choice([True, False, None, 1, 0, "yes", ""])
        if clean and r.random() < 0.6:
            c.update(purpose="manual_angle", modes=["angle", "manual_throttle"], safety=list(SAFE), build=r.choice(["Release", "Debug", "Bench"]))
        out.append(c)
    return out


def main():
    configs = fixed_cases() + rand_cases(600)
    builds = [["/src", "/out/" + b["id"], b["id"]] for b in CAT["builds"]] + [["/src", "/out/x", "../evil"], ["/a b", "/o", None], ["/s", "/o", "debug"]]
    py = {"checks": [compat.check_config(json.loads(json.dumps(c))) for c in configs],
          "builds": [(lambda r: None if r is None else [r[0], r[1], r[2]])(compat.build_command(*b)) for b in builds]}
    py = json.loads(json.dumps(py))
    with tempfile.TemporaryDirectory() as d:
        cf, kf = os.path.join(d, "cases.json"), os.path.join(d, "catalog.json")
        json.dump({"configs": configs, "builds": builds}, open(cf, "w"))
        json.dump(CAT, open(kf, "w"))
        pc = os.path.join(HERE, "parity", "python_catalog.json")
        if json.load(open(pc)) != json.loads(json.dumps(CAT)):
            print("PARITY FAIL: tools/parity/python_catalog.json differs from the reference CATALOG"); return 1
        p = subprocess.run(["node", os.path.join(HERE, "parity", "run_js.mjs"), cf, pc], capture_output=True, text=True)
    if p.returncode != 0:
        print("PARITY FAIL: node error\n" + p.stderr); return 1
    js = json.loads(p.stdout)
    bad = 0
    for i, (a, b) in enumerate(zip(py["checks"], js["checks"])):
        if a != b:
            bad += 1
            if bad <= 3:
                print(f"MISMATCH case {i}: {json.dumps(configs[i])}")
                for k in a:
                    if a[k] != b.get(k): print(f"  key {k}:\n   py={json.dumps(a[k])[:600]}\n   js={json.dumps(b.get(k))[:600]}")
    if py["builds"] != js["builds"]:
        bad += 1; print("MISMATCH build_command")
    kinds = {}
    for r in py["checks"]: kinds[r["result"]] = kinds.get(r["result"], 0) + 1
    print(f"parity: {len(configs)} configs + {len(builds)} build commands, mismatches={bad}, result mix={kinds}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
