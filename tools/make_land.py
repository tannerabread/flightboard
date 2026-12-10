#!/usr/bin/env python3
"""Convert Natural Earth 1:110m land (public domain) into web/land.json.

    curl -o ne_110m_land.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson
    python3 tools/make_land.py ne_110m_land.geojson web/land.json

Output: {"unit": 0.1, "rings": [[x0, y0, dx, dy, ...], ...]} where every ring is
delta-encoded integers in tenths of a degree (first pair absolute). Rings are
simplified (Douglas-Peucker, ~0.05 deg) and rounded to 0.1 deg. The source data
is already cut at the antimeridian, so no ring crosses +-180.
"""
import json
import math
import sys

TOLERANCE = 0.05  # degrees


def dp(points, tol):
    """Douglas-Peucker on an open polyline (iterative)."""
    n = len(points)
    if n < 3:
        return points
    keep = [False] * n
    keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = points[a]
        bx, by = points[b]
        dx, dy = bx - ax, by - ay
        norm = math.hypot(dx, dy)
        far, fi = -1.0, -1
        for i in range(a + 1, b):
            px, py = points[i]
            if norm == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                d = abs(dy * (px - ax) - dx * (py - ay)) / norm
            if d > far:
                far, fi = d, i
        if far > tol:
            keep[fi] = True
            stack.append((a, fi))
            stack.append((fi, b))
    return [p for p, k in zip(points, keep) if k]


def main(src, dst):
    with open(src) as f:
        gj = json.load(f)
    rings = []
    for feat in gj["features"]:
        geom = feat["geometry"]
        polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
        for poly in polys:
            for ring in poly:
                pts = [(p[0], p[1]) for p in ring]
                if pts[0] == pts[-1]:
                    pts = pts[:-1]
                pts = dp(pts, TOLERANCE)
                q = []
                for x, y in pts:
                    t = (round(x * 10), round(y * 10))
                    if not q or q[-1] != t:
                        q.append(t)
                if len(q) > 1 and q[0] == q[-1]:
                    q.pop()
                if len(q) < 3:
                    continue
                flat = [q[0][0], q[0][1]]
                for (x0, y0), (x1, y1) in zip(q, q[1:]):
                    flat += [x1 - x0, y1 - y0]
                rings.append(flat)
    with open(dst, "w") as f:
        json.dump({"unit": 0.1, "rings": rings}, f, separators=(",", ":"))
    print(f"{len(rings)} rings, {sum(len(r) // 2 for r in rings)} points -> {dst}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
