"""Verification preview: re-import the exported GLB into an empty scene and render quick views.

  Blender --factory-startup -b -P tools/blender/preview_glb.py -- <tee.glb> <out_prefix> [texture.png|grid|clay] [views] [px]

views: comma list of front,back,angle,side,top,low (default front,back,angle). Writes <out_prefix>-<view>.png
'grid' draws a numbered UV test grid (checks orientation / mirroring / texel density).
"""
import bpy, sys, os, math
import numpy as np
from mathutils import Vector

av = sys.argv[sys.argv.index("--") + 1:]
glb, prefix = av[0], av[1]
tex = av[2] if len(av) > 2 else "clay"
views = (av[3] if len(av) > 3 else "front,back,angle").split(",")
PX = int(av[4]) if len(av) > 4 else 900

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)
objs = [o for o in scene.objects if o.type == "MESH"]
tris = sum(len(o.data.polygons) for o in objs)
print("[preview] meshes:", [(o.name, len(o.data.vertices), len(o.data.polygons), [m.name for m in o.data.materials]) for o in objs], "tris", tris)
pts = np.array([o.matrix_world @ v.co for o in objs for v in o.data.vertices])
lo, hi = pts.min(0), pts.max(0)
print("[preview] bbox (Blender Z-up) min", lo.round(4), "max", hi.round(4))


def grid_image(n=2048):
    """Numbered checker: cell = 1/16 of the UV square, digits drawn so mirroring is obvious."""
    img = bpy.data.images.new("grid", n, n)
    a = np.zeros((n, n, 4), np.float32)
    a[..., 3] = 1
    yy, xx = np.mgrid[0:n, 0:n]
    c = ((xx // (n // 16)) + (yy // (n // 16))) % 2
    a[..., 0] = 0.25 + 0.55 * c * (xx / n)
    a[..., 1] = 0.25 + 0.55 * c * (yy / n)
    a[..., 2] = 0.30 + 0.45 * (1 - c)
    # an 'F' glyph in every cell (asymmetric -> shows flips)
    g = n // 16
    fx, fy = xx % g, yy % g
    F = ((fx > g * .3) & (fx < g * .4) & (fy > g * .2) & (fy < g * .8)) | \
        ((fy > g * .7) & (fy < g * .8) & (fx > g * .3) & (fx < g * .7)) | \
        ((fy > g * .45) & (fy < g * .55) & (fx > g * .3) & (fx < g * .6))
    a[F] = (1, 1, 1, 1)
    img.pixels.foreach_set(a.ravel())
    return img


for o in objs:
    for slot in o.material_slots:
        m = slot.material
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Roughness"].default_value = 0.85
        if tex == "clay":
            b.inputs["Base Color"].default_value = (0.42, 0.41, 0.39, 1) if m.name.startswith("body") else (0.36, 0.35, 0.33, 1)
        else:
            t = nt.nodes.new("ShaderNodeTexImage")
            t.image = grid_image() if tex == "grid" else bpy.data.images.load(tex)
            nt.links.new(t.outputs["Color"], b.inputs["Base Color"])

scene.render.engine = "CYCLES"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as e:
    print("GPU unavailable", e)
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = PX, int(PX * 1.2)
scene.view_settings.view_transform = "Standard"
world = bpy.data.worlds.new("w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.9, 0.9, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.12
scene.world = world

ctr = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2))
size = max(hi[2] - lo[2], (hi[0] - lo[0]) * 1.2)


def add_light(loc, power, sz):
    ld = bpy.data.lights.new("l", "AREA")
    ld.energy, ld.size = power, sz
    ob = bpy.data.objects.new("l", ld)
    ob.location = loc
    scene.collection.objects.link(ob)
    ob.rotation_euler = (ctr - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return ob


cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type = "ORTHO"
cam.data.ortho_scale = size * 1.12
scene.collection.objects.link(cam)
scene.camera = cam
rig = bpy.data.objects.new("rig", None)
scene.collection.objects.link(rig)
cam.parent = rig
k = add_light((-2.4, -1.8, 1.6), 300, 1.2); k.parent = rig
f = add_light((2.2, -1.6, 0.2), 40, 2.0); f.parent = rig
cam.location = ctr + Vector((0, -4, 0))
cam.rotation_euler = (math.pi / 2, 0, 0)
rig.location = (0, 0, 0)
VIEW = {"front": (0, 0), "back": (180, 0), "angle": (32, 0), "side": (90, 0), "angleback": (148, 0), "top": (0, 55), "low": (25, -35)}
for v in views:
    yaw, pitch = VIEW[v]
    for o in objs:
        o.rotation_mode = "XYZ"
    # rotate the tee instead of the rig so lighting stays put
    piv = bpy.data.objects.get("pivot") or bpy.data.objects.new("pivot", None)
    if piv.name not in scene.collection.objects:
        scene.collection.objects.link(piv)
        for o in objs:
            if o.parent is None:
                o.parent = piv
    piv.rotation_euler = (math.radians(pitch), 0, math.radians(-yaw))
    scene.render.filepath = f"{prefix}-{v}.png"
    bpy.ops.render.render(write_still=True)
    print("[preview] wrote", scene.render.filepath)
