"""Sets the offline version in app/sw.js from the content of the files it stores.

Run this after every change to the app. Installed copies update only when the version changes.
Usage: python tools/set_version.py
"""
import hashlib
import os
import re

APP = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'app')
SW = os.path.join(APP, 'sw.js')

with open(SW, encoding='utf-8', newline='') as f:
    source = f.read()
files = re.findall(r"'([^']+)'", re.search(r'const FILES = \[(.*?)\];', source, re.S).group(1))
digest = hashlib.sha256()
for name in files:
    with open(os.path.join(APP, 'index.html' if name == './' else name), 'rb') as f:
        digest.update(hashlib.sha256(f.read()).digest())
version = digest.hexdigest()[:12]
with open(SW, 'w', encoding='utf-8', newline='') as f:
    f.write(re.sub(r"const VERSION = '[^']*'", f"const VERSION = '{version}'", source))
print('offline version', version, 'files', len(files))
