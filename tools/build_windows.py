"""Builds dist/FishAcademy.exe with the C# compiler that is part of Windows. Nothing to install.

Usage: python tools/build_windows.py [--with-tests]
"""
import os
import struct
import subprocess
import sys
import tempfile

from make_icons import colour, png

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSC = r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
INFO = '''using System.Reflection;
[assembly: AssemblyTitle("Bangladesh Fish Farming Academy")]
[assembly: AssemblyProduct("Bangladesh Fish Farming Academy")]
[assembly: AssemblyVersion("1.2.0.0")]
[assembly: AssemblyFileVersion("1.2.0.0")]
'''


def bitmap(size):
    """One 32-bit icon picture in the old bitmap form, which every part of Windows can read."""
    sub, rows = 4, bytearray()
    for j in reversed(range(size)):
        for i in range(size):
            pts = [colour((i + (a + .5) / sub) * 100 / size, (j + (b + .5) / sub) * 100 / size) for a in range(sub) for b in range(sub)]
            r, g, b = (sum(p[c] for p in pts) // len(pts) for c in range(3))
            rows += bytes((b, g, r, 255))
    mask = bytes((size + 31) // 32 * 4 * size)
    return struct.pack('<IiiHHIIiiII', 40, size, size * 2, 1, 32, 0, len(rows) + len(mask), 0, 0, 0, 0) + bytes(rows) + mask


def ico():
    pictures = [(s, bitmap(s)) for s in (16, 24, 32, 48)] + [(256, png(256))]
    head, data, at = struct.pack('<HHH', 0, 1, len(pictures)), b'', 6 + 16 * len(pictures)
    for size, body in pictures:
        head += struct.pack('<BBBBHHII', size % 256, size % 256, 0, 0, 1, 32, len(body), at)
        data += body
        at += len(body)
    return head + data


tests = '--with-tests' in sys.argv
out = os.path.join(ROOT, 'dist', 'FishAcademy-with-tests.exe' if tests else 'FishAcademy.exe')
os.makedirs(os.path.dirname(out), exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    icon, info, rsp = (os.path.join(tmp, n) for n in ('app.ico', 'info.cs', 'build.rsp'))
    with open(icon, 'wb') as f:
        f.write(ico())
    with open(info, 'w', encoding='utf-8') as f:
        f.write(INFO)
    lines = ['/nologo', '/target:winexe', '/optimize+', '/codepage:65001', f'/out:"{out}"', f'/win32icon:"{icon}"', '/reference:System.dll', '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll']
    app = os.path.join(ROOT, 'app')
    for folder, _, names in os.walk(app):
        for name in sorted(names):
            path = os.path.join(folder, name)
            rel = os.path.relpath(path, app).replace(os.sep, '/')
            if tests or not rel.startswith('tests/'):
                lines.append(f'/resource:"{path}","app/{rel}"')
    lines += [f'"{info}"', f'"{os.path.join(ROOT, "windows", "FishAcademy.cs")}"']
    with open(rsp, 'w', encoding='utf-8-sig') as f:
        f.write('\n'.join(lines))
    run = subprocess.run([CSC, '/noconfig', '@' + rsp], capture_output=True, text=True, errors='replace')
if run.returncode:
    sys.exit(run.stdout + run.stderr)
print(out, os.path.getsize(out), 'bytes', sum(x.startswith('/resource') for x in lines), 'files inside')
