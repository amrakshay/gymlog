import zlib, struct, math, sys, os

BG = (0x0f, 0x76, 0x6e)
FG = (0xff, 0xff, 0xff)

def sd_rrect(px, py, x0, y0, x1, y1, r):
    """Signed distance to a rounded rectangle (negative = inside)."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    hx, hy = (x1 - x0) / 2 - r, (y1 - y0) / 2 - r
    dx, dy = abs(px - cx) - hx, abs(py - cy) - hy
    outside = math.hypot(max(dx, 0.0), max(dy, 0.0))
    inside = min(max(dx, dy), 0.0)
    return outside + inside - r

# dumbbell parts, in 0..1 icon space: (x0, y0, x1, y1, radius)
PARTS = [
    (0.300, 0.468, 0.700, 0.532, 0.016),   # bar
    (0.228, 0.372, 0.312, 0.628, 0.030),   # left inner plate
    (0.688, 0.372, 0.772, 0.628, 0.030),   # right inner plate
    (0.166, 0.420, 0.228, 0.580, 0.026),   # left outer plate
    (0.772, 0.420, 0.834, 0.580, 0.026),   # right outer plate
]

def coverage(u, v, size):
    d = min(sd_rrect(u, v, *p) for p in PARTS)
    return max(0.0, min(1.0, 0.5 - d * size))   # ~1px antialiased edge

def render(size):
    rows = []
    for y in range(size):
        row = bytearray([0])                      # filter type 0
        v = (y + 0.5) / size
        for x in range(size):
            a = coverage((x + 0.5) / size, v, size)
            row += bytes(round(BG[i] + (FG[i] - BG[i]) * a) for i in range(3))
        rows.append(bytes(row))
    return b''.join(rows)

def chunk(tag, data):
    return (struct.pack('>I', len(data)) + tag + data
            + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff))

def write_png(path, size):
    raw = render(size)
    png = (b'\x89PNG\r\n\x1a\n'
           + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
           + chunk(b'IDAT', zlib.compress(raw, 9))
           + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)
    print(f'{path}  {size}x{size}  {len(png)} bytes')

os.makedirs('icons', exist_ok=True)
for s in (180, 192, 512):
    write_png(f'icons/icon-{s}.png', s)
