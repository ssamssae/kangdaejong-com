# T-261222-102 제품 아이콘을 블렌더로 만든다 — 테란 아이콘과 같은 결(라벤더 바탕, 유리 같은 보라→파랑).
# 실행: Blender -b -P icon3d.py -- <모양> <출력.png> [크기] [샘플]
import math, sys
import bpy, bmesh
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]
KIND, OUT = a[0], a[1]
SIZE = int(a[2]) if len(a) > 2 else 512
SAMPLES = int(a[3]) if len(a) > 3 else 64
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def link(o):
    sc.collection.objects.link(o)
    return o


def srgb(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in v]


def glossy(name, stops, axis="diag", rough=0.12, coat=1.0, emit=0.25):
    """물체 좌표 기울기 색 + 유리막. stops = [(자리, '#rrggbb'), …]"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Window"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], sep.inputs["Vector"])
    if axis == "diag":
        add = nt.nodes.new("ShaderNodeMath"); add.operation = "MULTIPLY_ADD"
        sub = nt.nodes.new("ShaderNodeMath"); sub.operation = "MULTIPLY_ADD"
        sub.inputs[1].default_value = -0.55; sub.inputs[2].default_value = 0.52
        nt.links.new(sep.outputs["Y"], sub.inputs[0])
        add.inputs[1].default_value = 0.55
        nt.links.new(sep.outputs["X"], add.inputs[0]); nt.links.new(sub.outputs[0], add.inputs[2])
        nt.links.new(add.outputs[0], ramp.inputs["Fac"])
    else:
        nt.links.new(sep.outputs[axis], ramp.inputs["Fac"])
    els = ramp.color_ramp.elements
    while len(els) < len(stops):
        els.new(0.5)
    for e, (pos, hexv) in zip(els, stops):
        e.position = pos
        e.color = (*srgb(hexv), 1)
    nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = emit
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.03
    return m


BLUE = [(0.24, "#C98BFF"), (0.44, "#8A4DFF"), (0.60, "#4A55F5"), (0.80, "#0A93FF")]
WHITE = [(0.1, "#FFFFFF"), (0.9, "#E9E6FF")]  # tokens:fixed 3D 재질의 흰색(화면 테마와 무관)


def shade(o, bevel=0.0, seg=6, sub=0):
    for f in o.data.polygons:
        f.use_smooth = True
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(40)
    if sub:
        s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = sub
    return o


def prism(name, pts, depth, mat, y=0.0, bevel=0.05):
    """XZ 평면 윤곽을 Y 로 세운 판."""
    bm = bmesh.new()
    f = [bm.verts.new((x, y - depth / 2, z)) for x, z in pts]
    k = [bm.verts.new((x, y + depth / 2, z)) for x, z in pts]
    bm.faces.new(f); bm.faces.new(list(reversed(k)))
    n = len(pts)
    for i in range(n):
        bm.faces.new((f[i], k[i], k[(i + 1) % n], f[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); me.materials.append(mat)
    return shade(o, bevel)


def tube(name, pts, r, mat, res=24, cyclic=False):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"
    cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for q, v in zip(sp.points, pts):
        q.co = (*v, 1)
    sp.use_cyclic_u = cyclic
    o = link(bpy.data.objects.new(name, cu)); cu.materials.append(mat)
    for end in ([] if cyclic else (pts[0], pts[-1])):
        ball(end, r, mat)
    return o


def ball(c, r, mat, scale=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=r)
    me = bpy.data.meshes.new("ball"); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new("ball", me)); o.location = c; o.scale = scale; me.materials.append(mat)
    return shade(o)


def rounded(w, h, r, cx=0, cz=0, seg=14):
    pts = []
    for sx, sz, st in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(seg + 1):
            t = math.radians(st + 90 * i / seg)
            pts.append((cx + sx * (w / 2 - r) + r * math.cos(t), cz + sz * (h / 2 - r) + r * math.sin(t)))
    return pts


def bubble(cx, cz, w, h, r, tail, mat, y, depth=0.26):
    """말풍선: 둥근 네모 + 꼬리."""
    pts = rounded(w, h, r, cx, cz)
    o = prism("bubble", pts, depth, mat, y, 0.07)
    s = 1 if tail == "right" else -1
    t = [(cx + s * w * 0.12, cz - h / 2 + 0.08), (cx + s * w * 0.42, cz - h / 2 + 0.08), (cx + s * w * 0.40, cz - h / 2 - 0.24)]
    prism("tail", t if s > 0 else list(reversed(t)), depth, mat, y, 0.05)
    return o


LENS = {"arch": 84, "span": 78, "say": 104, "key": 92, "mic": 84}
main = glossy("main", BLUE)
white = glossy("white", WHITE, rough=0.2, emit=0.35)
if KIND == "arch":
    # 아치 다리: 굵은 아치 + 상판 + 줄
    R0, H0, Z0 = 1.02, 1.16, -0.46
    arc = [(R0 * math.cos(math.radians(t)), 0, Z0 + H0 * math.sin(math.radians(t))) for t in range(0, 181, 3)]
    for x in (-0.62, -0.31, 0.0, 0.31, 0.62):
        tube("cable", [(x, 0, Z0), (x, 0, Z0 + H0 * math.sqrt(1 - (x / R0) ** 2))], 0.055, white)
    tube("arch", arc, 0.185, main, 32)
    prism("deck", rounded(2.86, 0.34, 0.165, 0, Z0), 0.62, main, 0, 0.09)
elif KIND == "archtalk":
    # 말풍선이 곧 다리: 말풍선 아래를 아치로 파냈다
    out = rounded(2.5, 1.9, 0.52, 0, 0.10)
    hole = [(0.72 * math.cos(math.radians(t)), -0.86 + 0.80 * math.sin(math.radians(t))) for t in range(0, 181, 4)]
    pts = [p for p in out if not (p[1] < -0.84 and abs(p[0]) < 0.80)]
    i = max(range(len(pts)), key=lambda k: (pts[k][1] < -0.5 and pts[k][0] < 0, pts[k][0] if pts[k][1] < -0.5 and pts[k][0] < 0 else -9))
    prism("body", pts[:i + 1] + list(reversed(hole)) + pts[i + 1:], 0.5, main, 0, 0.10)
    for x in (-0.52, 0.0, 0.52):
        ball((x, -0.30, 0.52), 0.125, white)
elif KIND == "talk":
    # 말풍선 두 개를 잇는 다리
    bubble(-0.62, 0.34, 1.02, 0.82, 0.30, "left", main, 0)
    bubble(0.62, 0.34, 1.02, 0.82, 0.30, "right", main, 0)
    arc = [(0.62 * math.cos(math.radians(t)), -0.16, 0.30 + 0.30 * math.sin(math.radians(t))) for t in range(0, 181, 4)]
    tube("link", arc, 0.085, white)
elif KIND == "span":
    # 현수교: 두 탑 + 늘어진 줄 + 상판, 아래 물에 비친 말풍선 꼬리
    for x in (-0.68, 0.68):
        tube("tower", [(x, 0, -0.62), (x, 0, 0.82)], 0.135, main)
    main_c = [(x / 20, 0, 0.82 - 0.98 * (1 - (x / 20 / 0.68) ** 2)) for x in range(-13, 14)]
    main_c[0] = (-0.68, 0, 0.82); main_c[-1] = (0.68, 0, 0.82)
    tube("cable", main_c, 0.062, white)
    tube("l", [(-0.68, 0, 0.82), (-1.30, 0, -0.30)], 0.062, white)
    tube("r", [(0.68, 0, 0.82), (1.30, 0, -0.30)], 0.062, white)
    tube("deck", [(-1.34, -0.02, -0.34), (1.34, -0.02, -0.34)], 0.15, main)
elif KIND == "mic":
    # 마이크 + 자판 키
    bm_y = 0
    tube("capsule", [(0, 0, 0.18), (0, 0, 0.72)], 0.40, main, 40)
    for z in (0.30, 0.50, 0.70):
        tube("slot", [(-0.16, -0.385, z), (0.16, -0.385, z)], 0.036, white)
    u = [(0.62 * math.cos(math.radians(t)), 0, 0.16 + 0.62 * math.sin(math.radians(t))) for t in range(180, 361, 4)]
    tube("cradle", u, 0.075, white)
    tube("stem", [(0, 0, -0.46), (0, 0, -0.74)], 0.075, white)
    prism("key", rounded(1.18, 0.30, 0.14, 0, -0.90), 0.62, main, 0, 0.07)
elif KIND == "key":
    # 자판 키 하나에 목소리 물결
    o = prism("key", rounded(1.86, 1.66, 0.42), 0.52, main, 0.10, 0.16)
    for x, h in ((-0.56, 0.18), (-0.28, 0.46), (0.0, 0.76), (0.28, 0.46), (0.56, 0.18)):
        tube("wave", [(x, -0.24, -h / 2), (x, -0.24, h / 2)], 0.085, white)
elif KIND == "say":
    # 말풍선 안에 목소리 물결 + 커서
    bubble(0, 0.16, 1.96, 1.36, 0.48, "left", main, 0.05, 0.42)
    for x, h in ((-0.60, 0.22), (-0.34, 0.54), (-0.08, 0.30)):
        tube("wave", [(x, -0.22, 0.16 - h / 2), (x, -0.22, 0.16 + h / 2)], 0.082, white)
    tube("line", [(0.24, -0.22, 0.32), (0.66, -0.22, 0.32)], 0.07, white)
    tube("line2", [(0.24, -0.22, 0.02), (0.50, -0.22, 0.02)], 0.07, white)

# 바탕: 뒤벽과 바닥이 이어진 라벤더
bg = bpy.data.materials.new("bg"); bg.use_nodes = True
bp = bg.node_tree.nodes["Principled BSDF"]
bp.inputs["Base Color"].default_value = (*srgb("#F3EAFF"), 1); bp.inputs["Roughness"].default_value = 0.9
bp.inputs["Emission Color"].default_value = (*srgb("#EFE4FD"), 1); bp.inputs["Emission Strength"].default_value = 0.0
prof = [(-9, -1.36)] + [(1.6 + 1.6 * math.sin(math.radians(t)), -1.36 + 1.6 - 1.6 * math.cos(math.radians(t))) for t in range(0, 91, 6)] + [(3.2, 9)]
bm = bmesh.new(); rows = [[bm.verts.new((x, y, z)) for x in (-12, 12)] for y, z in prof]
for p0, p1 in zip(rows, rows[1:]):
    bm.faces.new((p0[0], p0[1], p1[1], p1[0])).smooth = True
me = bpy.data.meshes.new("bg"); bm.to_mesh(me); bm.free(); link(bpy.data.objects.new("bg", me)); me.materials.append(bg)


def area(loc, e, size, color=(1, 1, 1)):
    d = bpy.data.lights.new("a", "AREA"); d.energy, d.size, d.color = e, size, color
    o = link(bpy.data.objects.new("a", d)); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


area((-2.6, -3.4, 3.4), 120, 1.6)
area((3.4, -3.0, 1.0), 40, 3.0, (0.85, 0.9, 1))
area((0, -1.4, 5.0), 95, 3.0)
area((0, -9.0, 1.5), 210, 6.0)
w = bpy.data.worlds.new("w"); w.use_nodes = True; sc.world = w
w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.86, 0.82, 1, 1); w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.45
cd = bpy.data.cameras.new("c"); cd.lens = LENS.get(KIND, 78)
cam = link(bpy.data.objects.new("c", cd)); cam.location = (0, -7.6, 0.85 if KIND != "arch" else 1.05)
cam.rotation_euler = (Vector((0, 0, -0.06)) - cam.location).to_track_quat("-Z", "Y").to_euler(); sc.camera = cam
sc.render.engine = "CYCLES"
pr = bpy.context.preferences.addons["cycles"].preferences
try:
    pr.compute_device_type = "METAL"; pr.get_devices()
    for d in pr.devices:
        d.use = True
    sc.cycles.device = "GPU"
except Exception as e:
    print("gpu_unavailable", type(e).__name__)
sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.view_settings.view_transform = "Standard"
sc.render.resolution_x = sc.render.resolution_y = SIZE
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("rendered", OUT)
