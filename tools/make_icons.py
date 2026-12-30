"""Draws the app icons with the standard library only. Usage: python tools/make_icons.py"""
import os
import struct
import zlib

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'app', 'icons')
DEEP, SHALLOW, WHITE = (11, 74, 69), (127, 196, 204), (255, 255, 255)

SVG = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#7fc4cc" d="M0 0h100v100H0z"/><path fill="#0b4a45" d="M0 34h100v66H0z"/><ellipse cx="45" cy="60" rx="24" ry="13" fill="#fff"/><path d="M62 60 80 48V72Z" fill="#fff"/><circle cx="32" cy="57" r="2.4" fill="#0b4a45"/></svg>
'''


def colour(x, y):
    """Colour at a point on a 100 x 100 grid. The fish stays inside the maskable safe area."""
    if (x - 32) ** 2 + (y - 57) ** 2 <= 2.4 ** 2:
        return DEEP
    if ((x - 45) / 24) ** 2 + ((y - 60) / 13) ** 2 <= 1:
        return WHITE
    if 62 <= x <= 80 and abs(y - 60) <= (x - 62) * 12 / 18:
        return WHITE
    return SHALLOW if y < 34 else DEEP


def png(size, sub=3):
    rows = bytearray()
    for j in range(size):
        rows.append(0)
        for i in range(size):
            pts = [colour((i + (a + .5) / sub) * 100 / size, (j + (b + .5) / sub) * 100 / size) for a in range(sub) for b in range(sub)]
            rows.extend(sum(p[c] for p in pts) // len(pts) for c in range(3))
    chunk = lambda kind, data: struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(rows), 9)) + chunk(b'IEND', b'')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'icon.svg'), 'w', encoding='utf-8') as f:
        f.write(SVG)
    for size in (192, 512):
        with open(os.path.join(OUT, f'icon-{size}.png'), 'wb') as f:
            f.write(png(size))
        print('icon', size)
