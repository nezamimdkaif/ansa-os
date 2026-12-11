"""Browser smoke test for the ANSA Studio configurator (plain WebDriver over geckodriver, no selenium).

Usage: python3 -I tools/ui_smoke.py [base_url] [shots_dir]
Loads the page, clicks the demo buttons, visits every step and engineering page, fails on
JS errors, missing 3D canvases or a wrong compatibility verdict, and saves screenshots.
"""
import base64, json, os, subprocess, sys, time, urllib.request as u

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
PORT = 4456
W, HGT = (int(x) for x in os.environ.get("ANSA_UI_SIZE", "1500x1300").split("x"))


def wd(method, path, body=None):
    req = u.Request(f"http://127.0.0.1:{PORT}{path}", method=method,
                    data=json.dumps(body).encode() if body is not None else None,
                    headers={"Content-Type": "application/json"})
    try:
        return json.load(u.urlopen(req, timeout=90)).get("value")
    except u.HTTPError as e:
        raise RuntimeError(e.read().decode()[:400])


def main():
    drv = subprocess.Popen(["geckodriver", "--port", str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    fails = []
    try:
        for _ in range(100):
            try:
                wd("GET", "/status"); break
            except Exception:
                time.sleep(.2)
        sid = wd("POST", "/session", {"capabilities": {"alwaysMatch": {"moz:firefoxOptions": {"args": ["-headless", f"--width={W}", f"--height={HGT}"]}}}})["sessionId"]
        S = f"/session/{sid}"
        js = lambda code, args=[]: wd("POST", f"{S}/execute/sync", {"script": code, "args": args})
        # 1) the Spaceborn site still loads on its own page
        wd("POST", f"{S}/url", {"url": BASE + "/"})
        time.sleep(2)
        if not js("return !!document.getElementById('studio-demo') && !document.getElementById('ansa-studio')"):
            fails.append("site page: old configurator missing or Studio embedded in the site")
        # 2) the Studio is its own page, in the team's design (sidebar, Home dashboard, ANSA panel)
        wd("POST", f"{S}/url", {"url": BASE + "/ansa-studio"})
        js("localStorage.clear();")
        wd("POST", f"{S}/refresh", {})
        js("window.__errs=[];window.addEventListener('error',e=>window.__errs.push(String(e.message)));")
        time.sleep(2.5)
        click = lambda text, scope='#ansa-studio': js("""const b=[...document.querySelectorAll(arguments[1]+' button')].find(x=>x.textContent.trim().startsWith(arguments[0]));
                                   if(!b) return false; b.click(); return true;""", [text, scope])
        verdict = lambda: js("return [...document.querySelectorAll('#ansa-studio span')].map(s=>s.textContent.trim()).find(t=>/^(FULLY SUPPORTED|PARTIALLY SUPPORTED|INCOMPATIBLE)$/.test(t)) || 'none'")
        heading = lambda: js("return (document.querySelector('#ansa-studio main h1, #ansa-studio main h3')?.textContent || '').trim()")

        def shot(name):
            # layout: nothing may stick out sideways (no horizontal scrollbars)
            over = js("""const out=[];for(const el of [document.documentElement,...document.querySelectorAll('#ansa-studio main, #ansa-studio aside, #ansa-studio nav')]){
                         if(el.scrollWidth>el.clientWidth+1 && getComputedStyle(el).overflowX!=='hidden') out.push((el.tagName||'')+' '+el.scrollWidth+'>'+el.clientWidth)};return out""")
            if over:
                fails.append(f"{name}: horizontal overflow {over}")
            tiny = js("return [...document.querySelectorAll('#ansa-studio canvas')].filter(c=>{const k=c.closest('.rounded-xl')||c.parentElement;return Math.min(c.getBoundingClientRect().height,k.getBoundingClientRect().height)<120}).length")
            if tiny:
                fails.append(f"{name}: {tiny} 3D view(s) squashed to under 120 px")
            if SHOTS:
                os.makedirs(SHOTS, exist_ok=True)
                open(os.path.join(SHOTS, name + ".png"), "wb").write(base64.b64decode(wd("GET", f"{S}/screenshot")))

        body = js("return document.getElementById('ansa-studio')?.innerText || ''")
        for must in ["What are we building today?", "Create Something New", "UAV / Drones", "The Spaceborn Ecosystem",
                     "Current Activity", "Suggestions for You", "Recent Activity", "Builds & Deployments", "Module Library"]:
            if must not in body:
                fails.append(f"home: '{must}' missing")
        thumbs = js("return [...document.querySelectorAll('#ansa-studio main img')].filter(i=>i.src.startsWith('data:image/png')).length")
        if thumbs < 5:
            fails.append(f"home: only {thumbs} 3D category images")
        shot("home")
        # UAV / Drones card opens a new drone project at the frame step
        click("UAV / Drones"); time.sleep(1.5)
        if js("return location.pathname") != "/ansa-studio/project/2" or heading() != "Drone type":
            fails.append(f"UAV card -> {js('return location.pathname')} / {heading()!r}")
        # template project from Projects
        click("Projects", "#ansa-studio aside"); time.sleep(1)
        js("window.confirm=()=>true")
        if not click("New from template: F411 Quad X"):
            fails.append("template button missing")
        time.sleep(1.5)
        if verdict() != "FULLY SUPPORTED":   # ANSA 0.3 parts + A2212/1045 on 3S
            fails.append(f"template verdict {verdict()!r}, expected FULLY SUPPORTED")
        steps = ["Vehicle", "Drone type", "Controller & board", "Sensors & propulsion", "Purpose",
                 "Control architecture", "Safety & failsafe", "Firmware Studio", "Flash & check"]
        for i, p in enumerate(steps, 1):
            if not js("const b=document.querySelector('#ansa-studio main button[title=\"'+arguments[0]+'\"]'); if(!b) return false; b.click(); return true;", [p]):
                fails.append(f"stepper '{p}' missing"); continue
            time.sleep(1.2)
            path, h = js("return location.pathname"), heading()
            n_canvas = js("return document.querySelectorAll('#ansa-studio canvas').length")
            if path != f"/ansa-studio/project/{i}": fails.append(f"{p}: URL {path!r}")
            if not h: fails.append(f"{p}: empty page")
            if not n_canvas: fails.append(f"{p}: no 3D canvas")
            print(f"  {p:26s} {path:26s} heading={h!r:30s} canvas={n_canvas}")
            shot(f"step{i}")
        for p, want in [("Machines", "Hardware database"), ("Builds & Deployments", "Firmware Studio"), ("Monitoring", "Monitoring"),
                        ("Simulations", "Simulations"), ("Home", "Good")]:
            click(p, "#ansa-studio aside"); time.sleep(1.2)
            h = heading()
            if not h.startswith(want): fails.append(f"sidebar {p}: heading {h!r}")
            print(f"  {p:26s} {js('return location.pathname'):26s} heading={h[:30]!r}")
        shot("home2")
        # real pages behind the sidebar
        click("Documentation", "#ansa-studio aside"); time.sleep(2)
        if "F411" not in js("return document.querySelector('#ansa-studio main article')?.innerText || ''"):
            fails.append("Documentation: F411 document did not load")
        shot("docs")
        click("Module Library", "#ansa-studio aside"); time.sleep(1.5)
        if js("return document.querySelectorAll('#ansa-studio main .rounded-xl').length") < 8:
            fails.append("Module Library: fewer than 8 modules")
        shot("modules")
        for p_, want in [("Research", "Research"), ("Extensions", "Extensions"), ("Settings", "Settings")]:
            click(p_, "#ansa-studio aside"); time.sleep(1.2)
            if not heading().startswith(want): fails.append(f"{p_}: heading {heading()!r}")
            shot(p_.lower())
        # search: find a part and open its step
        js("document.querySelector('#ansa-studio header button[title^=\"Search\"]').click()")
        time.sleep(0.5)
        js("""const i=document.querySelector('#ansa-studio header input'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
              set.call(i,'bmp388'); i.dispatchEvent(new Event('input',{bubbles:true}));""")
        time.sleep(0.5)
        shot("search")
        js("[...document.querySelectorAll('#ansa-studio header button')].find(b=>b.innerText.includes('BMP388'))?.click()")
        time.sleep(1.5)
        if js("return location.pathname") != "/ansa-studio/project/4":
            fails.append(f"search 'bmp388' -> {js('return location.pathname')}, expected step 4")
        # F411 testing: Simulations runs the real SITL from the F411 repo
        click("Simulations", "#ansa-studio aside"); time.sleep(1.5)
        if not click("Run", "#ansa-studio main"):
            fails.append("Simulations: no Run button")
        for _ in range(60):
            time.sleep(1)
            if "PASSED" in js("return document.querySelector('#ansa-studio main').innerText") or "FAILED" in js("return document.querySelector('#ansa-studio main').innerText"):
                break
        main_txt = js("return document.querySelector('#ansa-studio main').innerText")
        if "SITL F411 PASSED" not in main_txt:
            fails.append("Simulations: F411 SITL did not report PASSED")
        print("  Simulations: F411 SITL run ->", "PASSED" if "SITL F411 PASSED" in main_txt else "not passed")
        shot("simulations")
        # 3) deep link + reload lands on the same page
        wd("POST", f"{S}/url", {"url": BASE + "/ansa-studio/project/4"}); time.sleep(2.5)
        if heading() != "Sensors & peripherals":
            fails.append("deep link /ansa-studio/project/4 did not open step 4")
        js("window.__errs=[];window.addEventListener('error',e=>window.__errs.push(String(e.message)));window.confirm=()=>true")
        click("Projects", "#ansa-studio aside"); time.sleep(1)
        click("New: SimonK + A2212 + 1045 + 4S"); time.sleep(1.5)
        body = js("return document.getElementById('ansa-studio').innerText")
        if verdict() != "PARTIALLY SUPPORTED" or "PWM motor-output driver" not in body:
            fails.append(f"SimonK verdict {verdict()!r} or PWM text missing")
        shot("simonk")
        errs = js("return window.__errs")
        if errs:
            fails.append("JS errors: " + "; ".join(errs[:5]))
        wd("DELETE", S)
    except Exception as e:
        fails.append(f"driver error: {e}")
    finally:
        drv.terminate()
    for f in fails:
        print("FAIL:", f)
    print("UI SMOKE", "PASSED" if not fails else f"FAILED ({len(fails)})")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
