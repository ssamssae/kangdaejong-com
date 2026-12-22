# T-261222-102 제품 화면을 3D 폰에 넣어 투명 배경 PNG 로 그린다(화면 없이 실행). 바탕 = T-261221-079 시안(폰 한 대).
# 실행: Blender -b -P scripts/blender/phones.py -- <장면 JSON> <출력 PNG> <가로> <세로> [샘플]
#   장면 JSON = {"camera":[x,y,z], "target":[x,y,z], "lens":52, "phones":[{"screen":"화면.png","at":[x,y,z],"rot":[기울기,눕힘,돌림]}]}
#   화면 사진은 390x844 를 3배로 찍은 1170x2532 이고, 실제 서비스 화면만 쓴다.
import json
import math
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
SCENE, OUT, RES_X, RES_Y = json.load(open(argv[0])), argv[1], int(argv[2]), int(argv[3])
SAMPLES = int(argv[4]) if len(argv) > 4 else 128

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
H_S, BEZEL, R, T = 1.70, 0.032, 0.115, 0.085


def rounded_rect(w, h, r, seg=18):
    pts = []
    corners = [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]
    for cx, cy, start in corners:
        for i in range(seg + 1):
            a = math.radians(start + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def material(name, color, rough=0.4, metal=0.0, emission=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if emission is not None:
        tex = m.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image = emission
        tex.interpolation = "Cubic"
        m.node_tree.links.new(tex.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 1.0
    return m


def phone(spec):
    img = bpy.data.images.load(spec["screen"])
    w_s = H_S * img.size[0] / img.size[1]
    w, h, r_s = w_s + 2 * BEZEL, H_S + 2 * BEZEL, R - BEZEL
    bm = bmesh.new()
    outline = rounded_rect(w, h, R)
    bottom = [bm.verts.new((x, y, -T / 2)) for x, y in outline]
    top = [bm.verts.new((x, y, T / 2)) for x, y in outline]
    bm.faces.new(top)
    bm.faces.new(list(reversed(bottom)))
    n = len(outline)
    for i in range(n):
        bm.faces.new((bottom[i], bottom[(i + 1) % n], top[(i + 1) % n], top[i])).smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("phone")
    bm.to_mesh(mesh)
    bm.free()
    body = bpy.data.objects.new("phone", mesh)
    scene.collection.objects.link(body)
    bev = body.modifiers.new("bevel", "BEVEL")
    bev.width, bev.segments, bev.limit_method = 0.014, 5, "ANGLE"
    mesh.materials.append(material("graphite", (0.035, 0.037, 0.045), rough=0.28, metal=0.85))
    # 화면 = 몸통 앞면 바로 위 둥근 사각형 한 장
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, y, T / 2 + 0.0012)) for x, y in rounded_rect(w_s, H_S, r_s)])
    uv = bm.loops.layers.uv.new("UVMap")
    for loop in face.loops:
        x, y, _ = loop.vert.co
        loop[uv].uv = ((x + w_s / 2) / w_s, (y + H_S / 2) / H_S)
    smesh = bpy.data.meshes.new("screen")
    bm.to_mesh(smesh)
    bm.free()
    screen = bpy.data.objects.new("screen", smesh)
    scene.collection.objects.link(screen)
    smat = material("screen", (0, 0, 0), rough=0.32, emission=img)
    smat.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.12
    smesh.materials.append(smat)
    screen.parent = body
    tilt, roll, turn = spec["rot"]
    body.location = spec["at"]
    body.rotation_euler = (math.radians(90 + tilt), math.radians(roll), math.radians(turn))


for spec in SCENE["phones"]:
    phone(spec)

# 빛: 왼쪽 위 큰 면광 + 오른쪽 약한 보조광
def area(name, loc, energy, size):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.size = energy, size
    o = bpy.data.objects.new(name, d)
    o.location = loc
    scene.collection.objects.link(o)
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

area("key", (-2.6, -3.2, 2.6), 520, 3.0)
area("fill", (3.0, -2.5, 0.4), 140, 4.0)
area("rim", (1.5, 1.8, 2.5), 220, 1.5)

world = bpy.data.worlds.new("world")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.92, 0.94, 0.98, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6
scene.world = world

cam_data = bpy.data.cameras.new("cam")
cam_data.lens = SCENE.get("lens", 52)
cam_data.sensor_fit = "VERTICAL"
cam = bpy.data.objects.new("cam", cam_data)
cam.location = SCENE["camera"]
cam.rotation_euler = (Vector(SCENE.get("target", [0, 0, 0])) - cam.location).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as error:  # GPU 가 없으면 CPU 로 그린다
    print("gpu_unavailable", type(error).__name__)
print("cycles_device", scene.cycles.device, [(d.name, d.type, d.use) for d in prefs.devices])
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x, scene.render.resolution_y = RES_X, RES_Y
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print("rendered", OUT)
