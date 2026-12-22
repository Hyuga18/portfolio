#!/usr/bin/env python3
"""
Headless Blender 5.x script that builds the Stack as a device taken apart: a glass
display (interface), a logic board (API) and an opened hard drive (data). Exports
uncompressed .glb files for Three.js / R3F.

Usage:
  /Applications/Blender.app/Contents/MacOS/Blender \
    --background --factory-startup --python scripts/blender/build_stack.py -- \
    --layer all --out-dir public/models [--save-blend stack.blend]

Every object is named "<layer>_<role>"; components/stack/modelParts.ts maps the role to a
material. The printed board comes from board_texture.py, which shares stack_layout.py.

Blender Z-up -> Three.js Y-up (export_yup=True): X = X, Y = Z, Z = -Y.
"""

from __future__ import annotations

import argparse
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stack_layout as L  # noqa: E402

SMOOTH_ANGLE = math.radians(35)
TEXTURED = ("screen", "board")


def parse_args(argv):
    cli = argv[argv.index("--") + 1 :] if "--" in argv else []
    parser = argparse.ArgumentParser(description="Build Portfolio Stack GLB models")
    parser.add_argument("--layer", choices=("data", "api", "interface", "all"), default="all")
    parser.add_argument("--out-dir", default="public/models")
    parser.add_argument("--save-blend", default="")
    return parser.parse_args(cli)


class Layer:
    """Collects geometry per material role, so each role exports as one mesh."""

    def __init__(self, name):
        self.name = name
        self.roles = {}

    def bm(self, role):
        if role not in self.roles:
            mesh = bmesh.new()
            if role in TEXTURED:
                mesh.loops.layers.uv.new("UVMap")
            self.roles[role] = mesh
        return self.roles[role]

    def add(self, role, part, matrix=None):
        if matrix is not None:
            part.transform(matrix)
        temp = bpy.data.meshes.new("temp")
        part.to_mesh(temp)
        part.free()
        self.bm(role).from_mesh(temp)
        bpy.data.meshes.remove(temp)

    def slab(self, role, size, at, corner=0.0, bevel=0.01, segments=2, rot=0.0):
        """Box with rounded vertical corners and softened top and bottom edges. `at` is the base centre."""
        w, d, h = size
        part = rounded_prism(w, d, h, corner, bevel, segments)
        self.add(role, part, Matrix.Translation(at) @ Matrix.Rotation(rot, 4, "Z"))

    def cylinder(self, role, radius, height, at, segments=32, bevel=0.0, axis="Z"):
        part = bmesh.new()
        bmesh.ops.create_cone(
            part, cap_ends=True, segments=segments, radius1=radius, radius2=radius, depth=height
        )
        if bevel:
            edges = [e for e in part.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
            bmesh.ops.bevel(part, geom=edges, offset=bevel, segments=2, profile=0.5, affect="EDGES")
        turn = Matrix.Rotation(math.pi / 2, 4, {"X": "Y", "Y": "X", "Z": "Z"}[axis]) if axis != "Z" else Matrix()
        offset = Vector((0, 0, height / 2)) if axis == "Z" else Vector()
        self.add(role, part, Matrix.Translation(Vector(at) + offset) @ turn)

    def ring(self, role, outer, inner, height, at, segments=96, bevel=0.006):
        """Flat washer, revolved from a bevelled rectangle."""
        b = bevel
        profile = [
            (inner, 0), (outer - b, 0), (outer, b), (outer, height - b),
            (outer - b, height), (inner + b, height), (inner, height - b),
        ]
        part = bmesh.new()
        loops = []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            loops.append([part.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in profile])
        n = len(profile)
        for i in range(segments):
            here, there = loops[i], loops[(i + 1) % segments]
            for j in range(n):
                part.faces.new((here[j], there[j], there[(j + 1) % n], here[(j + 1) % n]))
        bmesh.ops.recalc_face_normals(part, faces=part.faces)
        self.add(role, part, Matrix.Translation(at))

    def outline(self, role, points, height, at, bevel=0.008):
        """Extruded polygon (counter-clockwise points)."""
        part = bmesh.new()
        face = part.faces.new([part.verts.new((x, y, 0)) for x, y in points])
        top = bmesh.ops.extrude_face_region(part, geom=[face])
        for v in (g for g in top["geom"] if isinstance(g, bmesh.types.BMVert)):
            v.co.z = height
        bmesh.ops.recalc_face_normals(part, faces=part.faces)
        edges = [e for e in part.edges if all(v.co.z > height - 1e-6 for v in e.verts)]
        bmesh.ops.bevel(part, geom=edges, offset=bevel, segments=2, profile=0.5, affect="EDGES")
        self.add(role, part, Matrix.Translation(at))

    def plane(self, role, width, depth, at):
        """Upward quad with UVs covering 0..1, for the textured faces."""
        part = bmesh.new()
        uv = part.loops.layers.uv.new("UVMap")
        w, d = width / 2, depth / 2
        corners = [(-w, -d, 0, 0), (w, -d, 1, 0), (w, d, 1, 1), (-w, d, 0, 1)]
        face = part.faces.new([part.verts.new((x, y, 0)) for x, y, _, _ in corners])
        for loop, (_, _, u, v) in zip(face.loops, corners):
            loop[uv].uv = (u, v)
        self.add(role, part, Matrix.Translation(at))

    def objects(self):
        out = []
        for role, bm in self.roles.items():
            bm.normal_update()
            for face in bm.faces:
                face.smooth = True
            for edge in bm.edges:
                edge.smooth = len(edge.link_faces) == 2 and edge.calc_face_angle(0) < SMOOTH_ANGLE
            mesh = bpy.data.meshes.new(f"{self.name}_{role}")
            bm.to_mesh(mesh)
            bm.free()
            obj = bpy.data.objects.new(f"{self.name}_{role}", mesh)
            bpy.context.scene.collection.objects.link(obj)
            out.append(obj)
        return out


def rounded_prism(w, d, h, corner, bevel, segments=2):
    part = bmesh.new()
    bmesh.ops.create_cube(part, size=1)
    part.transform(Matrix.Translation((0, 0, h / 2)) @ Matrix.Diagonal((w, d, h, 1)))
    if corner:
        upright = [e for e in part.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > h / 2]
        bmesh.ops.bevel(part, geom=upright, offset=corner, segments=3 if corner < 0.04 else 10, profile=0.5, affect="EDGES")
    if bevel:
        flat = [
            e for e in part.edges
            if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6 and e.calc_face_angle(0) > 0.5
        ]
        bmesh.ops.bevel(part, geom=flat, offset=bevel, segments=segments, profile=0.5, affect="EDGES")
    return part


def boolean_cut(base, cutters):
    """Returns `base` (bmesh) minus every cutter (bmesh)."""
    def as_object(bm, name):
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj

    target = as_object(base, "cut_target")
    tools = [as_object(c, "cut_tool") for c in cutters]
    for tool in tools:
        mod = target.modifiers.new("cut", "BOOLEAN")
        mod.operation, mod.solver, mod.object = "DIFFERENCE", "EXACT", tool
    result = bmesh.new()
    result.from_object(target, bpy.context.evaluated_depsgraph_get())
    for obj in (target, *tools):
        bpy.data.objects.remove(obj, do_unlink=True)
    return result


def screw(layer, x, y, z, r=0.05):
    layer.cylinder("steel", r, 0.022, (x, y, z), segments=24, bevel=0.006)
    layer.cylinder("black", r * 0.45, 0.004, (x, y, z + 0.0205), segments=6)


# --- Interface: a glass display in an aluminium shell -------------------------------------


def build_interface():
    layer = Layer("interface")
    layer.slab("aluminium", (3.1, 2.04, 0.12), (0, 0, -0.06), corner=0.15, bevel=0.022, segments=4)
    layer.slab("glass", (3.03, 1.97, 0.016), (0, 0, 0.058), corner=0.125, bevel=0.006)
    layer.plane("screen", 2.8, 1.75, (0, 0, 0.0752))
    layer.cylinder("lens", 0.018, 0.002, (0, 0.93, 0.0735), segments=20)
    # side controls and ports
    layer.slab("steel", (0.3, 0.02, 0.04), (0.9, 1.022, -0.02), corner=0.008, bevel=0.004)
    layer.slab("steel", (0.14, 0.02, 0.04), (0.6, 1.022, -0.02), corner=0.008, bevel=0.004)
    layer.slab("black", (0.22, 0.012, 0.045), (0, -1.017, -0.022), corner=0.004, bevel=0.0)
    for side in (-1, 1):
        for i in range(7):
            layer.cylinder("black", 0.011, 0.008, (side * (0.45 + i * 0.055), -1.018, 0), segments=12, axis="Y")
    return layer.objects()


# --- API: a populated logic board ---------------------------------------------------------


def chip(layer, x, y, w, d, h, z, legs=0):
    layer.slab("chip", (w, d, h), (x, y, z + 0.008), corner=0.012, bevel=0.009)
    layer.cylinder("chipmark", 0.014, 0.001, (x - w / 2 + 0.045, y + d / 2 - 0.045, z + h + 0.0078), segments=16)
    if legs:
        pitch = (w - 0.06) / (legs - 1)
        for i in range(legs):
            o = -w / 2 + 0.03 + i * pitch
            for s in (-1, 1):
                layer.slab("tin", (pitch * 0.45, 0.05, 0.012), (x + o, y + s * (d / 2 + 0.018), z), bevel=0)
                layer.slab("tin", (0.05, pitch * 0.45, 0.012), (x + s * (w / 2 + 0.018), y + o, z), bevel=0)


def build_api():
    layer = Layer("api")
    top = 0.035
    layer.slab("pcb", (*L.BOARD, 0.07), (0, 0, -top), corner=0.09, bevel=0.005)
    layer.plane("board", L.BOARD[0] - 0.02, L.BOARD[1] - 0.02, (0, 0, top + 0.0008))
    z = top

    cx, cy, size = L.CPU
    layer.slab("substrate", (size, size, 0.03), (cx, cy, z), corner=0.012, bevel=0.004)
    layer.slab("spreader", (size * 0.86, size * 0.86, 0.022), (cx, cy, z + 0.03), corner=0.05, bevel=0.006)
    layer.slab("spreader", (size * 0.72, size * 0.72, 0.034), (cx, cy, z + 0.05), corner=0.05, bevel=0.012, segments=3)

    for x, y in L.MEMORY:
        chip(layer, x, y, *L.MEMORY_SIZE, 0.05, z)
    for x, y, s in L.CONTROLLERS:
        chip(layer, x, y, s, s, 0.045, z, legs=11)

    for x, y in L.INDUCTORS:
        layer.slab("ferrite", (0.17, 0.17, 0.1), (x, y, z), corner=0.02, bevel=0.012)
        for s in (-1, 1):
            layer.slab("tin", (0.09, 0.02, 0.05), (x, y + s * 0.09, z), bevel=0)
    for x, y in L.CAPACITORS:
        layer.slab("black", (0.17, 0.17, 0.022), (x, y, z), corner=0.03, bevel=0.004)
        layer.cylinder("aluminium", 0.078, 0.16, (x, y, z + 0.02), segments=32, bevel=0.012)
        layer.slab("black", (0.05, 0.13, 0.0012), (x - 0.045, y, z + 0.18), bevel=0)

    for x, y, rotated in L.small_parts():
        w, d = (0.03, 0.05) if rotated else (0.05, 0.03)
        layer.slab("ceramic", (w, d, 0.024), (x, y, z), bevel=0)
        for s in (-1, 1):
            tip = (0.032, 0.014) if rotated else (0.014, 0.032)
            layer.slab("tin", (*tip, 0.026), (x + (0 if rotated else s * 0.024), y + (s * 0.024 if rotated else 0), z), bevel=0)

    for x, y, width in L.PORTS:
        shell = rounded_prism(0.34, width, 0.13, 0.0, 0.012)
        hole = rounded_prism(0.28, width - 0.05, 0.08, 0.0, 0.0)
        hole.transform(Matrix.Translation((-0.08, 0, 0.025)))
        layer.add("steel", boolean_cut(shell, [hole]), Matrix.Translation((x + 0.03, y, z)))
        layer.slab("black", (0.2, width - 0.12, 0.022), (x + 0.02, y, z + 0.054), bevel=0.003)

    # board-to-board connector and its flat cable stub
    layer.slab("black", (0.12, 0.62, 0.07), (1.36, 0.04, z), corner=0.01, bevel=0.006)
    for i in range(18):
        layer.slab("gold", (0.05, 0.014, 0.01), (1.29, -0.23 + i * 0.032, z), bevel=0)
    for x, y in L.FINGERS:
        layer.slab("gold", (0.038, 0.12, 0.003), (x, y, z), bevel=0)
    for x, y in L.HOLES:
        screw(layer, x, y, z, 0.056)
    return layer.objects()


# --- Data: a hard drive with the lid off --------------------------------------------------


def build_data():
    layer = Layer("data")
    hub = (-0.5, 0.0)
    pivot = (0.86, -0.36)

    case = rounded_prism(3.04, 2.0, 0.42, 0.12, 0.022, 3)
    well = bmesh.new()
    bmesh.ops.create_cone(well, cap_ends=True, segments=96, radius1=0.93, radius2=0.93, depth=0.6)
    well.transform(Matrix.Translation((*hub, 0.38)))
    bay = rounded_prism(1.12, 1.72, 0.6, 0.16, 0)
    bay.transform(Matrix.Translation((0.84, 0, 0.1)))
    layer.add("casting", boolean_cut(case, [well, bay]), Matrix.Translation((0, 0, -0.21)))

    floor = -0.21 + 0.08
    # platters: two mirror discs with a spacer between them
    for i in range(2):
        layer.ring("platter", 0.88, 0.2, 0.022, (*hub, floor + 0.09 + i * 0.13), segments=128, bevel=0.004)
    top = floor + 0.09 + 0.13 + 0.022
    layer.cylinder("steel", 0.21, 0.2, (*hub, floor), segments=64)
    layer.ring("aluminium", 0.27, 0.11, 0.03, (*hub, top), segments=72, bevel=0.007)
    layer.cylinder("steel", 0.108, 0.022, (*hub, top), segments=48, bevel=0.006)
    for i in range(6):
        a = math.pi / 6 + i * math.pi / 3
        screw(layer, hub[0] + 0.19 * math.cos(a), hub[1] + 0.19 * math.sin(a), top + 0.026, 0.03)

    # actuator arm: pivot, tapered arm, suspension and head over the platter
    head = Vector((-0.12, 0.42))
    base = Vector(pivot)
    along = (head - base).normalized()
    side = Vector((-along.y, along.x))
    length = (head - base).length
    arm_z = top + 0.012

    def at(t, s):
        p = base + along * (t * length) + side * s
        return (p.x, p.y)

    layer.outline(
        "aluminium",
        [at(-0.06, -0.17), at(0.1, -0.17), at(0.66, -0.055), at(0.66, 0.055), at(0.1, 0.17), at(-0.06, 0.17)],
        0.05,
        (0, 0, arm_z - 0.03),
    )
    layer.outline("steel", [at(0.62, -0.045), at(0.97, -0.014), at(0.97, 0.014), at(0.62, 0.045)], 0.008, (0, 0, arm_z + 0.012), bevel=0.002)
    tip = at(0.97, 0)
    layer.slab("black", (0.07, 0.055, 0.02), (*tip, arm_z - 0.006), bevel=0.003, rot=math.atan2(along.y, along.x))
    layer.cylinder("steel", 0.15, 0.24, (*pivot, floor), segments=48, bevel=0.012)
    layer.cylinder("aluminium", 0.105, 0.035, (*pivot, floor + 0.235), segments=48, bevel=0.01)
    screw(layer, *pivot, floor + 0.265, 0.05)

    # voice coil: copper winding between two steel plates
    back = Vector(at(-0.16, 0))
    angle = math.atan2(along.y, along.x)
    layer.slab("steel", (0.3, 0.5, 0.05), (back.x, back.y, floor), corner=0.08, bevel=0.01, rot=angle)
    layer.slab("copper", (0.2, 0.36, 0.05), (*at(-0.17, 0), arm_z - 0.04), corner=0.08, bevel=0.012, rot=angle)

    # head ribbon, filter and controller in the open bay
    layer.slab("flex", (0.34, 0.012, 0.14), (1.1, -0.1, floor), bevel=0.002, rot=0.5)
    layer.slab("flex", (0.42, 0.3, 0.012), (1.04, 0.2, floor + 0.002), corner=0.03, bevel=0)
    chip(layer, 1.02, 0.2, 0.2, 0.16, 0.035, floor + 0.012)
    layer.slab("black", (0.3, 0.22, 0.14), (1.16, 0.66, floor), corner=0.03, bevel=0.01)

    rim = 0.21
    for x, y in ((-1.4, 0.88), (1.4, 0.88), (-1.4, -0.88), (1.4, -0.88), (0.3, 0.92), (0.3, -0.92)):
        screw(layer, x, y, rim - 0.008, 0.05)
    layer.slab("black", (0.9, 0.05, 0.16), (-0.6, -1.0, -0.13), corner=0.01, bevel=0.005)
    for i in range(15):
        layer.slab("gold", (0.026, 0.008, 0.08), (-0.95 + i * 0.05, -1.027, -0.09), bevel=0)
    return layer.objects()


def export_glb(objects, filepath):
    os.makedirs(os.path.dirname(os.path.abspath(filepath)), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="NONE",
        export_draco_mesh_compression_enable=False,
    )
    tris = sum(len(p.vertices) - 2 for o in objects for p in o.data.polygons)
    print(f"Exported {filepath}: {os.path.getsize(filepath) / 1024:.1f} KB, {len(objects)} meshes, {tris} tris")


def main():
    args = parse_args(sys.argv)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    builders = {"data": build_data, "api": build_api, "interface": build_interface}
    for name in builders if args.layer == "all" else (args.layer,):
        export_glb(builders[name](), os.path.join(args.out_dir, f"stack-{name}.glb"))
    if args.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.save_blend))


if __name__ == "__main__":
    main()
