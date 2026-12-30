"""Tests the app on a running Android emulator. Usage: check.py <test.apk> <out folder>

The test build holds the test page and allows debugging. The checks run with the network off:
the whole test suite inside the phone's WebView, then saving a backup by tapping the real buttons.
"""
import base64
import json
import os
import re
import socket
import struct
import subprocess
import sys
import time
import urllib.request

APK, OUT = sys.argv[1:3]
APP = 'io.github.zakariasarder14droid.fishacademy'
os.makedirs(OUT, exist_ok=True)
report = []


def adb(*args, binary=False):
    run = subprocess.run(['adb', *args], capture_output=True, timeout=120)
    return run.stdout if binary else (run.stdout + run.stderr).decode('utf-8', 'replace')


def say(name, ok, detail=''):
    report.append((name, bool(ok)))
    print('PASS' if ok else 'FAIL', name, detail, flush=True)


def shot(name):
    with open(os.path.join(OUT, name + '.png'), 'wb') as f:
        f.write(adb('exec-out', 'screencap', '-p', binary=True))


class Page:
    """The app's WebView, driven over its debugging socket."""

    def __init__(self):
        pid = adb('shell', 'pidof', APP).strip()
        adb('forward', 'tcp:9222', f'localabstract:webview_devtools_remote_{pid}')
        ws = json.load(urllib.request.urlopen('http://127.0.0.1:9222/json', timeout=10))[0]['webSocketDebuggerUrl']
        self.s = socket.create_connection(('127.0.0.1', 9222), timeout=60)
        path = '/' + ws.split('/', 3)[3]
        self.s.sendall(f'GET {path} HTTP/1.1\r\nHost: 127.0.0.1:9222\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode())
        head = b''
        while b'\r\n\r\n' not in head:
            head += self.s.recv(1)
        self.n = 0

    def read(self, n):
        b = b''
        while len(b) < n:
            b += self.s.recv(n - len(b))
        return b

    def js(self, code):
        self.n += 1
        data = json.dumps({'id': self.n, 'method': 'Runtime.evaluate', 'params': {'expression': code, 'returnByValue': True, 'awaitPromise': True}}).encode()
        mask, size = os.urandom(4), len(data)
        head = bytes([0x81]) + (bytes([0x80 | size]) if size < 126 else bytes([0x80 | 126]) + struct.pack('>H', size))
        self.s.sendall(head + mask + bytes(c ^ mask[i % 4] for i, c in enumerate(data)))
        while True:
            msg = b''
            while True:
                a, b = self.read(2)
                size = b & 127
                size = struct.unpack('>H', self.read(2))[0] if size == 126 else struct.unpack('>Q', self.read(8))[0] if size == 127 else size
                msg += self.read(size)
                if a & 0x80:
                    break
            r = json.loads(msg)
            if r.get('id') == self.n:
                return r.get('result', {}).get('result', {}).get('value')

    def until(self, code, limit):
        end = time.time() + limit
        while time.time() < end:
            v = self.js(code)
            if v:
                return v
            time.sleep(.5)


def tap(words, limit=20):
    """Taps the first thing on the screen whose text matches, as a finger would."""
    end = time.time() + limit
    while time.time() < end:
        adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
        for node in re.findall(r'<node [^>]*>', adb('shell', 'cat', '/sdcard/ui.xml')):
            text = re.search(r' text="([^"]*)"', node).group(1) + '|' + re.search(r' content-desc="([^"]*)"', node).group(1)
            if re.search(words, text, re.I):
                x1, y1, x2, y2 = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', node).groups())
                adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
                return True
        time.sleep(1)
    return False


print(adb('install', '-r', APK))
adb('shell', 'svc', 'wifi', 'disable')
adb('shell', 'svc', 'data', 'disable')
adb('shell', 'am', 'start', '-W', '-n', f'{APP}/.MainActivity')
time.sleep(4)
page = Page()
say('the home screen opens with the network off', page.until("document.querySelector('#main h1') && document.title", 30), page.js('navigator.userAgent'))
shot('1-home')
page.js("location.hash = '#/species/rui'")
say('a species page opens', page.until("document.querySelector('#main h1').textContent.includes('রুই')", 10))
shot('2-species')

# Save a backup with real taps, through Android's own file screen
page.js("location.hash = '#/settings'")
page.until("document.querySelector('#save')", 10)
page.js("document.querySelector('#save').click()")
time.sleep(3)
shot('3-save')
say('the save button of Android is found', tap(r'^save\b'))
say('the app reports the saved file', page.until("document.querySelector('#toast').textContent.includes('নামানো হয়েছে')", 15))
name = adb('shell', 'ls', '/sdcard/Download', '/sdcard/Documents')
file = re.search(r'fish-farm-backup-[\d-]+\.json', name)
text = adb('shell', 'cat', f'/sdcard/Download/{file.group(0)}', binary=True).decode('utf-8') if file else ''
say('the saved file is a complete backup', text.startswith('{') and json.loads(text)['app'] == 'bd-fish-academy', f'{len(text)} characters')
page.js("location.hash = '#/settings'; document.querySelector('#toast').textContent = ''; document.querySelector('#save').click()")
time.sleep(3)
adb('shell', 'input', 'keyevent', 'BACK')
say('cancelling is reported as not saved', page.until("document.querySelector('#toast').textContent.includes('রাখা হয়নি')", 15))

# The back button leaves a page before it leaves the app
page.js("location.hash = '#/'")
time.sleep(1)
page.js("location.hash = '#/calc'")
time.sleep(1)
adb('shell', 'input', 'keyevent', 'BACK')
time.sleep(1)
say('back returns to the page before', page.js('location.hash') == '#/')

# Records must survive closing the app
page.js("(async () => { const DB = await import('/js/db.js'); await DB.put('farms', { name: 'এমুলেটর খামার' }); return 1; })()")
adb('shell', 'am', 'force-stop', APP)
adb('shell', 'am', 'start', '-W', '-n', f'{APP}/.MainActivity')
time.sleep(4)
page = Page()
say('records are still there after closing the app', page.js("(async () => (await (await import('/js/db.js')).all('farms')).some(f => f.name === 'এমুলেটর খামার'))()"))

for part in ('data', 'screens'):
    page.js(f"location.href = '/tests/index.html?part={part}'")
    time.sleep(2)
    r = page.until('window.testResults && JSON.stringify(testResults)', 240)
    r = json.loads(r) if r else {'total': 0, 'passed': 0, 'failed': page.js('JSON.stringify(window.testProgress && testProgress.now)')}
    say(f'test suite, {part} half', r['total'] and r['total'] == r['passed'], json.dumps(r, ensure_ascii=False)[:1500])

with open(os.path.join(OUT, 'crash.txt'), 'w', encoding='utf-8') as f:
    f.write(adb('logcat', '-d', '-b', 'crash'))
say('no crash in the system log', APP not in open(os.path.join(OUT, 'crash.txt'), encoding='utf-8').read())
bad = [n for n, ok in report if not ok]
print(f'{len(report) - len(bad)} of {len(report)} passed', bad)
sys.exit(bool(bad))
