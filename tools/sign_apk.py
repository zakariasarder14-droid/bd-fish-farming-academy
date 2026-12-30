"""Signs an APK on Windows with the owner's key (APK Signature Scheme v2). Nothing to install.

Usage: python tools/sign_apk.py <unsigned.apk> <signed.apk>

The key is private/fish-academy-key.pfx. It is made on the first run and must never be uploaded.
Keep a copy in a safe place: a phone accepts an update only if it is signed with the same key.
"""
import base64
import hashlib
import os
import struct
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = os.path.join(ROOT, 'private', 'fish-academy-key.pfx')
RSA_SHA256 = 0x0103  # RSASSA-PKCS1-v1_5 with SHA2-256
SIGNER = r'''
$ErrorActionPreference = 'Stop'
$key = $env:APK_KEY; $data = [Convert]::FromBase64String([Console]::In.ReadToEnd())
$sha = [Security.Cryptography.HashAlgorithmName]::SHA256; $pad = [Security.Cryptography.RSASignaturePadding]::Pkcs1
if (-not (Test-Path $key)) {
  $new = New-Object Security.Cryptography.RSACng 2048
  $ask = New-Object Security.Cryptography.X509Certificates.CertificateRequest 'CN=Bangladesh Fish Farming Academy', $new, $sha, $pad
  $made = $ask.CreateSelfSigned([DateTimeOffset]::UtcNow.AddDays(-1), [DateTimeOffset]::UtcNow.AddYears(30))
  [IO.File]::WriteAllBytes($key, $made.Export('Pfx'))
}
$cert = New-Object Security.Cryptography.X509Certificates.X509Certificate2 $key, '', 'Exportable'
$rsa = [Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert)
$sig = $rsa.SignData($data, $sha, $pad)
$pub = [Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPublicKey($cert)
if (-not $pub.VerifyData($data, $sig, $sha, $pad)) { throw 'The signature does not verify.' }
[Convert]::ToBase64String($cert.RawData); [Convert]::ToBase64String($cert.GetPublicKey()); [Convert]::ToBase64String($sig)
'''


def sized(b):
    return struct.pack('<I', len(b)) + b


def der(tag, b):
    n = len(b)
    return bytes([tag]) + (bytes([n]) if n < 128 else bytes([0x81, n]) if n < 256 else b'\x82' + struct.pack('>H', n)) + b


def use_key(data):
    """Returns the certificate, the public key and the signature of data."""
    os.makedirs(os.path.dirname(KEY), exist_ok=True)
    run = subprocess.run(['powershell', '-NoProfile', '-NonInteractive', '-Command', SIGNER], input=base64.b64encode(data).decode(), capture_output=True, text=True, env={**os.environ, 'APK_KEY': KEY})
    if run.returncode:
        sys.exit(run.stderr)
    cert, public, signature = (base64.b64decode(x) for x in run.stdout.split())
    # GetPublicKey gives the bare RSA key. Android wants it wrapped with the algorithm name (SubjectPublicKeyInfo).
    algorithm = der(0x30, bytes.fromhex('06092a864886f70d0101010500'))
    return cert, der(0x30, algorithm + der(0x03, b'\0' + public)), signature


def parts(apk):
    """Splits a zip into its files, its list of files, and its end record."""
    end = apk.rfind(b'PK\x05\x06')
    size, start = struct.unpack('<II', apk[end + 12:end + 20])
    if start + size != end or struct.unpack('<H', apk[end + 20:end + 22])[0] != len(apk) - end - 22:
        sys.exit('This APK is damaged or already signed.')
    return apk[:start], apk[start:end], apk[end:]


def digest(sections):
    """The chunked SHA-256 that the signature scheme defines."""
    chunks = [s[i:i + (1 << 20)] for s in sections for i in range(0, len(s), 1 << 20)]
    each = b''.join(hashlib.sha256(b'\xa5' + struct.pack('<I', len(c)) + c).digest() for c in chunks)
    return hashlib.sha256(b'\x5a' + struct.pack('<I', len(chunks)) + each).digest()


def sign(source, target):
    with open(source, 'rb') as f:
        files, listing, end = parts(f.read())
    cert = use_key(b'x')[0]  # the certificate is part of what gets signed
    signed = sized(sized(struct.pack('<I', RSA_SHA256) + sized(digest([files, listing, end])))) + sized(sized(cert)) + sized(b'')
    _, public, signature = use_key(signed)
    signer = sized(signed) + sized(sized(struct.pack('<I', RSA_SHA256) + sized(signature))) + sized(public)
    value = struct.pack('<I', 0x7109871A) + sized(sized(signer))
    pairs = struct.pack('<Q', len(value)) + value
    size = struct.pack('<Q', len(pairs) + 24)
    block = size + pairs + size + b'APK Sig Block 42'
    end = end[:16] + struct.pack('<I', len(files) + len(block)) + end[20:]
    with open(target, 'wb') as f:
        f.write(files + block + listing + end)
    print(target, os.path.getsize(target), 'bytes')
    print('certificate SHA-256', hashlib.sha256(cert).hexdigest())


if __name__ == '__main__':
    sign(*sys.argv[1:3])
