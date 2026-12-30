"""Writes docs/02, 03 and 04 from the app's own data, using Microsoft Edge or Chrome without a window.

Start the app first (python serve.py), then run: python tools/make_docs.py
"""
import html
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'http://localhost:8080/tests/docs.html'
NAMES = {'database': '02-database.md', 'references': '03-references.md', 'status': '04-content-status.md'}
PLACES = [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Google\Chrome\Application\chrome.exe']

browser = next((p for p in PLACES if os.path.exists(p)), None) or shutil.which('google-chrome') or shutil.which('chromium')
if not browser:
    sys.exit('Edge or Chrome was not found.')
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
    run = subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', f'--user-data-dir={profile}', '--virtual-time-budget=8000', '--dump-dom', URL], capture_output=True, timeout=60)
page = run.stdout.decode('utf-8')
if 'data-ready="yes"' not in page:
    sys.exit('The page did not finish. Is the app running on port 8080?')
for key, name in NAMES.items():
    text = html.unescape(re.search(rf'<pre id="{key}">(.*?)</pre>', page, re.S).group(1))
    with open(os.path.join(ROOT, 'docs', name), 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    print(name, len(text))
