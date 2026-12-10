"""Product stills and the ambient-occlusion map for the K-SANA tee.

  Blender --factory-startup -b -P tools/blender/render_stills.py -- [--only slug,slug] [--views front,back,angle]
                                                                   [--px 1600] [--samples 128] [--no-ao] [--no-stills]

Reads public/models/tee.glb and tools/tee_products.json, uses the composed textures in
assets/tee-textures/<slug>.png (make them with tools/tee_texture.py first).

Writes
  assets/renders/<slug>-<view>.png   1600x2000 RGBA cut-outs: transparent film, the tee's soft
                                     shadow on the wall behind it kept in the alpha
  assets/tee-textures/ao.png         1024² ambient occlusion in the tee's UV layout
  public/textures/tee/ao.webp        the same, for the 3D viewer

Studio: one large soft key from upper left, a broad low fill from the right, a rim from behind
upper right (so black cotton still shows its folds), and a shadow-catcher wall 30 cm behind.
"""
import bpy, sys, os, json, math
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
av = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default=None, cast=str):
    if name in av:
        i = av.index(name)
        return True if cast is bool else cast(av[i + 1])
    return default


ONLY = arg("--only", "")
VIEWS = arg("--views", "front,back,angle").split(",")
PX = arg("--px", 1600, int)
SAMPLES = arg("--samples", 128, int)
DO_AO = not arg("--no-ao", False, bool)
DO_STILLS = not arg("--no-stills", False, bool)

products = json.load(open(os.path.join(ROOT, "tools", "tee_products.json")))["products"]
if ONLY:
    keep = set(ONLY.split(","))
    products = [p for p in products if p["slug"] in keep]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "public", "models", "tee.glb"))
tee = next(o for o in scene.objects if o.type == "MESH")
for o in list(scene.objects):
    if o.type != "MESH":
        bpy.data.objects.remove(o)

# ---------------------------------------------------------------- render settings
scene.render.engine = "CYCLES"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as e:  # CPU still works, just slower
    print("[stills] GPU unavailable:", e)
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "8"
# Standard, not AgX/Filmic: the print must come out in the artwork's own colours, and black must stay black.
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = -0.15
scene.render.resolution_x, scene.render.resolution_y = PX, int(PX * 1.25)

world = bpy.data.worlds.new("studio")
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.92, 0.9, 0.87, 1)
bg.inputs[1].default_value = 0.12
scene.world = world

# ---------------------------------------------------------------- cotton material
def cotton(mat):
    nt = mat.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = 0.92
    for key, val in (("Sheen Weight", 0.35), ("Sheen Roughness", 0.6)):
        if key in b.inputs:
            b.inputs[key].default_value = val
    if "Specular IOR Level" in b.inputs:
        b.inputs["Specular IOR Level"].default_value = 0.25
    # fine jersey weave: a little noise in the normal, invisible at a distance, alive up close
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 900.0
    nz.inputs["Detail"].default_value = 2.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.06
    bump.inputs["Distance"].default_value = 0.0004
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return b


bsdf = {}
for slot in tee.material_slots:
    bsdf[slot.material.name.split(".")[0]] = (slot.material, cotton(slot.material))
body_mat, body_bsdf = bsdf["body"]
collar_mat, collar_bsdf = bsdf["collar"]
tex_node = body_mat.node_tree.nodes.new("ShaderNodeTexImage")
tex_node.interpolation = "Cubic"
body_mat.node_tree.links.new(tex_node.outputs["Color"], body_bsdf.inputs["Base Color"])


def hex_lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


# ---------------------------------------------------------------- AO bake (once, product-independent)
if DO_AO:
    ao_img = bpy.data.images.new("tee_ao", 1024, 1024, alpha=False, float_buffer=False)
    ao_img.colorspace_settings.name = "Non-Color"
    for mat, _ in bsdf.values():
        n = mat.node_tree.nodes.new("ShaderNodeTexImage")
        n.image = ao_img
        mat.node_tree.nodes.active = n
    bpy.ops.object.select_all(action="DESELECT")
    tee.select_set(True)
    bpy.context.view_layer.objects.active = tee
    scene.cycles.samples = 256
    scene.render.bake.margin = 24
    scene.world.light_settings.distance = 0.12  # local occlusion: folds and seams, not the whole body
    bpy.ops.object.bake(type="AO")
    out_png = os.path.join(ROOT, "assets", "tee-textures", "ao.png")
    ao_img.filepath_raw = out_png
    ao_img.file_format = "PNG"
    ao_img.save()
    # Blender's Python has no Pillow: write the WebP with Blender itself.
    ao_img.file_format = "WEBP"
    ao_img.filepath_raw = os.path.join(ROOT, "public", "textures", "tee", "ao.webp")
    ao_img.save()
    for mat, _ in bsdf.values():
        nt = mat.node_tree
        for n in [n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image == ao_img]:
            nt.nodes.remove(n)
    nt = body_mat.node_tree
    nt.nodes.active = tex_node
    scene.cycles.samples = SAMPLES
    print("[stills] baked AO ->", out_png)

if not DO_STILLS:
    sys.exit(0)

# ---------------------------------------------------------------- studio
bpy.context.view_layer.update()
pts = [tee.matrix_world @ v.co for v in tee.data.vertices]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
ctr = (lo + hi) / 2
height = hi.z - lo.z

# The tee turns on a pivot; camera, lights and wall stay still.
pivot = bpy.data.objects.new("pivot", None)
pivot.location = ctr
scene.collection.objects.link(pivot)
tee.parent = pivot
tee.matrix_parent_inverse = pivot.matrix_world.inverted()

wall = bpy.data.objects.new("wall", bpy.data.meshes.new("wall"))
wall.data.from_pydata([(-3, 0, -3), (3, 0, -3), (3, 0, 3), (-3, 0, 3)], [], [(0, 1, 2, 3)])
wall.location = (ctr.x, ctr.y + 0.55, ctr.z)
wall.is_shadow_catcher = True
wall.visible_glossy = False
scene.collection.objects.link(wall)


def area(name, loc, power, size, colour=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy, ld.size, ld.color = power, size, colour
    ob = bpy.data.objects.new(name, ld)
    ob.location = ctr + Vector(loc)
    ob.rotation_euler = (ctr - ob.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(ob)
    return ob


area("key", (-1.5, -1.9, 1.3), 210, 2.2, (1.0, 0.97, 0.93))
area("fill", (1.9, -1.4, -0.1), 60, 2.6, (0.95, 0.96, 1.0))
area("rim", (1.0, 0.2, 1.4), 120, 0.9)
area("rim2", (-1.1, 0.2, 0.9), 40, 0.9)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.lens = 85
cam.data.sensor_fit = "VERTICAL"
cam.data.sensor_height = 24
v_fov = 2 * math.atan(12 / 85)
# Fit whichever is tighter: the height (80% of the frame) or the sleeve-to-sleeve width
# (84% of the frame width, which is 0.8 of its height), so the sleeves and label never crop.
width = hi.x - lo.x
aspect = scene.render.resolution_x / scene.render.resolution_y
dist = max(height / 0.8, width / (0.84 * aspect)) / (2 * math.tan(v_fov / 2))
cam.location = (ctr.x, ctr.y - dist, ctr.z + 0.02)
cam.rotation_euler = (math.pi / 2, 0, 0)
scene.collection.objects.link(cam)
scene.camera = cam

VIEW = {"front": 0, "back": 180, "angle": 30}
out_dir = os.path.join(ROOT, "assets", "renders-raw")  # finished by tools/finish_renders.py
os.makedirs(out_dir, exist_ok=True)

for p in products:
    tex_path = os.path.join(ROOT, "assets", "tee-textures", f"{p['slug']}.png")
    img = bpy.data.images.load(tex_path, check_existing=True)
    tex_node.image = img
    collar_bsdf.inputs["Base Color"].default_value = hex_lin(p["color"])
    # Sheen lifts dark cotton toward grey; keep it for light colours, a trace for dark ones.
    dark = sum(hex_lin(p["color"])[:3]) / 3 < 0.1
    for b in (body_bsdf, collar_bsdf):
        if "Sheen Weight" in b.inputs:
            b.inputs["Sheen Weight"].default_value = 0.08 if dark else 0.3
        if "Specular IOR Level" in b.inputs:
            b.inputs["Specular IOR Level"].default_value = 0.08 if dark else 0.25
    for v in VIEWS:
        pivot.rotation_euler = (0, 0, math.radians(-VIEW[v]))
        scene.render.filepath = os.path.join(out_dir, f"{p['slug']}-{v}.png")
        bpy.ops.render.render(write_still=True)
        print("[stills] wrote", scene.render.filepath, flush=True)
