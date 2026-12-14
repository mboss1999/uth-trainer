#!/usr/bin/env python3
"""Draw the app icon (felt, two fanned cards, red diamond) as PNGs, no dependencies."""
import math, struct, zlib, pathlib, sys

FELT_IN, FELT_OUT = (27, 138, 90), (11, 82, 54)
CARD, EDGE, RED, BACK1, BACK2 = (251, 251, 248), (200, 200, 195), (210, 47, 47), (165, 38, 42), (139, 29, 34)

def rounded_rect(px, py, cx, cy, w, h, r, ang):
    c, s = math.cos(ang), math.sin(ang)
    x, y = (px - cx) * c + (py - cy) * s, -(px - cx) * s + (py - cy) * c
    qx, qy = abs(x) - w / 2 + r, abs(y) - h / 2 + r
    d = math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r
    return d, x, y

def color_at(u, v):
    # u, v in [0, 1]
    d0 = math.hypot(u - .5, v - .42) / .75
    col = tuple(a + (b - a) * min(d0, 1) for a, b in zip(FELT_IN, FELT_OUT))
    # shadow + back card
    for (cx, cy, ang, back) in ((.40, .52, -0.26, True), (.58, .50, 0.18, False)):
        d, x, y = rounded_rect(u, v, cx + .015, cy + .02, .34, .48, .04, ang)
        if d < 0: col = tuple(int(c * .7) for c in col)
        d, x, y = rounded_rect(u, v, cx, cy, .34, .48, .04, ang)
        if d < 0:
            if back:
                inner = rounded_rect(u, v, cx, cy, .28, .42, .025, ang)[0] < 0
                stripe = int((x + y) * 40) % 2 == 0
                col = (BACK1 if stripe else BACK2) if inner else CARD
            else:
                col = EDGE if d > -.006 else CARD
                if abs(x) / .085 + abs(y - .01) / .12 < 1: col = RED
                for sx, sy in ((-.11, -.17), (.11, .17)):
                    if abs(x - sx) / .03 + abs(y - sy) / .042 < 1: col = RED
    return col

def png(size, path, ss=3):
    rows = []
    for j in range(size):
        row = bytearray([0])
        for i in range(size):
            acc = [0, 0, 0]
            for a in range(ss):
                for b in range(ss):
                    c = color_at((i + (a + .5) / ss) / size, (j + (b + .5) / ss) / size)
                    acc = [p + q for p, q in zip(acc, c)]
            row += bytes(int(p / ss / ss) for p in acc)
        rows.append(bytes(row))
    raw = zlib.compress(b''.join(rows), 9)
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + chunk(b'IDAT', raw) + chunk(b'IEND', b'')
    pathlib.Path(path).write_bytes(data)

out = pathlib.Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
for n, name in ((512, 'icon-512.png'), (192, 'icon-192.png'), (180, 'apple-touch-icon.png')):
    png(n, out / name, 2 if n == 512 else 3)
    print(name)
