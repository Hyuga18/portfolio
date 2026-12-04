#!/usr/bin/env python3
"""
Headless Blender 5.x script that builds sculptural Stack layer models and
exports clean, uncompressed binary glTF 2.0 (.glb) assets for Three.js / R3F.

Usage:
  /Applications/Blender.app/Contents/MacOS/Blender \
    --background --factory-startup --python scripts/blender/build_stack.py -- \
    --layer all --out-dir public/models [--save-blend /tmp/stack.blend]
"""

from __future__ import annotations

import argparse
import math
import os
import sys
from typing import Iterable, Sequence

import bmesh
import bpy
from mathutils import Matrix, Vector

RADIAL_SEGMENTS = 48
INNER_SEGMENTS = 32
SPACER_SEGMENTS = 16
PORT_SEGMENTS = 24
HARD_EDGE_ANGLE_DEG = 32.0

# Blender Z-up -> Three.js Y-up mapping (export_yup=True):
#   X_three = X_blender, Y_three = Z_blender, Z_three = -Y_blender
Point2D = tuple[float, float]
Point3D = tuple[float, float, float]


def parse_args(argv: Sequence[str]) -> argparse.Namespace:
    if "--" in argv:
        cli_args = list(argv[argv.index("--") + 1 :])
    else:
        cli_args = []

    parser = argparse.ArgumentParser(description="Build Portfolio Stack GLB models")
    parser.add_argument(
        "--layer",
        choices=("data", "api", "interface", "all"),
        default="all",
        help="Which layer(s) to generate and export",
    )
    parser.add_argument(
        "--out-dir",
        default="public/models",
        help="Output directory for exported .glb files",
    )
    parser.add_argument(
        "--save-blend",
        default="",
        help="Optional path to save the generated .blend file for Blender GUI inspection",
    )
    return parser.parse_args(cli_args)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def sample_rounded_rect_ring(
    width: float,
    depth: float,
    radius: float,
    *,
    corner_segments: int = 8,
    edge_subdivisions: int = 3,
    center_xy: Point2D = (0.0, 0.0),
) -> list[Point2D]:
    """
    Generate a strictly CCW 2D ring around a rounded rectangle with evenly
    distributed edge midpoints so it lofts cleanly to inner rectangles or circles.

    With defaults (corner_segments=8, edge_subdivisions=3):
      4 corners * (8 + 1) + 4 straight edges * 3 = 48 points.
    """
    cx, cy = center_xy
    hw = width / 2.0
    hd = depth / 2.0
    r = max(1e-4, min(radius, hw - 1e-4, hd - 1e-4))

    corners = [
        (hw - r, hd - r, 0.0, math.pi * 0.5),
        (-hw + r, hd - r, math.pi * 0.5, math.pi),
        (-hw + r, -hd + r, math.pi, math.pi * 1.5),
        (hw - r, -hd + r, math.pi * 1.5, math.pi * 2.0),
    ]

    ring: list[Point2D] = []
    for idx, (ox, oy, a0, a1) in enumerate(corners):
        for s in range(corner_segments + 1):
            t = s / corner_segments
            ang = a0 + (a1 - a0) * t
            ring.append((cx + ox + r * math.cos(ang), cy + oy + r * math.sin(ang)))

        # Add evenly spaced intermediate points along the straight segment to the next corner
        nx, ny, na0, _ = corners[(idx + 1) % 4]
        p_end = (cx + ox + r * math.cos(a1), cy + oy + r * math.sin(a1))
        p_next = (cx + nx + r * math.cos(na0), cy + ny + r * math.sin(na0))
        for e in range(1, edge_subdivisions + 1):
            frac = e / (edge_subdivisions + 1)
            px = p_end[0] + (p_next[0] - p_end[0]) * frac
            py = p_end[1] + (p_next[1] - p_end[1]) * frac
            ring.append((px, py))

    return ring


def sample_aligned_circle_ring(
    reference_ring: Sequence[Point2D],
    radius: float,
    *,
    center_xy: Point2D = (0.0, 0.0),
) -> list[Point2D]:
    """
    Generate a circle ring with 1:1 polar-angle alignment to `reference_ring`
    so bridging from a rounded rectangle to an inner circular bay has zero twist.
    """
    cx, cy = center_xy
    out: list[Point2D] = []
    for px, py in reference_ring:
        ang = math.atan2(py - cy, px - cx)
        out.append((cx + radius * math.cos(ang), cy + radius * math.sin(ang)))
    return out


def add_lofted_rings(
    bm: bmesh.types.BMesh,
    rings: Sequence[Point3D | Sequence[Point3D]],
    *,
    closed_loop: bool = False,
) -> None:
    """
    Connect a sequence of equal-length 3D rings (or single pole points at either
    end) into clean quads/tris inside `bm`.
    """
    bm_rings: list[bmesh.types.BMVert | list[bmesh.types.BMVert]] = []
    for entry in rings:
        if (
            isinstance(entry, tuple)
            and len(entry) == 3
            and isinstance(entry[0], (int, float))
        ):
            bm_rings.append(bm.verts.new(entry))
        else:
            bm_rings.append([bm.verts.new(p) for p in entry])

    pair_count = len(bm_rings) if closed_loop else len(bm_rings) - 1
    for idx in range(pair_count):
        a = bm_rings[idx]
        b = bm_rings[(idx + 1) % len(bm_rings)]

        if isinstance(a, bmesh.types.BMVert) and isinstance(b, bmesh.types.BMVert):
            continue

        if isinstance(a, bmesh.types.BMVert) and isinstance(b, list):
            n = len(b)
            for i in range(n):
                bm.faces.new((a, b[i], b[(i + 1) % n]))
        elif isinstance(a, list) and isinstance(b, bmesh.types.BMVert):
            n = len(a)
            for i in range(n):
                bm.faces.new((a[i], a[(i + 1) % n], b))
        elif isinstance(a, list) and isinstance(b, list):
            n = len(a)
            if len(b) != n:
                raise ValueError(f"Ring length mismatch: {n} vs {len(b)}")
            for i in range(n):
                nxt = (i + 1) % n
                bm.faces.new((a[i], a[nxt], b[nxt], b[i]))


def lift_ring(ring_2d: Sequence[Point2D], z: float) -> list[Point3D]:
    return [(x, y, z) for x, y in ring_2d]


def add_revolved_profile(
    bm: bmesh.types.BMesh,
    profile: Sequence[tuple[float, float]],
    *,
    segments: int = RADIAL_SEGMENTS,
    z_offset: float = 0.0,
    center_xy: Point2D = (0.0, 0.0),
    closed_loop: bool = False,
    axis_matrix: Matrix | None = None,
) -> None:
    """
    Revolve a 2D (radius, z) profile around local +Z, optionally transformed
    by `axis_matrix` (for cardinal horizontal ports).
    """
    cx, cy = center_xy
    eps = 1e-6
    rings: list[Point3D | list[Point3D]] = []

    def xform(pt: Point3D) -> Point3D:
        if axis_matrix is None:
            return pt
        v = axis_matrix @ Vector(pt)
        return (v.x, v.y, v.z)

    for r, z in profile:
        z_local = z + z_offset
        if not closed_loop and r <= eps:
            rings.append(xform((cx, cy, z_local)))
        else:
            ring_pts: list[Point3D] = []
            for i in range(segments):
                theta = (2.0 * math.pi * i) / segments
                x = cx + r * math.cos(theta)
                y = cy + r * math.sin(theta)
                ring_pts.append(xform((x, y, z_local)))
            rings.append(ring_pts)

    add_lofted_rings(bm, rings, closed_loop=closed_loop)


def add_rounded_slab(
    bm: bmesh.types.BMesh,
    width: float,
    depth: float,
    height: float,
    corner_radius: float,
    *,
    location: Point3D = (0.0, 0.0, 0.0),
    bevel: float = 0.014,
    corner_segments: int = 6,
    edge_subdivisions: int = 2,
) -> None:
    """Create a watertight 2-step chamfered rounded-rectangle slab inside `bm`."""
    cx, cy, cz = location
    hh = height / 2.0
    b = min(bevel, hh * 0.4, width * 0.15, depth * 0.15)
    b1 = b * 0.45

    def r_ring(inset: float, z_rel: float) -> list[Point3D]:
        pts = sample_rounded_rect_ring(
            width - inset * 2.0,
            depth - inset * 2.0,
            max(0.01, corner_radius - inset),
            corner_segments=corner_segments,
            edge_subdivisions=edge_subdivisions,
            center_xy=(cx, cy),
        )
        return lift_ring(pts, cz + z_rel)

    rings: list[Point3D | list[Point3D]] = [
        (cx, cy, cz - hh),
        r_ring(b, -hh),
        r_ring(b1, -hh + b1),
        r_ring(0.0, -hh + b),
        r_ring(0.0, hh - b),
        r_ring(b1, hh - b1),
        r_ring(b, hh),
        (cx, cy, cz + hh),
    ]
    add_lofted_rings(bm, rings, closed_loop=False)


def add_rounded_frame_band(
    bm: bmesh.types.BMesh,
    outer_w: float,
    outer_d: float,
    outer_r: float,
    wall_thickness: float,
    height: float,
    *,
    z_center: float = 0.0,
    bevel: float = 0.004,
    corner_segments: int = 8,
    edge_subdivisions: int = 3,
    center_xy: Point2D = (0.0, 0.0),
) -> None:
    """Create a closed rectangular ring/belt (e.g., waist inlay or bezel frame)."""
    hh = height / 2.0
    b = min(bevel, hh * 0.4, wall_thickness * 0.35)
    inner_w = outer_w - wall_thickness * 2.0
    inner_d = outer_d - wall_thickness * 2.0
    inner_r = max(0.01, outer_r - wall_thickness)

    def ring_at(w: float, d: float, r: float, z: float) -> list[Point3D]:
        pts = sample_rounded_rect_ring(
            w,
            d,
            r,
            corner_segments=corner_segments,
            edge_subdivisions=edge_subdivisions,
            center_xy=center_xy,
        )
        return lift_ring(pts, z_center + z)

    rings = [
        ring_at(inner_w, inner_d, inner_r, -hh),
        ring_at(outer_w - b * 2.0, outer_d - b * 2.0, max(0.01, outer_r - b), -hh),
        ring_at(outer_w, outer_d, outer_r, -hh + b),
        ring_at(outer_w, outer_d, outer_r, hh - b),
        ring_at(outer_w - b * 2.0, outer_d - b * 2.0, max(0.01, outer_r - b), hh),
        ring_at(inner_w, inner_d, inner_r, hh),
    ]
    add_lofted_rings(bm, rings, closed_loop=True)


def add_beveled_box(
    bm: bmesh.types.BMesh,
    size: tuple[float, float, float],
    *,
    location: Point3D = (0.0, 0.0, 0.0),
    rot_z: float = 0.0,
    bevel: float = 0.008,
) -> None:
    """Create a cleanly beveled rectangular prism directly inside `bm`."""
    sx, sy, sz = size
    temp = bmesh.new()
    bmesh.ops.create_cube(temp, size=1.0)
    bmesh.ops.scale(temp, vec=(sx, sy, sz), verts=temp.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(
            temp,
            geom=list(temp.edges),
            offset=bevel,
            offset_type="OFFSET",
            segments=2,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )
    xform = Matrix.Translation(Vector(location)) @ Matrix.Rotation(rot_z, 4, "Z")
    bmesh.ops.transform(temp, matrix=xform, verts=temp.verts)

    vert_map = {v: bm.verts.new(v.co) for v in temp.verts}
    for face in temp.faces:
        bm.faces.new([vert_map[v] for v in face.verts])
    temp.free()


def finalize_bmesh_to_object(
    bm: bmesh.types.BMesh,
    name: str,
    collection: bpy.types.Collection,
    *,
    hard_angle_deg: float = HARD_EDGE_ANGLE_DEG,
) -> bpy.types.Object:
    """
    Weld tiny seams, fix outward normals, split sharp architectural creases for
    artifact-free smooth shading on curved surfaces, and link into `collection`.
    """
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    for face in bm.faces:
        face.smooth = True

    threshold = math.radians(hard_angle_deg)
    sharp_edges = [
        edge
        for edge in bm.edges
        if len(edge.link_faces) == 2
        and edge.calc_face_angle(0.0) > threshold
    ]
    if sharp_edges:
        bmesh.ops.split_edges(bm, edges=sharp_edges)

    bmesh.ops.triangulate(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return obj


# ----------------------------------------------------------------------
# Layer 2 (Bottom): Data — 3 sculpted platters, spindle, spacers, inlays
# ----------------------------------------------------------------------
def build_data_layer() -> list[bpy.types.Object]:
    collection = bpy.data.collections.new("Layer_Data")
    bpy.context.scene.collection.children.link(collection)

    platter_z_offsets = (-0.22, 0.0, 0.22)
    outer_r = 1.15
    half_h = 0.068

    bm_body = bmesh.new()
    for idx, z_off in enumerate(platter_z_offsets):
        is_top = idx == len(platter_z_offsets) - 1
        profile: list[tuple[float, float]] = [
            (0.0, -half_h),
            (0.42, -half_h),
            (0.44, -half_h + 0.008),
            (1.02, -half_h + 0.008),
            (1.045, -half_h),
            (1.108, -half_h),
            (1.136, -half_h + 0.012),
            (outer_r, -half_h + 0.028),
            (outer_r, -0.015),
            (1.142, -0.015),
            (1.110, -0.013),
            (1.110, 0.013),
            (1.142, 0.015),
            (outer_r, 0.015),
            (outer_r, half_h - 0.028),
            (1.136, half_h - 0.012),
            (1.108, half_h),
            (1.025, half_h),
        ]

        if is_top:
            dish_z = half_h - 0.016
            ridge_z = dish_z + 0.007
            profile.extend(
                [
                    (1.005, dish_z),
                    (0.885, dish_z),
                    (0.875, ridge_z),
                    (0.845, ridge_z),
                    (0.835, dish_z),
                    (0.665, dish_z),
                    (0.655, ridge_z),
                    (0.625, ridge_z),
                    (0.615, dish_z),
                    (0.415, dish_z),
                    (0.400, half_h - 0.006),
                    (0.0, half_h - 0.006),
                ]
            )
        else:
            deck_z = half_h - 0.010
            profile.extend(
                [
                    (1.005, deck_z),
                    (0.415, deck_z),
                    (0.400, half_h - 0.004),
                    (0.0, half_h - 0.004),
                ]
            )

        add_revolved_profile(
            bm_body,
            profile,
            segments=RADIAL_SEGMENTS,
            z_offset=z_off,
            closed_loop=False,
        )

    body_obj = finalize_bmesh_to_object(bm_body, "data_body", collection)

    bm_inset = bmesh.new()
    spindle_profile: list[tuple[float, float]] = [
        (0.0, -0.288),
        (0.30, -0.288),
        (0.34, -0.282),
        (0.36, -0.270),
        (0.36, 0.278),
        (0.33, 0.288),
        (0.285, 0.292),
        (0.270, 0.304),
        (0.145, 0.304),
        (0.130, 0.290),
        (0.0, 0.290),
    ]
    add_revolved_profile(
        bm_inset,
        spindle_profile,
        segments=INNER_SEGMENTS,
        z_offset=0.0,
        closed_loop=False,
    )

    for gap_z in (-0.11, 0.11):
        collar_profile = [
            (0.355, -0.044),
            (0.435, -0.044),
            (0.445, -0.036),
            (0.410, -0.022),
            (0.410, 0.022),
            (0.445, 0.036),
            (0.435, 0.044),
            (0.355, 0.044),
        ]
        add_revolved_profile(
            bm_inset,
            collar_profile,
            segments=INNER_SEGMENTS,
            z_offset=gap_z,
            closed_loop=True,
        )

    spacer_r = 0.80
    spacer_angles = [math.radians(a) for a in (45.0, 135.0, 225.0, 315.0)]
    spacer_profile = [
        (0.0, -0.052),
        (0.064, -0.052),
        (0.064, -0.036),
        (0.048, -0.028),
        (0.048, 0.028),
        (0.064, 0.036),
        (0.064, 0.052),
        (0.0, 0.052),
    ]
    for gap_z in (-0.11, 0.11):
        for theta in spacer_angles:
            add_revolved_profile(
                bm_inset,
                spacer_profile,
                segments=SPACER_SEGMENTS,
                z_offset=gap_z,
                center_xy=(spacer_r * math.cos(theta), spacer_r * math.sin(theta)),
                closed_loop=False,
            )

    top_dish_z = platter_z_offsets[-1] + half_h - 0.016
    for theta in spacer_angles:
        add_beveled_box(
            bm_inset,
            size=(0.095, 0.032, 0.016),
            location=(0.945 * math.cos(theta), 0.945 * math.sin(theta), top_dish_z + 0.008),
            rot_z=theta,
            bevel=0.003,
        )

    inset_obj = finalize_bmesh_to_object(bm_inset, "data_inset", collection)

    bm_accent = bmesh.new()
    for z_off in platter_z_offsets:
        ring_profile = [
            (1.113, -0.011),
            (1.143, -0.011),
            (1.147, -0.007),
            (1.147, 0.007),
            (1.143, 0.011),
            (1.113, 0.011),
        ]
        add_revolved_profile(
            bm_accent,
            ring_profile,
            segments=RADIAL_SEGMENTS,
            z_offset=z_off,
            closed_loop=True,
        )

    top_collar_z = platter_z_offsets[-1] + half_h - 0.006
    spindle_ring_profile = [
        (0.362, -0.006),
        (0.396, -0.006),
        (0.400, -0.002),
        (0.400, 0.007),
        (0.394, 0.011),
        (0.366, 0.011),
        (0.362, 0.007),
    ]
    add_revolved_profile(
        bm_accent,
        spindle_ring_profile,
        segments=INNER_SEGMENTS,
        z_offset=top_collar_z,
        closed_loop=True,
    )

    accent_obj = finalize_bmesh_to_object(bm_accent, "data_accent", collection)
    return [body_obj, inset_obj, accent_obj]


# ----------------------------------------------------------------------
# Layer 1 (Middle): API — machined chassis, sunken telemetry bay & ports
# ----------------------------------------------------------------------
def build_api_layer() -> list[bpy.types.Object]:
    """
    Build Layer 1 (API — middle) in Blender Z-up coordinates.

    Envelope matches spec (2.30 x 2.30 x 0.30 rounded chassis, 4 flanged
    cardinal I/O sockets extending to +/-1.34, central telemetry ring bay).
    """
    collection = bpy.data.collections.new("Layer_API")
    bpy.context.scene.collection.children.link(collection)

    w = 2.30
    corner_r = 0.24
    hh = 0.15  # 0.30 thick chassis

    # ------------------------------------------------------------------
    # 1. api_body: watertight rounded-square chassis with waist groove &
    #    zero-boolean sunken circular telemetry bay + 4 port mounting bosses
    # ------------------------------------------------------------------
    bm_body = bmesh.new()

    outer_ref = sample_rounded_rect_ring(w, w, corner_r)

    def rect_ring(inset: float, z: float) -> list[Point3D]:
        pts = sample_rounded_rect_ring(
            w - inset * 2.0,
            w - inset * 2.0,
            max(0.02, corner_r - inset),
        )
        return lift_ring(pts, z)

    def well_ring(r: float, z: float) -> list[Point3D]:
        pts = sample_aligned_circle_ring(outer_ref, r)
        return lift_ring(pts, z)

    chassis_rings: list[Point3D | list[Point3D]] = [
        # Underside subtle recess
        (0.0, 0.0, -hh + 0.014),
        well_ring(0.76, -hh + 0.014),
        well_ring(0.79, -hh),
        # Lower 2-step machined chamfer
        rect_ring(0.052, -hh),
        rect_ring(0.018, -hh + 0.016),
        rect_ring(0.0, -hh + 0.042),
        # Lower sidewall into continuous waist groove
        rect_ring(0.0, -0.022),
        rect_ring(0.008, -0.022),
        rect_ring(0.040, -0.018),
        rect_ring(0.040, 0.018),
        rect_ring(0.008, 0.022),
        rect_ring(0.0, 0.022),
        # Upper sidewall & 2-step machined top chamfer
        rect_ring(0.0, hh - 0.042),
        rect_ring(0.018, hh - 0.016),
        rect_ring(0.052, hh),
        # Top deck transitioning radially into the sunken circular telemetry well
        well_ring(0.78, hh),
        well_ring(0.75, hh - 0.012),
        well_ring(0.72, hh - 0.048),
        well_ring(0.32, hh - 0.048),
        (0.0, 0.0, hh - 0.048),
    ]
    add_lofted_rings(bm_body, chassis_rings, closed_loop=False)

    # 4 cardinal port mounting collars seated flush on the chassis flanks
    port_axes = [
        Matrix.Rotation(math.pi / 2.0, 4, "Y"),   # +X
        Matrix.Rotation(-math.pi / 2.0, 4, "Y"),  # -X
        Matrix.Rotation(-math.pi / 2.0, 4, "X"),  # +Y
        Matrix.Rotation(math.pi / 2.0, 4, "X"),   # -Y
    ]
    boss_profile = [
        (0.0, 1.08),
        (0.142, 1.08),
        (0.142, 1.152),
        (0.128, 1.168),
        (0.112, 1.168),
        (0.112, 1.135),
        (0.0, 1.135),
    ]
    for mat in port_axes:
        add_revolved_profile(
            bm_body,
            boss_profile,
            segments=PORT_SEGMENTS,
            closed_loop=False,
            axis_matrix=mat,
        )

    body_obj = finalize_bmesh_to_object(bm_body, "api_body", collection)

    # ------------------------------------------------------------------
    # 2. api_inset: central core, machined telemetry ring, 4 collared I/O
    #    connector sockets with recessed bores & center pins, corner pads
    # ------------------------------------------------------------------
    bm_inset = bmesh.new()

    well_floor_z = hh - 0.048  # 0.102

    # Central API hub core inside the sunken circular well
    core_profile = [
        (0.0, well_floor_z - 0.010),
        (0.335, well_floor_z - 0.010),
        (0.335, well_floor_z + 0.048),
        (0.305, well_floor_z + 0.072),
        (0.245, well_floor_z + 0.076),
        (0.230, well_floor_z + 0.090),
        (0.145, well_floor_z + 0.090),
        (0.130, well_floor_z + 0.068),
        (0.0, well_floor_z + 0.068),
    ]
    add_revolved_profile(
        bm_inset,
        core_profile,
        segments=INNER_SEGMENTS,
        closed_loop=False,
    )

    # Machined outer telemetry ring (replaces plain stand-in TorusGeometry)
    telemetry_ring_profile = [
        (0.545, well_floor_z - 0.004),
        (0.650, well_floor_z - 0.004),
        (0.665, well_floor_z + 0.018),
        (0.665, well_floor_z + 0.070),
        (0.635, well_floor_z + 0.096),
        (0.568, well_floor_z + 0.096),
        (0.535, well_floor_z + 0.070),
        (0.535, well_floor_z + 0.018),
    ]
    add_revolved_profile(
        bm_inset,
        telemetry_ring_profile,
        segments=RADIAL_SEGMENTS,
        closed_loop=True,
    )

    # 4 internal bus bridge spokes inside the telemetry bay
    for deg in (0.0, 90.0, 180.0, 270.0):
        theta = math.radians(deg)
        r_mid = 0.525
        add_beveled_box(
            bm_inset,
            size=(0.39, 0.056, 0.030),
            location=(r_mid * math.cos(theta), r_mid * math.sin(theta), well_floor_z + 0.015),
            rot_z=theta,
            bevel=0.004,
        )

    # 4 sculpted flanged I/O connector sockets (hollow recessed bore + center contact pin)
    socket_profile = [
        (0.0, 1.12),
        (0.114, 1.12),
        (0.114, 1.210),
        (0.098, 1.218),
        (0.098, 1.252),
        (0.112, 1.262),
        (0.112, 1.325),
        (0.098, 1.345),
        (0.072, 1.345),
        (0.064, 1.335),
        # Recessed inner socket cavity with precision center pin
        (0.064, 1.272),
        (0.028, 1.272),
        (0.028, 1.320),
        (0.020, 1.328),
        (0.0, 1.328),
    ]
    for mat in port_axes:
        add_revolved_profile(
            bm_inset,
            socket_profile,
            segments=PORT_SEGMENTS,
            closed_loop=False,
            axis_matrix=mat,
        )

    # 4 subtle machined corner alignment pads on the top deck
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            add_beveled_box(
                bm_inset,
                size=(0.14, 0.14, 0.016),
                location=(sx * 0.82, sy * 0.82, hh + 0.006),
                rot_z=0.0,
                bevel=0.004,
            )

    inset_obj = finalize_bmesh_to_object(bm_inset, "api_inset", collection)

    # ------------------------------------------------------------------
    # 3. api_accent: perimeter waist belt, inner telemetry glow ring,
    #    4 port collar rings, and 4 cardinal top bus trace inlays
    # ------------------------------------------------------------------
    bm_accent = bmesh.new()

    # Continuous rounded-square perimeter waist inlay nestled in the groove
    add_rounded_frame_band(
        bm_accent,
        outer_w=w - 0.008,
        outer_d=w - 0.008,
        outer_r=corner_r - 0.004,
        wall_thickness=0.034,
        height=0.028,
        z_center=0.0,
        bevel=0.004,
    )

    # Concentric glowing telemetry ring between core and outer bearing ring
    core_accent_profile = [
        (0.415, well_floor_z + 0.004),
        (0.470, well_floor_z + 0.004),
        (0.476, well_floor_z + 0.010),
        (0.476, well_floor_z + 0.044),
        (0.468, well_floor_z + 0.052),
        (0.422, well_floor_z + 0.052),
        (0.415, well_floor_z + 0.044),
    ]
    add_revolved_profile(
        bm_accent,
        core_accent_profile,
        segments=RADIAL_SEGMENTS,
        closed_loop=True,
    )

    # 4 cardinal glowing collar bands seated in the neck groove of each I/O port
    port_accent_profile = [
        (0.099, 1.220),
        (0.114, 1.220),
        (0.117, 1.225),
        (0.117, 1.245),
        (0.114, 1.250),
        (0.099, 1.250),
    ]
    for mat in port_axes:
        add_revolved_profile(
            bm_accent,
            port_accent_profile,
            segments=PORT_SEGMENTS,
            closed_loop=True,
            axis_matrix=mat,
        )

    # 4 slender top bus trace channels linking the circular bay to the 4 cardinal edges
    for deg in (0.0, 90.0, 180.0, 270.0):
        theta = math.radians(deg)
        r_mid = 0.915
        add_beveled_box(
            bm_accent,
            size=(0.31, 0.026, 0.012),
            location=(r_mid * math.cos(theta), r_mid * math.sin(theta), hh + 0.004),
            rot_z=theta,
            bevel=0.002,
        )

    accent_obj = finalize_bmesh_to_object(bm_accent, "api_accent", collection)
    return [body_obj, inset_obj, accent_obj]


# ----------------------------------------------------------------------
# Layer 0 (Top): Interface — chamfered bezel frame & floating bento panes
# ----------------------------------------------------------------------
def build_interface_layer() -> list[bpy.types.Object]:
    """
    Build Layer 0 (Interface — top) in Blender Z-up coordinates.

    Envelope matches spec (2.60 x 2.60 x 0.16 thin rounded bezel plate +
    3 stepped architectural bento glass panes: sidebar, main, detail).
    Note Y_blender = -Z_three so main sits back-right and detail front-right.
    """
    collection = bpy.data.collections.new("Layer_Interface")
    bpy.context.scene.collection.children.link(collection)

    w = 2.60
    corner_r = 0.24
    hh = 0.08  # 0.16 thick frame
    tray_w = 2.28
    tray_r = 0.14
    tray_floor_z = hh - 0.026  # 0.054

    # Three bento panes matching the spec layout (Blender Y = -Three.js Z)
    panes = [
        # (name, width, depth, height, x, y_blender)
        ("sidebar", 0.62, 2.02, 0.068, -0.74, 0.0),
        ("main", 1.34, 1.18, 0.068, 0.36, 0.42),
        ("detail", 1.34, 0.68, 0.068, 0.36, -0.67),
    ]

    # ------------------------------------------------------------------
    # 1. interface_body: chamfered display frame with sunken viewport tray
    #    + 3 floating stepped glass bento panes
    # ------------------------------------------------------------------
    bm_body = bmesh.new()

    def outer_ring(inset: float, z: float) -> list[Point3D]:
        pts = sample_rounded_rect_ring(
            w - inset * 2.0,
            w - inset * 2.0,
            max(0.02, corner_r - inset),
        )
        return lift_ring(pts, z)

    def tray_ring(expand: float, z: float) -> list[Point3D]:
        pts = sample_rounded_rect_ring(
            tray_w + expand * 2.0,
            tray_w + expand * 2.0,
            max(0.02, tray_r + expand),
        )
        return lift_ring(pts, z)

    frame_rings: list[Point3D | list[Point3D]] = [
        # Underside clean bevel
        (0.0, 0.0, -hh + 0.008),
        tray_ring(-0.04, -hh + 0.008),
        tray_ring(0.0, -hh),
        # Lower 2-step machined chamfer
        outer_ring(0.040, -hh),
        outer_ring(0.015, -hh + 0.011),
        outer_ring(0.0, -hh + 0.028),
        # Delicate thin waist channel matching Data & API
        outer_ring(0.0, -0.012),
        outer_ring(0.006, -0.012),
        outer_ring(0.030, -0.010),
        outer_ring(0.030, 0.010),
        outer_ring(0.006, 0.012),
        outer_ring(0.0, 0.012),
        # Upper 2-step machined bezel chamfer
        outer_ring(0.0, hh - 0.028),
        outer_ring(0.015, hh - 0.011),
        outer_ring(0.040, hh),
        # Sunken viewport tray bezel lip and floor
        tray_ring(0.022, hh),
        tray_ring(0.006, hh - 0.008),
        tray_ring(0.0, tray_floor_z),
        (0.0, 0.0, tray_floor_z),
    ]
    add_lofted_rings(bm_body, frame_rings, closed_loop=False)

    # 3 stepped frosted-glass bento panes floating gently above recessed plinths
    pane_float_gap = 0.020
    for _name, pw, pd, ph, px, py in panes:
        pane_center_z = tray_floor_z + pane_float_gap + ph / 2.0
        add_rounded_slab(
            bm_body,
            width=pw,
            depth=pd,
            height=ph,
            corner_radius=0.085,
            location=(px, py, pane_center_z),
            bevel=0.014,
            corner_segments=6,
            edge_subdivisions=2,
        )

    body_obj = finalize_bmesh_to_object(bm_body, "interface_body", collection)

    # ------------------------------------------------------------------
    # 2. interface_inset: recessed shadow-gap plinths beneath each pane,
    #    subtle tactile machined viewport bars, and 4 corner bezel pins
    # ------------------------------------------------------------------
    bm_inset = bmesh.new()

    plinth_h = pane_float_gap + 0.008
    for _name, pw, pd, _ph, px, py in panes:
        add_rounded_slab(
            bm_inset,
            width=pw - 0.10,
            depth=pd - 0.10,
            height=plinth_h,
            corner_radius=0.055,
            location=(px, py, tray_floor_z + plinth_h / 2.0 - 0.004),
            bevel=0.004,
            corner_segments=5,
            edge_subdivisions=1,
        )

    # Subtle abstract machined layout bars recessed cleanly atop sidebar & main panes
    pane_top_z = tray_floor_z + pane_float_gap + 0.068
    # Sidebar: 3 quiet horizontal machined rhythm bars
    for bar_y in (0.64, 0.44, 0.24):
        add_beveled_box(
            bm_inset,
            size=(0.36, 0.044, 0.010),
            location=(-0.74, bar_y, pane_top_z + 0.004),
            bevel=0.002,
        )
    # Main pane: clean header bar rail along its top edge
    add_beveled_box(
        bm_inset,
        size=(0.82, 0.048, 0.010),
        location=(0.18, 0.80, pane_top_z + 0.004),
        bevel=0.002,
    )

    # 4 precision corner bezel pins
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            add_revolved_profile(
                bm_inset,
                [
                    (0.0, hh - 0.004),
                    (0.024, hh - 0.004),
                    (0.024, hh + 0.005),
                    (0.018, hh + 0.008),
                    (0.0, hh + 0.008),
                ],
                segments=SPACER_SEGMENTS,
                center_xy=(sx * 1.158, sy * 1.158),
                closed_loop=False,
            )

    inset_obj = finalize_bmesh_to_object(bm_inset, "interface_inset", collection)

    # ------------------------------------------------------------------
    # 3. interface_accent: perimeter waist belt, inner viewport bezel trim,
    #    and subtle active-pane undercut light guide under `main`
    # ------------------------------------------------------------------
    bm_accent = bmesh.new()

    # Thin continuous rounded-square perimeter waist belt
    add_rounded_frame_band(
        bm_accent,
        outer_w=w - 0.008,
        outer_d=w - 0.008,
        outer_r=corner_r - 0.004,
        wall_thickness=0.026,
        height=0.016,
        z_center=0.0,
        bevel=0.003,
    )

    # Crisp recessed inner bezel accent frame lining the sunken viewport tray
    add_rounded_frame_band(
        bm_accent,
        outer_w=tray_w + 0.002,
        outer_d=tray_w + 0.002,
        outer_r=tray_r + 0.001,
        wall_thickness=0.018,
        height=0.014,
        z_center=tray_floor_z + 0.009,
        bevel=0.002,
    )

    # Subtle glowing undercut collar framing the active `main` bento pane
    add_rounded_frame_band(
        bm_accent,
        outer_w=1.34 - 0.04,
        outer_d=1.18 - 0.04,
        outer_r=0.070,
        wall_thickness=0.022,
        height=0.012,
        z_center=tray_floor_z + 0.011,
        bevel=0.002,
        corner_segments=6,
        edge_subdivisions=2,
        center_xy=(0.36, 0.42),
    )

    accent_obj = finalize_bmesh_to_object(bm_accent, "interface_accent", collection)
    return [body_obj, inset_obj, accent_obj]


def export_objects_to_glb(
    objects: Iterable[bpy.types.Object],
    filepath: str,
) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(filepath)), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj_list = list(objects)
    for obj in obj_list:
        obj.select_set(True)
    if obj_list:
        bpy.context.view_layer.objects.active = obj_list[0]

    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=False,
        export_materials="NONE",
        export_draco_mesh_compression_enable=False,
    )


def print_mesh_stats(objects: Sequence[bpy.types.Object], filepath: str) -> None:
    total_verts = 0
    total_tris = 0
    min_co = Vector((float("inf"), float("inf"), float("inf")))
    max_co = Vector((float("-inf"), float("-inf"), float("-inf")))

    for obj in objects:
        mesh = obj.data
        verts = len(mesh.vertices)
        tris = len(mesh.polygons)
        total_verts += verts
        total_tris += tris
        for corner in obj.bound_box:
            w = obj.matrix_world @ Vector(corner)
            min_co.x = min(min_co.x, w.x)
            min_co.y = min(min_co.y, w.y)
            min_co.z = min(min_co.z, w.z)
            max_co.x = max(max_co.x, w.x)
            max_co.y = max(max_co.y, w.y)
            max_co.z = max(max_co.z, w.z)
        print(f"  mesh {obj.name}: {verts} verts, {tris} tris")

    size = max_co - min_co
    file_bytes = os.path.getsize(filepath) if os.path.exists(filepath) else 0
    print(
        f"Exported {filepath}: {file_bytes:,} bytes ({file_bytes / 1024:.1f} KB) | "
        f"total {total_verts} verts, {total_tris} tris | "
        f"Blender Z-up bounds: ({size.x:.3f}, {size.y:.3f}, {size.z:.3f})"
    )


def main() -> None:
    args = parse_args(sys.argv)
    clear_scene()

    builders = {
        "data": (build_data_layer, "stack-data.glb"),
        "api": (build_api_layer, "stack-api.glb"),
        "interface": (build_interface_layer, "stack-interface.glb"),
    }

    layers = ("data", "api", "interface") if args.layer == "all" else (args.layer,)
    for layer_name in layers:
        builder, filename = builders[layer_name]
        objs = builder()
        out_path = os.path.join(args.out_dir, filename)
        export_objects_to_glb(objs, out_path)
        print_mesh_stats(objs, out_path)

    if args.save_blend:
        blend_path = os.path.abspath(args.save_blend)
        os.makedirs(os.path.dirname(blend_path), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=blend_path)
        print(f"Saved blend file to {blend_path}")


if __name__ == "__main__":
    main()
