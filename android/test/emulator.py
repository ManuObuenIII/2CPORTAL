#!/usr/bin/env python3
"""Tries the test builds on a running emulator: emulator.py update|asks|radio|pages[-1..-4] <folder of the APKs> <screenshots>.
update: one.apk is offered two.apk and installs it. asks: what a page asks of the app. radio: heard on a locked phone. pages: every app on its real page."""
import base64, functools, hashlib, http.server, json, pathlib, re, struct, subprocess, sys, threading, time, urllib.parse
import xml.etree.ElementTree as ET

print = functools.partial(print, flush=True)      # the times in the log are then the real ones
part, _, share = sys.argv[1].partition("-")      # pages-1 to pages-4: each a quarter of the apps
up = real = pathlib.Path(sys.argv[2])
shots = pathlib.Path(sys.argv[3])
shots.mkdir(parents=True, exist_ok=True)
here = pathlib.Path(__file__).resolve().parent
two = (up / "two.apk").read_bytes() if part != "pages" else b""
log, bad = [], []
LATEST = {"code": 2, "name": "1.2", "tag": "apk-1.2", "apps": {"driver": {"file": "2C-Driver.apk", "size": len(two), "sha256": hashlib.sha256(two).hexdigest()}}}

# made-up numbers: this phone has no Google Play services, so what is tried is everything but Google's own part
PUSH = {"apiKey": "AIza" + "x" * 35, "projectId": "made-up", "senderId": "123456789012", "android": {"driver": "1:123456789012:android:0123456789abcdef"}}


class Line:
    """One phone on a stand-in for the radio of the server (server/src/radio.js; the real one is tried with android/test/radio.js)."""
    open, token = [], ""

    def __init__(self, h):
        self.h = h
        key = base64.b64encode(hashlib.sha1((h.headers["Sec-WebSocket-Key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
        h.wfile.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n" % key).encode())
        try:
            while True:
                a, b = h.rfile.read(2)
                n = b & 127
                if n == 126: n = struct.unpack(">H", h.rfile.read(2))[0]
                m = h.rfile.read(4); d = bytes(x ^ m[i % 4] for i, x in enumerate(h.rfile.read(n)))
                if a & 15 == 8: break
                if a & 15 == 9: self.send(d, 10)
                if a & 15 == 1 and json.loads(d).get("k") == "hi":
                    Line.token = json.loads(d)["token"]; self.say(k="in", id="D:1", people=[]); Line.open.append(self); print("  the app is on the radio")
        except (OSError, ValueError): pass
        if self in Line.open: Line.open.remove(self); print("  the app left the radio")
        h.close_connection = True

    def send(self, d, kind=2): self.h.wfile.write(bytes([128 | kind]) + (bytes([len(d)]) if len(d) < 126 else b"\x7e" + struct.pack(">H", len(d))) + d)
    def say(self, **m): self.send(json.dumps(m).encode(), 1)


class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        if u.path == "/radio": Line(self); return
        q = dict(urllib.parse.parse_qsl(u.query))
        body = {"/page/": (here / "page.html").read_bytes(), "/releases/latest/download/latest.json": json.dumps(LATEST).encode(),
                "/releases/download/apk-1.2/2C-Driver.apk": two, "/log": b"ok",
                "/push/config.json": json.dumps(PUSH).encode()}.get(u.path)
        if u.path == "/log": log.append((q.get("k"), q.get("v"))); print("  page says:", q)
        self.send_response(200 if body is not None else 404)
        self.send_header("Content-Type", "text/html; charset=utf-8" if u.path == "/page/" else "application/octet-stream")
        self.send_header("Content-Length", str(len(body or b""))); self.end_headers(); self.wfile.write(body or b"")

    def log_message(self, *a): pass


threading.Thread(target=http.server.ThreadingHTTPServer(("0.0.0.0", 8000), H).serve_forever, daemon=True).start()


def adb(*a, t=90):
    try: return subprocess.run(["adb", *a], capture_output=True, timeout=t).stdout.decode("utf8", "replace")
    except subprocess.TimeoutExpired: return ""


adb("reverse", "tcp:8000", "tcp:8000")      # "localhost" on the phone is this server: a page there may ask for the location


def nodes():
    adb("shell", "rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml", t=20)
    try: got = list(ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml")).iter("node"))
    except ET.ParseError: return []
    slow = [n.get("text") for n in got if "isn't responding" in (n.get("text") or "")]
    if slow and "2C" not in slow[0]:      # a slow test phone's own launcher, over the app
        for n in got:
            if n.get("text") == "Wait": print("  waited for:", slow[0]); tap(n); return []
    return got


def find(*words, wait=30):
    end = time.time() + wait
    while time.time() < end:
        now = nodes()
        for w in words:
            for n in now:
                s = (n.get("text") or "") + "|" + (n.get("content-desc") or "")
                if w.lower() in s.lower(): return n
        time.sleep(1)


def tap(n):
    a = list(map(int, re.findall(r"\d+", n.get("bounds"))))
    adb("shell", "input", "tap", str((a[0] + a[2]) // 2), str((a[1] + a[3]) // 2)); time.sleep(1.5)


def shot(name):
    """Also as a small picture in the log, for who can read the log but not the artifacts."""
    f = shots / (name + ".png")
    f.write_bytes(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout)
    small = subprocess.run(["convert", str(f), "-resize", "360x", "-quality", "55", "jpg:-"], capture_output=True).stdout
    print("SHOT", name, base64.b64encode(small).decode(), flush=True)


last = open("/tmp/logcat.txt", "w")      # what the phone wrote until its last moment
subprocess.Popen(["adb", "logcat", "-v", "time"], stdout=last, stderr=subprocess.DEVNULL)


def alive():
    """The test phone itself, not the app: when it is gone the rest cannot be tried."""
    if adb("get-state", t=20).strip() == "device": return
    print("The emulator itself stopped."); print(subprocess.run("free -m; ps aux --sort=-rss | head -5 | cut -c1-150; sudo dmesg | grep -iE 'segf|qemu|trap|oom' | tail -5; tail -90 /tmp/logcat.txt | cut -c1-260", shell=True, capture_output=True, text=True).stdout); sys.exit(2)


def check(name, ok, more=""):
    if not ok: alive()
    print(("PASS " if ok else "FAIL ") + name, more, flush=True)
    if not ok:
        bad.append(name); shot("FAIL-" + re.sub(r"\W+", "-", name))
        print("   crashes:", crashes())
        print("   on screen:", [n.get("text") for n in nodes() if n.get("text")][:20])
    return ok


def heard(k, wait=30, n=0):
    end = time.time() + wait
    while time.time() < end:
        got = [v for a, v in log[n:] if a == k]
        if got: return got[-1]
        time.sleep(.5)


def start(p): print("  start:", adb("shell", "am", "start", "-W", "-n", p + "/ph.twoc.shell.MainActivity").replace("\n", " | "))


def crashes():
    """What Android wrote down about the app: crashes, and why it was stopped or left the screen."""
    ev = [l[6:220] for l in adb("logcat", "-d", "-b", "events").splitlines() if re.search(r"(am_kill|am_proc_died|am_crash|am_anr|wm_finish|wm_destroy|wm_relaunch|wm_create|wm_set_resumed|am_wtf)", l)]
    return "\n      ".join([l[33:300] for l in adb("logcat", "-d", "-b", "crash").splitlines()][:12] + ev[-25:])
def version(p): return (re.findall(r"versionCode=(\d+)", adb("shell", "dumpsys", "package", p)) or ["0"])[0]
def press(word, wait=30):
    n = find(word, wait=wait)
    if n is not None: tap(n)
    return n is not None


def update():
    D = "ph.twoc.driver"
    print("== update")
    print(adb("install", "-r", str(up / "one.apk")).strip())
    start(D)
    ua = heard("open", 60)
    check("the page opens and knows the app", bool(ua) and "2CApp/1.1 (driver)" in ua and "; wv" not in ua, ua or "")
    print("  opened", len([1 for k, v in log if k == "open"]), "times;", [l[-160:] for l in adb("logcat", "-d").splitlines() if "Render process" in l or "FATAL" in l][:4])
    check("an older app offers the update", find("May bagong update", wait=40) is not None); shot("1-update-question")
    press("I-install ang update")
    check("asks for the permission to install", find("Isang pahintulot muna", wait=40) is not None); shot("2-permission")
    press("Ituloy")
    sw = find("Allow from this source", wait=20)
    if check("Android's permission screen opens", sw is not None):
        shot("3-allow")
        adb("shell", "am", "kill", D); time.sleep(1)      # as Android does when it needs memory; the "yes" must not be lost
        print("  the app is closed meanwhile:", adb("shell", "pidof", D).strip() == "")
        tap(sw)
        if version(D) == "1" and find("Do you want to update", "Update", wait=3) is None: adb("shell", "input", "keyevent", "4")
    check("Android asks to install the update", find("update this app", "want to update", wait=30) is not None); shot("4-install")
    n = [x for x in nodes() if (x.get("text") or "").lower() in ("update", "install")]
    if n: tap(n[-1])
    end = time.time() + 60
    while version(D) != "2" and time.time() < end: time.sleep(1)
    check("the new version is installed", version(D) == "2", version(D))
    press("Done", 10)      # Android's "App installed."
    at = len(log)
    adb("shell", "am", "force-stop", D); start(D)
    ua = heard("open", 40, at)
    check("it opens, and what the page kept is still there", bool(ua) and "2CApp/1.2" in ua and "kept=yes" in ua, ua or "")
    check("the newest version does not ask", find("May bagong update", wait=8) is None)


def asks():
    D = "ph.twoc.driver"
    adb("install", "-r", str(up / "two.apk")); start(D); heard("open", 60)
    print("== what the page asks of the app")
    press("SAVEFILE"); check("a file the page makes is saved", find("payslip test.txt", wait=15) is not None); shot("5-saved")
    check("... whole", "hello 2C" in adb("shell", "cat '/sdcard/Download/payslip test.txt'"))
    press("OK")
    press("STAYON"); check("the screen can be kept on", heard("awake", 10) == "on" and "KEEP_SCREEN_ON" in adb("shell", "dumpsys", "window", "windows"))
    press("WHEREAMI")
    check("location asks for the phone's permission", press("While using the app", 15))
    check("... and the page hears an answer", heard("gps", 40) is not None, heard("gps", 1) or "")
    press("PRINTIT"); check("printing opens Android's print screen", find("Save as PDF", "Select a printer", "Paper size", "Copies", wait=25) is not None); shot("6-print")
    adb("shell", "input", "keyevent", "4"); time.sleep(2)
    press("Choose File", 10); press("While using the app", 8)
    check("choosing a photo offers the camera and files", find("Pumili ng file", "Camera", wait=15) is not None); shot("7-photo")
    adb("shell", "input", "keyevent", "4")
    pushes(D)
    adb("uninstall", D)



def pushes(D):
    """Notifications: the question, one while the phone is locked, and the tap on it with the app open and closed."""
    print("== notifications")
    at = len(log); adb("shell", "am", "force-stop", D); start(D); heard("open", 40, at); time.sleep(2)
    press("PUSHSTATE"); st = json.loads(heard("push", 30) or "{}")
    check("nothing is on, and it can be turned on", st.get("can") is True and st.get("on") is False and st.get("kind") == "Android app", str(st))
    at = len(log); press("PUSHON")
    check("Android asks for the permission", find("send you notifications", wait=20) is not None); shot("8-push-question")
    yes = [n for n in nodes() if (n.get("text") or "").lower() == "allow"]      # the button, not the question that starts with the same word
    if yes: tap(yes[0])
    st = json.loads(heard("push", 90, at) or "{}")
    check("allowed; without Google Play services the page hears that there is no address", st.get("on") is False and (st.get("why") in ("noplay", "fail")), str(st))
    check("... and Android keeps the yes", "granted=true" in "".join(l for l in adb("shell", "dumpsys", "package", D).splitlines() if "POST_NOTIFICATIONS" in l))
    say = lambda title, go: adb("shell", "am broadcast -n %s/ph.twoc.shell.TestPush --es t '%s' --es b 'MICT to TCSI, 40 footer' --es go %s" % (D, title, go))
    adb("shell", "locksettings", "set-disabled", "false")
    adb("shell", "input", "keyevent", "KEYCODE_SLEEP"); time.sleep(2)
    say("May bagong byahe para sa iyo", "status"); time.sleep(2)
    adb("shell", "input", "keyevent", "KEYCODE_WAKEUP"); time.sleep(2)
    check("the notification is on the locked screen", find("May bagong byahe", wait=15) is not None); shot("9-push-locked")
    at = len(log); adb("shell", "wm", "dismiss-keyguard"); time.sleep(2); adb("shell", "cmd", "statusbar", "expand-notifications"); time.sleep(2)
    press("May bagong byahe", 15)
    check("a tap opens that screen in the page that is open", heard("tapped", 20, at) == "status", str(log[at:]))
    adb("shell", "input", "keyevent", "KEYCODE_HOME"); time.sleep(2); adb("shell", "am", "kill", D); time.sleep(2)
    print("  the app is closed:", adb("shell", "pidof", D).strip() == "")
    say("Mensahe mula sa opisina", "chat"); time.sleep(2)
    at = len(log); adb("shell", "cmd", "statusbar", "expand-notifications"); time.sleep(2); shot("10-push-closed")
    press("Mensahe mula sa opisina", 15)
    got = heard("address", 40, at) or heard("tapped", 5, at)
    check("a tap opens the closed app on that screen", got in ("?open=chat", "chat"), str(log[at:]))


def radio():
    """The radio (RadioService): the page has it on the screen, the app itself while the phone is locked, asleep, the app swiped away or updated."""
    D = "ph.twoc.driver"
    print("== radio")
    adb("install", "-r", str(up / "one.apk")); adb("shell", "pm grant %s android.permission.POST_NOTIFICATIONS" % D)
    adb("logcat", "-c"); at = len(log); start(D); heard("open", 60, at); time.sleep(2)
    lines = lambda n, wait=40: any(len(Line.open) == n or time.sleep(1) for _ in range(wait))
    front = lambda: "isForeground=true" in adb("shell", "dumpsys", "activity", "services", D + "/ph.twoc.shell.RadioService")

    def played(wait=20):
        end = time.time() + wait
        while time.time() < end:
            got = re.findall(r"radio: played (\d+)", adb("logcat", "-d", "-s", "2C:I"))
            if got: return int(got[-1])
            time.sleep(1)
        return 0

    def talk(name, what, pic=None):
        """Somebody talks for 5 seconds: does the phone play it?"""
        if not check(what + ": the app is on the radio", lines(1)): return
        adb("logcat", "-c"); c = Line.open[0]; c.say(k="talk", n=7, name=name, office=True, all=True)
        def go():
            t = time.time()
            for i in range(125): c.send(struct.pack("<H", 7) + b"\0\0\x30\0" + b"\x77\xff" * 160); time.sleep(max(0, t + i * .04 - time.time()))
            c.say(k="over", n=7)
        th = threading.Thread(target=go); th.start(); time.sleep(1.5)
        a = [l.strip()[:200] for l in adb("shell", "dumpsys", "audio").splitlines() if "state:started" in l and "USAGE_MEDIA" in l]
        if pic: shot(pic)
        th.join(); n = played()
        check(what + ": it is heard", bool(a) and n >= 120, "%d pieces; %s" % (n, a[:1]))

    press("Mamaya", 40)      # the older app offers the update first
    press("RADIOON")
    check("Android asks once whether the app may stay on", find("run in background", "battery", wait=15) is not None); shot("11-radio-question"); yes = [n for n in nodes() if (n.get("text") or "").lower() == "allow"]
    if yes: tap(yes[0])      # the button, not the sentence that starts with the same word
    press("RADIOMINE"); time.sleep(10)
    check("on the screen: the page has the radio, the app stands by", len(Line.open) == 0 and front())
    adb("shell", "locksettings", "set-disabled", "false"); adb("shell", "input", "keyevent", "KEYCODE_SLEEP")
    talk("ANA", "locked"); check("... with the log-in of the page", Line.token == "made-up")
    adb("shell", "input", "keyevent", "KEYCODE_WAKEUP"); time.sleep(1); talk("ANA", "locked, the screen lit", "12-radio-locked"); adb("shell", "input", "keyevent", "KEYCODE_SLEEP")
    adb("shell", "dumpsys", "battery", "unplug"); adb("shell", "dumpsys", "deviceidle", "enable"); time.sleep(1); print("  asleep:", adb("shell", "dumpsys", "deviceidle", "force-idle").strip()); time.sleep(45)
    talk("BEN", "the phone in deep sleep"); print("  still asleep:", adb("shell", "dumpsys", "deviceidle", "get", "deep").strip())
    adb("shell", "dumpsys", "deviceidle", "unforce"); adb("shell", "dumpsys", "battery", "reset")
    adb("shell", "input", "keyevent", "KEYCODE_WAKEUP"); adb("shell", "wm", "dismiss-keyguard"); time.sleep(2); press("RADIOMINE")
    check("unlocked: the page has it again", lines(0, 15))
    adb("shell", "input", "keyevent", "KEYCODE_HOME"); time.sleep(2)
    t = re.findall(r"#(\d+)[^\n]*" + re.escape(D), adb("shell", "dumpsys", "activity", "activities"))
    print("  swiped away:", t[:1], adb("shell", "am", "stack", "remove", t[0] if t else "0").strip()); time.sleep(3)
    check("the app is gone from the recent apps", "ph.twoc.shell.MainActivity" not in adb("shell", "dumpsys", "activity", "recents"))
    talk("CARLO", "swiped away")
    adb("install", "-r", str(up / "two.apk")); time.sleep(3)
    talk("DINA", "after an update, not opened yet")
    at = len(log); start(D); heard("open", 40, at); time.sleep(2); press("RADIOOFF"); time.sleep(3)
    check("Log out: the radio is off", len(Line.open) == 0 and not front())


def online():
    """The test phone's own internet: now and then its wifi does not come up by itself."""
    for n in range(12):
        if "yes" in adb("shell", "echo | nc -w 5 app.2ctechsystems.com 443 >/dev/null 2>&1 && echo yes", t=20): print("  internet after", n, "tries"); return
        if n in (3, 7): adb("shell", "svc wifi disable"); time.sleep(2); adb("shell", "svc wifi enable")
        time.sleep(4)
    print("  the test phone has no internet:", adb("shell", "ip addr show wlan0; getprop | grep dns")[:600])


def pages():
    print("== every app on its real page")
    online()
    apps = json.loads((here.parent / "apps.json").read_text())["apps"]
    for a in apps[int(share) - 1::4] if share.isdigit() else [a for a in apps if share in ("", a["id"])]:
        p = "ph.twoc." + a["id"]
        adb("logcat", "-c")
        adb("install", "-r", str(real / ("app-%s-debug.apk" % a["id"])))
        start(p)
        for more in (15, 10, 10):      # the log-in page is there when it has a field to type in
            time.sleep(more); ns = nodes()
            later = [n for n in ns if (n.get("text") or "").lower() in ("later", "mamaya")]
            if later: print("  asks to install the newest release"); tap(later[0]); ns = nodes()      # test builds are older than any release
            text = [n.get("text") for n in ns if n.get("text")]
            field = any("EditText" in n.get("class", "") and n.get("package") == p for n in ns)
            if field: break
        crash = "Process: " + p in adb("logcat", "-d", "-s", "AndroidRuntime:E")
        shot("app-" + a["id"])
        check(a["name"], not crash and field and not any("could not open" in t or "Hindi mabuksan" in t for t in text), str(text[:12]))
        adb("uninstall", p)


{"update": update, "asks": asks, "radio": radio, "pages": pages}[part]()
print("\n%d failed" % len(bad), bad)
sys.exit(1 if bad else 0)
