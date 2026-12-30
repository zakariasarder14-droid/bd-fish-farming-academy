"""Builds, signs and checks dist/fish-academy.apk on a Windows computer.

Usage: python tools/build_android.py <build-tools folder> <android.jar> <JDK folder>

Needs three unpacked downloads: Android build-tools 34, Android platform 34, and a JDK 17.
android/build.sh does the same build on Linux, without the owner's key.
"""
import glob
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile

import sign_apk

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS, JAR, JDK = (os.path.abspath(p) for p in sys.argv[1:4])
JAVA = os.path.join(JDK, 'bin', 'java.exe')


def run(*command):
    done = subprocess.run(command, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if done.returncode:
        sys.exit(f'{os.path.basename(command[0])} failed\n{done.stdout}{done.stderr}')
    return done.stdout + done.stderr


with tempfile.TemporaryDirectory() as tmp:
    at = lambda *parts: os.path.join(tmp, *parts)
    # The installed app needs neither the test page nor the offline copier
    shutil.copytree(os.path.join(ROOT, 'app'), at('assets'), ignore=shutil.ignore_patterns('tests', 'sw.js'))
    os.makedirs(at('res', 'drawable-nodpi'))
    os.makedirs(at('dex'))
    shutil.copy(os.path.join(ROOT, 'app', 'icons', 'icon-512.png'), at('res', 'drawable-nodpi', 'icon.png'))
    aapt2 = os.path.join(TOOLS, 'aapt2.exe')
    run(aapt2, 'compile', '--dir', at('res'), '-o', at('res.zip'))
    run(aapt2, 'link', '-I', JAR, '--manifest', os.path.join(ROOT, 'android', 'AndroidManifest.xml'), '-A', at('assets'),
        '--min-sdk-version', '26', '--target-sdk-version', '34', '-o', at('base.apk'), at('res.zip'))
    print(run(os.path.join(JDK, 'bin', 'javac.exe'), '--release', '11', '-encoding', 'UTF-8', '-cp', JAR, '-d', at('classes'), os.path.join(ROOT, 'android', 'MainActivity.java')), end='')
    run(JAVA, '-cp', os.path.join(TOOLS, 'lib', 'd8.jar'), 'com.android.tools.r8.D8', '--release', '--lib', JAR, '--min-api', '26',
        '--output', at('dex'), *glob.glob(at('classes', '**', '*.class'), recursive=True))
    with zipfile.ZipFile(at('base.apk'), 'a', zipfile.ZIP_DEFLATED) as z:
        z.write(at('dex', 'classes.dex'), 'classes.dex')
    align = os.path.join(TOOLS, 'zipalign.exe')
    run(align, '-f', '-p', '4', at('base.apk'), at('aligned.apk'))
    os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
    out = os.path.join(ROOT, 'dist', 'fish-academy.apk')
    sign_apk.sign(at('aligned.apk'), out)

run(align, '-c', '-p', '4', out)
print('alignment ok')
print(run(JAVA, '-jar', os.path.join(TOOLS, 'lib', 'apksigner.jar'), 'verify', '--verbose', '--print-certs', out))
print(run(aapt2, 'dump', 'badging', out))
