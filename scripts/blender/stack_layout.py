"""Logic-board layout shared by build_stack.py (geometry) and board_texture.py (printed traces).

Units are model units, x right, y up, origin at the board centre.
"""

BOARD = (3.0, 1.92)

CPU = (-0.22, 0.08, 0.8)  # x, y, size
MEMORY = [(0.62, 0.62), (0.62, 0.22), (0.62, -0.18), (0.62, -0.58)]
MEMORY_SIZE = (0.46, 0.3)
CONTROLLERS = [(1.14, 0.42, 0.36), (1.14, -0.3, 0.3), (-0.98, -0.52, 0.28)]
INDUCTORS = [(-0.74 + i * 0.21, 0.76) for i in range(5)]
CAPACITORS = [(-0.98, 0.5), (-0.98, 0.29), (-0.98, 0.08), (-0.78, 0.5), (-0.78, 0.29)]
PORTS = [(-1.42, 0.52, 0.34), (-1.42, 0.08, 0.34), (-1.42, -0.42, 0.46)]  # x, y, width along the edge
HOLES = [(-1.36, 0.82), (1.36, 0.82), (-1.36, -0.82), (1.36, -0.82)]
FINGERS = [(-0.72 + i * 0.058, -0.9) for i in range(26)]


def small_parts():
    """Rows of surface-mount capacitors and resistors: (x, y, rotated)."""
    parts = []
    cx, cy, size = CPU
    edge = size / 2 + 0.09
    for i in range(9):
        offset = -0.36 + i * 0.09
        parts.append((cx + offset, cy - edge, True))
        if i < 7:
            parts.append((cx + offset + 0.09, cy + edge, True))
    for i in range(7):
        parts.append((cx + edge, cy - 0.27 + i * 0.09, False))
    for mx, my in MEMORY:
        for i in range(3):
            parts.append((mx - 0.12 + i * 0.12, my - 0.2, False))
    for i in range(6):
        parts.append((0.98 + i * 0.075, 0.12, True))
        parts.append((0.98 + i * 0.075, 0.03, True))
        parts.append((-0.72 + i * 0.085, -0.62, True))
        parts.append((0.0 + i * 0.085, -0.62, True))
    for i in range(5):
        parts.append((1.0 + i * 0.08, -0.6, True))
        parts.append((1.0 + i * 0.08, 0.72, True))
    return parts
