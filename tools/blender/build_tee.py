"""K-SANA crew-neck tee: flat pattern -> sewn + draped cloth sim -> GLB + UV contract.

Run headless:
  /Applications/Blender.app/Contents/MacOS/Blender --factory-startup -b -P tools/blender/build_tee.py -- [options]

Options (all optional):
  --h 0.0085          mesh edge length in metres (sim density == export density)
  --frames 150        simulation length
  --cache DIR         folder for the sim cache (.npy). Re-running with the same pattern
                      skips the simulation and only redoes collar / hems / export.
  --resim             ignore the cache
  --out PATH          GLB path        (default public/models/tee.glb)
  --json PATH         contract path   (default public/models/tee.json)
  --blend PATH        also save a .blend with the tee + collision form (debugging)

Construction
  * Pattern is a flat-lay T: front and back panels with set-in sleeves. The sleeve is one piece
    folded on the over-arm line, so the only real seams are shoulder, over-arm fold, underarm,
    side and armhole. Front/back are meshed with a constrained Delaunay triangulation.
  * UVs come straight from the flat pattern (1.12 m per UV unit, same in U and V).
  * Front panel hangs in front of a simple torso + arm collision form, back panel behind it,
    seams are closed with cloth sewing springs, then the arms drop to their final angle and
    the garment settles under gravity.
  * After the sim: seams welded, hem allowances folded to the inside, rib collar band built on
    the neck edge, area-weighted normals, GLB export (+Y up, front facing +Z).

Blender frame: Z up, front of the shirt faces -Y, metres, origin at the chest centre.
"""
import bpy, bmesh, sys, os, json, math, time, hashlib
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))


def arg(name, default, cast=str):
    av = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if name in av:
        i = av.index(name)
        if cast is bool:
            return True
        return cast(av[i + 1])
    return default


H = arg("--h", 0.0085, float)
FRAMES = arg("--frames", 150, int)
CACHE = arg("--cache", os.path.join(HERE, ".cache"))
RESIM = arg("--resim", False, bool)
OUT_GLB = arg("--out", os.path.join(ROOT, "public", "models", "tee.glb"))
OUT_JSON = arg("--json", os.path.join(ROOT, "public", "models", "tee.json"))
OUT_BLEND = arg("--blend", "")

# ----------------------------------------------------------------------------- pattern (metres)
# Pattern space: x across (viewer's right is +x when looking at the front), z up, hem at z = 0.
HALF_CHEST = 0.27          # pit to pit 54 cm
LENGTH = 0.72              # high point shoulder (HPS) to hem
HPS_X = 0.098              # half neck width, seam to seam
NECK_DROP_F = 0.092        # HPS down to the collar seam at centre front
NECK_DROP_B = 0.022
SH_X = 0.235               # shoulder point (47 cm across)
SH_DROP = 0.045
PIT_DROP = 0.258           # HPS down to the underarm point
SLEEVE_ANGLE = math.radians(21.0)   # flat-lay over-arm line, below horizontal
SLEEVE_LEN = 0.205
SLEEVE_OPEN = 0.18         # flat width of the sleeve opening
COLLAR_W = 0.02
HEM_ALLOW = 0.022          # hem allowance folded to the inside
Z0 = 0.45                  # pattern z that becomes world z = 0 (chest centre)

# ----------------------------------------------------------------------------- UV layout
MPU = 1.12                 # metres per UV unit, U and V (square texture)
FRONT_UC, BACK_UC = 0.25, 0.75
BODY_HEM_V = 0.012 + HEM_ALLOW / MPU
SLEEVE_HEM_V = 0.700 + HEM_ALLOW / MPU
SLEEVE_TOP_V = SLEEVE_HEM_V + SLEEVE_LEN / MPU
SLEEVE_R_UC, SLEEVE_L_UC = 0.25, 0.75      # wearer's right sleeve above the front panel
COLLAR_V0 = 0.935                           # collar strip: seam edge at V0, runs up
COLLAR_UC = 0.5

# ----------------------------------------------------------------------------- body + sim
ARM_START = math.radians(21.0)   # arms match the flat sleeve while seams close
ARM_END = math.radians(43.0)     # final "relaxed" angle below horizontal
PIVOT = (0.185, 0.0, 0.635)      # shoulder joint, pattern z
LIFT = 0.03                      # garment starts this far above its seat on the shoulders
GAP = 0.165                      # panels start this far in front of / behind the body axis
F_SEW, F_ARM0, F_ARM1 = 22, 24, 75


def log(*a):
    print("[tee]", *a, flush=True)


# ============================================================================= pattern geometry
def resample(poly, h):
    poly = np.asarray(poly, float)
    d = np.linalg.norm(np.diff(poly, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(d)])
    n = max(1, int(round(s[-1] / h)))
    t = np.linspace(0, s[-1], n + 1)
    out = np.stack([np.interp(t, s, poly[:, 0]), np.interp(t, s, poly[:, 1])], 1)
    out[0], out[-1] = poly[0], poly[-1]
    return out


def bezier(p0, p1, p2, p3, n=64):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = map(np.asarray, (p0, p1, p2, p3))
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


def key_points():
    hps = np.array([HPS_X, LENGTH])
    sp = np.array([SH_X, LENGTH - SH_DROP])
    pit = np.array([HALF_CHEST, LENGTH - PIT_DROP])
    d = np.array([math.cos(SLEEVE_ANGLE), -math.sin(SLEEVE_ANGLE)])
    nin = np.array([-math.sin(SLEEVE_ANGLE), -math.cos(SLEEVE_ANGLE)])
    ht = sp + SLEEVE_LEN * d
    hb = ht + SLEEVE_OPEN * nin
    return hps, sp, pit, ht, hb, d, nin


def armhole_curve():
    hps, sp, pit, ht, hb, d, nin = key_points()
    return bezier(sp, sp + [-0.011, -0.065], pit + [-0.048, 0.028], pit)


def chain_right(front):
    hps, sp, pit, ht, hb, d, nin = key_points()
    drop = NECK_DROP_F if front else NECK_DROP_B
    t = np.linspace(0, math.pi / 2, 48)
    neck = np.stack([HPS_X * np.cos(t), LENGTH - drop * np.sin(t)], 1)
    segs = [
        ("hem", [[0, 0], [HALF_CHEST, 0]]),
        ("side", [[HALF_CHEST, 0], pit]),
        ("under", [pit, hb]),
        ("shem", [hb, ht]),
        ("over", [ht, sp]),
        ("shoulder", [sp, hps]),
        ("neck", neck),
    ]
    return [(n, resample(p, H)) for n, p in segs]


def inside(pts, poly):
    x, y = pts[:, 0], pts[:, 1]
    res = np.zeros(len(pts), bool)
    q = np.roll(poly, -1, axis=0)
    for (px, py), (qx, qy) in zip(poly, q):
        if py == qy:
            continue
        c = ((py > y) != (qy > y)) & (x < (qx - px) * (y - py) / (qy - py) + px)
        res ^= c
    return res


def seg_dist(pts, a, b):
    ab = b - a
    t = np.clip(((pts - a) @ ab) / max(ab @ ab, 1e-18), 0, 1)
    return np.linalg.norm(pts - (a + t[:, None] * ab), axis=1)


def build_panel(front):
    """Mesh one T panel. Returns 2D verts, tris (CCW in x,z), seam index lists, face regions."""
    chain = chain_right(front)
    bpts, segs = [], {}
    for name, pts in chain:
        ids = []
        for k, p in enumerate(pts):
            if k == 0 and bpts:
                ids.append(len(bpts) - 1)
            else:
                bpts.append(p.copy())
                ids.append(len(bpts) - 1)
        segs[(name, "R")] = ids
    for name, pts in reversed(chain):
        m = pts[::-1].copy()
        m[:, 0] *= -1
        ids = []
        for k, p in enumerate(m):
            if k == 0:
                ids.append(len(bpts) - 1)
            elif name == "hem" and k == len(m) - 1:
                ids.append(0)
            else:
                bpts.append(p)
                ids.append(len(bpts) - 1)
        segs[(name, "L")] = ids[::-1]
    nb = len(bpts)
    verts = [np.asarray(p, float) for p in bpts]
    edges = [(i, (i + 1) % nb) for i in range(nb)]
    cons = [(np.asarray(verts[a]), np.asarray(verts[b])) for a, b in edges]

    arm = {}
    for side, sx in (("R", 1), ("L", -1)):
        c = resample(armhole_curve(), H)
        c[:, 0] *= sx
        ids = [segs[("shoulder", side)][0]]
        for p in c[1:-1]:
            verts.append(p)
            ids.append(len(verts) - 1)
        ids.append(segs[("side", side)][-1])
        arm[side] = ids
        for a, b in zip(ids[:-1], ids[1:]):
            edges.append((a, b))
            cons.append((verts[a], verts[b]))

    # interior: hexagonal grid, symmetric about x = 0
    poly = np.array(bpts)
    rows = np.arange(poly[:, 1].min(), poly[:, 1].max() + H, H * math.sqrt(3) / 2)
    nx = int(math.ceil(poly[:, 0].max() / H)) + 2
    pts = []
    for r, zz in enumerate(rows):
        off = 0.0 if r % 2 == 0 else H / 2
        xs = off + np.arange(-nx, nx + 1) * H
        if r % 2:
            xs = np.concatenate([xs, -xs])
        pts.append(np.stack([xs, np.full_like(xs, zz + 0.37 * H)], 1))
    pts = np.unique(np.round(np.concatenate(pts), 7), axis=0)
    pts = pts[inside(pts, poly)]
    dmin = np.full(len(pts), 1e9)
    for a, b in cons:
        dmin = np.minimum(dmin, seg_dist(pts, a, b))
    pts = pts[dmin > 0.62 * H]
    n_fixed = len(verts)
    verts = np.concatenate([np.array(verts), pts])

    res = delaunay_2d_cdt([Vector(v) for v in verts], edges, [list(range(nb))], 1, 1e-7)
    ov, _, of, orig_v = res[0], res[1], res[2], res[3]
    assert len(ov) == len(verts), (len(ov), len(verts))
    remap = np.array([o[0] for o in orig_v])
    tris = np.array([[remap[i] for i in f] for f in of])
    assert tris.shape[1] == 3

    # relax free interior verts a little (boundary + armhole stay put)
    free = np.zeros(len(verts), bool)
    free[n_fixed:] = True
    nbr_sum = np.zeros_like(verts)
    for _ in range(6):
        nbr_sum[:] = 0
        cnt = np.zeros(len(verts))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(nbr_sum, tris[:, a], verts[tris[:, b]])
            np.add.at(nbr_sum, tris[:, b], verts[tris[:, a]])
            np.add.at(cnt, tris[:, a], 1)
            np.add.at(cnt, tris[:, b], 1)
        new = nbr_sum / np.maximum(cnt, 1)[:, None]
        verts[free] = 0.5 * verts[free] + 0.5 * new[free]

    a, b, c = verts[tris[:, 0]], verts[tris[:, 1]], verts[tris[:, 2]]
    area = 0.5 * ((b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]))
    tris[area < 0] = tris[area < 0][:, ::-1]
    assert np.abs(area).min() > 1e-9, "degenerate triangle in pattern"

    # regions: 0 body, 1 sleeve on +x (wearer's left), 2 sleeve on -x (wearer's right)
    cen = (a + b + c) / 3
    region = np.zeros(len(tris), int)
    sl = np.concatenate([verts[arm["R"]], verts[segs[("under", "R")]][1:],
                         verts[segs[("shem", "R")]][1:], verts[segs[("over", "R")]][1:-1]])
    region[inside(cen, sl)] = 1
    region[inside(cen * [-1, 1], sl)] = 2
    return dict(verts=verts, tris=tris, segs=segs, arm=arm, region=region, nb=nb)


def pattern_uv(p, region, front):
    """UV for pattern point(s) p (n,2) in the given region of the front/back panel."""
    hps, sp, pit, ht, hb, d, nin = key_points()
    p = np.atleast_2d(p)
    if region == 0:
        uc = FRONT_UC if front else BACK_UC
        sx = 1.0 if front else -1.0
        return np.stack([uc + sx * p[:, 0] / MPU, BODY_HEM_V + p[:, 1] / MPU], 1)
    q = p.copy()
    if region == 2:
        q[:, 0] *= -1                      # fold onto the +x sleeve frame
    s = (q - sp) @ d
    t = (q - sp) @ nin
    if region == 1:                        # wearer's left: front half on the left of the island
        u = SLEEVE_L_UC + (-t if front else t) / MPU
    else:                                  # wearer's right: front half on the right
        u = SLEEVE_R_UC + (t if front else -t) / MPU
    return np.stack([u, SLEEVE_TOP_V - s / MPU], 1)


# ============================================================================= collision form
def loft(rings, flip=False):
    """rings: (nr, n, 3) -> verts, quad faces (+ end caps), outward for CCW rings going 'up'."""
    nr, n, _ = rings.shape
    verts = rings.reshape(-1, 3)
    faces = []
    for i in range(nr - 1):
        for j in range(n):
            k = (j + 1) % n
            f = (i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j)
            faces.append(f[::-1] if flip else f)
    b = list(range(n))
    t = [(nr - 1) * n + j for j in range(n)]
    faces.append(b if flip else b[::-1])
    faces.append(t[::-1] if flip else t)
    return verts, faces


def smooth1d(a, it=3):
    a = a.copy()
    for _ in range(it):
        a[1:-1] = 0.25 * a[:-2] + 0.5 * a[1:-1] + 0.25 * a[2:]
    return a


def make_torso():
    #            z       half-width  half-depth
    keys = np.array([
        [-0.20, 0.165, 0.115],
        [0.00, 0.170, 0.120],     # hip at hem level
        [0.20, 0.150, 0.108],     # waist
        [0.33, 0.158, 0.118],
        [0.45, 0.172, 0.132],     # chest ~96 cm
        [0.53, 0.180, 0.128],
        [0.60, 0.190, 0.112],
        [0.645, 0.200, 0.094],
        [0.672, 0.202, 0.078],
        [0.690, 0.168, 0.068],
        [0.705, 0.128, 0.062],
        [0.718, 0.092, 0.059],
        [0.732, 0.064, 0.057],
        [0.755, 0.055, 0.055],
        [0.84, 0.052, 0.054],
    ])
    zs = np.arange(keys[0, 0], keys[-1, 0] + 1e-9, 0.006)
    a = smooth1d(np.interp(zs, keys[:, 0], keys[:, 1]), 4)
    b = smooth1d(np.interp(zs, keys[:, 0], keys[:, 2]), 4)
    n = 96
    th = np.linspace(0, 2 * math.pi, n, endpoint=False)
    e = 2.0 / 2.35
    cx = np.sign(np.cos(th)) * np.abs(np.cos(th)) ** e
    sy = np.sign(np.sin(th)) * np.abs(np.sin(th)) ** e
    rings = np.stack([np.stack([ai * cx, bi * sy, np.full(n, zi - Z0)], 1) for ai, bi, zi in zip(a, b, zs)])
    return loft(rings)


def make_arm(sign):
    r0, r1, L = 0.054, 0.046, 0.36
    s = np.concatenate([np.linspace(-r0 * 0.995, 0, 10)[:-1], np.linspace(0, L, 40),
                        L + r1 * np.sin(np.linspace(0, math.pi / 2 * 0.98, 8))[1:]])
    r = np.where(s < 0, np.sqrt(np.maximum(r0 ** 2 - s ** 2, 0)),
                 np.where(s <= L, r0 + (r1 - r0) * np.clip(s / L, 0, 1),
                          np.sqrt(np.maximum(r1 ** 2 - (s - L) ** 2, 0))))
    n = 40
    ph = np.linspace(0, 2 * math.pi, n, endpoint=False)
    rings = np.stack([np.stack([np.full(n, sign * si), ri * np.cos(ph), ri * np.sin(ph)], 1) for si, ri in zip(s, r)])
    return loft(rings, flip=(sign < 0))


def new_obj(name, verts, edges, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [tuple(e) for e in edges], [tuple(int(i) for i in f) for f in faces])
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


# ============================================================================= build pattern
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
t0 = time.time()
PF, PB = build_panel(True), build_panel(False)
nf, nbk = len(PF["verts"]), len(PB["verts"])
log(f"pattern: front {nf} v / {len(PF['tris'])} t, back {nbk} v / {len(PB['tris'])} t, h={H}")

pat = np.concatenate([PF["verts"], PB["verts"]])               # pattern coords of every sim vert
is_front_v = np.concatenate([np.ones(nf, bool), np.zeros(nbk, bool)])
tris = np.concatenate([PF["tris"], PB["tris"][:, ::-1] + nf])  # back faces flipped -> normal +Y
region = np.concatenate([PF["region"], PB["region"]])
is_front_f = np.concatenate([np.ones(len(PF["tris"]), bool), np.zeros(len(PB["tris"]), bool)])

# per-corner UVs from the flat pattern
uv = np.zeros((len(tris), 3, 2))
for fr in (True, False):
    for rg in (0, 1, 2):
        m = (is_front_f == fr) & (region == rg)
        if m.any():
            uv[m] = pattern_uv(pat[tris[m].ravel()], rg, fr).reshape(-1, 3, 2)

# seam pairs front <-> back
pairs = []
for name in ("side", "under", "over", "shoulder"):
    for side in ("R", "L"):
        a, b = PF["segs"][(name, side)], PB["segs"][(name, side)]
        assert len(a) == len(b)
        pairs += list(zip(a, [j + nf for j in b]))
pairs = sorted(set(pairs))
log(f"{len(pairs)} sewing springs")

rest = np.stack([pat[:, 0], np.where(is_front_v, -GAP, GAP), pat[:, 1] - Z0 + LIFT], 1)

sig = hashlib.md5(json.dumps([H, FRAMES, HALF_CHEST, LENGTH, HPS_X, NECK_DROP_F, NECK_DROP_B, SH_X, SH_DROP,
                              PIT_DROP, SLEEVE_ANGLE, SLEEVE_LEN, SLEEVE_OPEN, ARM_END, len(rest),
                              arg("--tag", "")]).encode()).hexdigest()[:10]
cache_file = os.path.join(CACHE, f"sim_{sig}.npy")

# ============================================================================= simulate
torso = new_obj("form_torso", *(lambda v, f: (v, [], f))(*make_torso()))
arms = []
for sgn in (1, -1):
    v, f = make_arm(sgn)
    ob = new_obj("form_arm_L" if sgn > 0 else "form_arm_R", v, [], f)
    ob.location = (sgn * PIVOT[0], PIVOT[1], PIVOT[2] - Z0)
    ob.rotation_euler = (0, sgn * ARM_START, 0)
    arms.append((ob, sgn))
for ob in [torso] + [a for a, _ in arms]:
    ob.modifiers.new("Collision", "COLLISION")
    ob.collision.thickness_outer = 0.004
    ob.collision.thickness_inner = 0.02
    ob.collision.cloth_friction = 18.0
    ob.collision.damping = 0.4
    for p in ob.data.polygons:
        p.use_smooth = True

if os.path.exists(cache_file) and not RESIM:
    X = np.load(cache_file)
    log("loaded sim cache", cache_file)
else:
    cloth = new_obj("tee_sim", rest, pairs, tris)
    vg = cloth.vertex_groups.new(name="stiff")
    w = np.zeros(len(rest))
    for P_, offs in ((PF, 0), (PB, nf)):
        for side in ("R", "L"):
            for i in P_["segs"][("neck", side)]:
                w[i + offs] = 1.0
    hemd = np.minimum(pat[:, 1], 1e9)
    w = np.maximum(w, np.clip(1 - pat[:, 1] / 0.02, 0, 1) * 0.6)
    hps, sp, pit, ht, hb, d_, nin = key_points()
    s_along = (np.abs(pat[:, [0]]) * [1, 0] + pat[:, [1]] * [0, 1] - sp) @ d_
    in_sleeve = np.zeros(len(rest), bool)
    in_sleeve[np.unique(tris[region > 0])] = True
    w = np.maximum(w, np.where(in_sleeve, np.clip(1 - (SLEEVE_LEN - s_along) / 0.02, 0, 1) * 0.6, 0))
    for i in np.nonzero(w > 0)[0]:
        vg.add([int(i)], float(w[i]), "REPLACE")

    scene.frame_start, scene.frame_end = 1, FRAMES
    scene.render.fps = 24
    mod = cloth.modifiers.new("Cloth", "CLOTH")
    s, c = mod.settings, mod.collision_settings
    s.quality = arg("--quality", 12, int)
    s.mass = 0.3
    s.air_damping = 1.5
    s.bending_model = "ANGULAR"
    s.tension_stiffness = arg("--tension", 18.0, float)
    s.compression_stiffness = arg("--tension", 18.0, float)
    s.shear_stiffness = arg("--shear", 6.0, float)
    s.bending_stiffness = arg("--bend", 0.6, float)
    s.tension_damping = 6.0
    s.compression_damping = 6.0
    s.shear_damping = 6.0
    s.bending_damping = 0.6
    s.vertex_group_structural_stiffness = "stiff"
    s.tension_stiffness_max = s.tension_stiffness * 4
    s.compression_stiffness_max = s.compression_stiffness * 4
    s.vertex_group_bending = "stiff"
    s.bending_stiffness_max = s.bending_stiffness * 4
    s.use_sewing_springs = True
    s.sewing_force_max = arg("--sew", 0.0, float)
    c.use_collision = True
    c.collision_quality = 4
    c.distance_min = 0.004
    c.friction = 14.0
    c.use_self_collision = True
    c.self_distance_min = min(0.003, H * 0.4)
    c.self_friction = 6.0
    mod.point_cache.frame_start, mod.point_cache.frame_end = 1, FRAMES

    ew = s.effector_weights
    for f, g in ((1, 0.0), (F_SEW - 6, 0.0), (F_SEW + 8, 1.0)):
        ew.gravity = g
        ew.keyframe_insert("gravity", frame=f)
    for ob, sgn in arms:
        for f, ang in ((1, ARM_START), (F_ARM0, ARM_START), (F_ARM1, ARM_END)):
            ob.rotation_euler = (0, sgn * ang, 0)
            ob.keyframe_insert("rotation_euler", index=1, frame=f)

    pa = np.array(pairs)
    co = np.empty(len(rest) * 3)
    for f in range(1, FRAMES + 1):
        scene.frame_set(f)
        if f % 10 == 0 or f in (F_SEW, FRAMES):
            ev = cloth.evaluated_get(bpy.context.evaluated_depsgraph_get())
            ev.data.vertices.foreach_get("co", co)
            Xf = co.reshape(-1, 3)
            gap = np.linalg.norm(Xf[pa[:, 0]] - Xf[pa[:, 1]], axis=1)
            log(f"frame {f:3d}  seam gap max {gap.max()*1000:6.1f} mm  mean {gap.mean()*1000:5.1f} mm  "
                f"z[{Xf[:,2].min():.3f},{Xf[:,2].max():.3f}]  g={ew.gravity:.2f} arm={math.degrees(arms[0][0].rotation_euler.y):.0f}  {time.time()-t0:.0f}s")
    ev = cloth.evaluated_get(bpy.context.evaluated_depsgraph_get())
    ev.data.vertices.foreach_get("co", co)
    X = co.reshape(-1, 3).copy()
    os.makedirs(CACHE, exist_ok=True)
    np.save(cache_file, X)
    bpy.data.objects.remove(cloth)

for ob, sgn in arms:                      # leave the form in its final pose for the debug .blend
    ob.animation_data_clear()
    ob.rotation_euler = (0, sgn * ARM_END, 0)

# ============================================================================= weld seams
pa = np.array(pairs)
gap = np.linalg.norm(X[pa[:, 0]] - X[pa[:, 1]], axis=1)
log(f"final seam gap: max {gap.max()*1000:.2f} mm, mean {gap.mean()*1000:.2f} mm")
if gap.max() > 0.006:
    log("WARNING: seams did not fully close")
parent = np.arange(len(X))
X[pa[:, 0]] = 0.5 * (X[pa[:, 0]] + X[pa[:, 1]])
parent[pa[:, 1]] = pa[:, 0]
used = np.unique(parent)
new_id = -np.ones(len(X), int)
new_id[used] = np.arange(len(used))
V = X[used]
F = new_id[parent[tris]]
UV = uv
pat_w = pat[used]
log(f"welded: {len(V)} verts, {len(F)} tris")

V[:, 0] -= 0.5 * (V[:, 0].min() + V[:, 0].max())   # centre on X


def vnormals(V, F):
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])     # area weighted
    n = np.zeros_like(V)
    for k in range(3):
        np.add.at(n, F[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None], fn


def boundary_loops(F):
    """Ordered boundary loops as lists of (vertex, face, corner-in-face) following face winding."""
    e = {}
    for fi, f in enumerate(F):
        for k in range(3):
            a, b = int(f[k]), int(f[(k + 1) % 3])
            e[(a, b)] = (fi, k)
    nxt = {a: (b, fi, k) for (a, b), (fi, k) in e.items() if (b, a) not in e}
    loops, seen = [], set()
    for start in nxt:
        if start in seen:
            continue
        loop, v = [], start
        while v not in seen:
            seen.add(v)
            b, fi, k = nxt[v]
            loop.append((v, fi, k))
            v = b
        loops.append(loop)
    return loops


# light fairing: removes triangle-scale jitter without touching the folds
SMOOTH_IT = arg("--smooth", 2, int)
for _ in range(SMOOTH_IT):
    acc = np.zeros_like(V)
    cnt = np.zeros(len(V))
    for a, b in ((0, 1), (1, 2), (2, 0)):
        np.add.at(acc, F[:, a], V[F[:, b]])
        np.add.at(acc, F[:, b], V[F[:, a]])
        np.add.at(cnt, F[:, a], 1)
        np.add.at(cnt, F[:, b], 1)
    V = 0.65 * V + 0.35 * acc / cnt[:, None]

N, _ = vnormals(V, F)
loops = boundary_loops(F)
assert len(loops) == 4, f"expected 4 open edges (neck, hem, 2 sleeves), found {len(loops)}"
mz = [np.mean([V[v][2] for v, _, _ in L]) for L in loops]
order = np.argsort(mz)
hem_loop = loops[order[0]]
neck_loop = loops[order[-1]]
sleeve_loops = [loops[order[1]], loops[order[2]]]

bvh = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(int(i) for i in f) for f in F])
all_V = [V]
all_F = [F]
all_UV = [UV]
all_mat = [np.zeros(len(F), int)]
vcount = len(V)


def loop_frames(loop):
    """Per loop vertex: position, unit normal, unit in-surface direction pointing off the cloth."""
    ids = np.array([v for v, _, _ in loop])
    P = V[ids]
    n = N[ids]
    tan = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    tan /= np.linalg.norm(tan, axis=1)[:, None]
    o = np.cross(tan, n)
    # face winding makes the boundary run with the cloth on its left -> cross(tan, n) points off the cloth
    third = np.array([V[F[fi][(k + 2) % 3]] for _, fi, k in loop])
    if np.mean(np.einsum("ij,ij->i", o, third - P)) > 0:
        o = -o
    for _ in range(3):
        o = 0.25 * np.roll(o, 1, 0) + 0.5 * o + 0.25 * np.roll(o, -1, 0)
    o -= np.einsum("ij,ij->i", o, n)[:, None] * n
    o /= np.linalg.norm(o, axis=1)[:, None]
    return ids, P, n, o


def add_strip(rings, ring_uv, loop_closed_uv, mat):
    """rings: list of (n,3) arrays or index arrays (existing verts); ring_uv: list of (n,2,2) per-edge
    corner UVs (start, end of each loop edge). Adds quads between consecutive rings."""
    global vcount
    n = len(rings[0][1])
    idx = []
    for kind, data in rings:
        if kind == "idx":
            idx.append(np.asarray(data))
        else:
            all_V.append(np.asarray(data))
            idx.append(np.arange(vcount, vcount + n))
            vcount += n
    f, u = [], []
    for r in range(len(rings) - 1):
        a0, a1 = idx[r], np.roll(idx[r], -1)
        b0, b1 = idx[r + 1], np.roll(idx[r + 1], -1)
        ua0, ua1 = ring_uv[r][:, 0], ring_uv[r][:, 1]
        ub0, ub1 = ring_uv[r + 1][:, 0], ring_uv[r + 1][:, 1]
        # boundary runs a0 -> a1 with cloth on the left; the strip continues on the right
        f.append(np.stack([a0, b0, a1], 1)); u.append(np.stack([ua0, ub0, ua1], 1))
        f.append(np.stack([a1, b0, b1], 1)); u.append(np.stack([ua1, ub0, ub1], 1))
    f = np.concatenate(f)
    all_F.append(f)
    all_UV.append(np.concatenate(u))
    all_mat.append(np.full(len(f), mat))


def surf(p, nref):
    loc, nor, _, _ = bvh.find_nearest(Vector(p))
    nor = np.array(nor)
    if nor @ nref < 0:
        nor = -nor
    return np.array(loc), nor


# ----------------------------------------------------------------------------- folded hems
T_FOLD = 0.0020
for loop in [hem_loop] + sleeve_loops:
    ids, P, n, o = loop_frames(loop)
    uv0 = np.array([UV[fi][k] for _, fi, k in loop])              # corner UV at each loop edge start
    uv1 = np.array([UV[fi][(k + 1) % 3] for _, fi, k in loop])    # ... and at its end
    base = np.stack([uv0, uv1], 1)
    rings = [("idx", ids)]
    ruv = [base]
    for along, down, dist in ((0.0010, 0.0009, 0.0014), (0.0006, T_FOLD, 0.0030)):
        rings.append(("pos", P + o * along - n * down))
        ruv.append(base - [0, dist / MPU])
    for back, dist in ((0.008, 0.011), (HEM_ALLOW - 0.002, HEM_ALLOW)):
        R = np.zeros_like(P)
        for i in range(len(P)):
            q, nq = surf(P[i] - o[i] * back, n[i])
            R[i] = q - nq * T_FOLD
        rings.append(("pos", R))
        ruv.append(base - [0, dist / MPU])
    add_strip(rings, ruv, None, 0)

# ----------------------------------------------------------------------------- rib collar
ids, P, n, o = loop_frames(neck_loop)
start = int(np.argmax(P[:, 1] - 0.001 * np.abs(P[:, 0])))          # centre back
ids, P, n, o = (np.roll(a, -start, 0) for a in (ids, P, n, o))
lift = np.array([0, 0, 1.0])
o = o + 0.30 * lift                                               # rib stands up slightly towards the neck
o /= np.linalg.norm(o, axis=1)[:, None]
pr = pat_w[ids]                                                   # rest length along the neckline
seg = np.linalg.norm(np.roll(pr, -1, 0) - pr, axis=1)
# across the two HPS welds the pattern coords jump between panels; use 3D length there
seg3 = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1)
seg = np.where(seg > 3 * H, seg3, seg)
s_acc = np.concatenate([[0], np.cumsum(seg)])
neck_len = s_acc[-1]
u_a = COLLAR_UC - 0.5 * neck_len / MPU + s_acc[:-1] / MPU
u_b = COLLAR_UC - 0.5 * neck_len / MPU + s_acc[1:] / MPU
prof = [  # (along o, along n, v offset in metres)
    (0.0000, 0.0000, 0.0000),
    (0.0012, 0.0017, 0.0022),
    (0.0060, 0.0026, 0.0072),
    (0.0140, 0.0026, 0.0152),
    (0.0188, 0.0017, 0.0202),
    (0.0203, 0.0002, 0.0222),
    (0.0196, -0.0014, 0.0240),
    (0.0100, -0.0020, 0.0336),
    (0.0000, -0.0022, 0.0436),
]
rings, ruv = [], []
for along, up, voff in prof:
    rings.append(("pos", P + o * (along / 0.0203 * (COLLAR_W + 0.0003)) + n * up))
    v = np.full(len(P), COLLAR_V0 + voff / MPU)
    ruv.append(np.stack([np.stack([u_a, v], 1), np.stack([u_b, v], 1)], 1))
add_strip(rings, ruv, None, 1)
collar_uv_rect = [float(u_a[0]), COLLAR_V0, float(u_b[-1]), COLLAR_V0 + prof[-1][2] / MPU]

V = np.concatenate(all_V)
F = np.concatenate(all_F)
UV = np.concatenate(all_UV)
MAT = np.concatenate(all_mat)
N, FN = vnormals(V, F)
front_faces = np.nonzero(is_front_f)[0]
if FN[front_faces][:, 1].mean() > 0:
    log("flipping all faces (front normals pointed +Y)")
    F = F[:, ::-1].copy(); UV = UV[:, ::-1].copy(); N = -N
log(f"final mesh: {len(V)} verts, {len(F)} tris")
assert len(F) <= 40000, "over the 40k triangle budget; raise --h"

# ============================================================================= Blender mesh + export
me = bpy.data.meshes.new("tee")
me.from_pydata([tuple(v) for v in V], [], [tuple(int(i) for i in f) for f in F])
uvl = me.uv_layers.new(name="UVMap")
uvl.data.foreach_set("uv", UV.reshape(-1))
me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
for name, col in (("body", (0.80, 0.78, 0.74, 1)), ("collar", (0.78, 0.76, 0.72, 1))):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = col
    b.inputs["Roughness"].default_value = 0.9
    b.inputs["Metallic"].default_value = 0.0
    m.use_backface_culling = False
    me.materials.append(m)
me.polygons.foreach_set("material_index", MAT)
me.update()
me.normals_split_custom_set_from_vertices([tuple(v) for v in N])
tee = bpy.data.objects.new("tee", me)
scene.collection.objects.link(tee)

if OUT_BLEND:
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

for ob in [torso] + [a for a, _ in arms]:
    bpy.data.objects.remove(ob)
bpy.ops.object.select_all(action="DESELECT")
tee.select_set(True)
bpy.context.view_layer.objects.active = tee
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", use_selection=True, export_yup=True,
                          export_apply=True, export_normals=True, export_texcoords=True, export_tangents=False,
                          export_materials="EXPORT", export_draco_mesh_compression_enable=False,
                          export_animations=False, export_cameras=False, export_lights=False,
                          export_skins=False, export_morph=False, export_extras=False)

# ============================================================================= UV contract
hps, sp, pit, ht, hb, d_, nin = key_points()


def panel_contract(front):
    uc = FRONT_UC if front else BACK_UC
    drop = NECK_DROP_F if front else NECK_DROP_B
    v = lambda z: BODY_HEM_V + z / MPU
    return {
        "uvRect": [uc - HALF_CHEST / MPU, BODY_HEM_V, uc + HALF_CHEST / MPU, v(LENGTH)],
        "metresPerU": MPU, "metresPerV": MPU,
        "centreU": uc,
        "collarBottomUV": [uc, v(LENGTH - drop)],
        "chestCentreUV": [uc, v(LENGTH - PIT_DROP)],
        "shoulderTopV": v(LENGTH),
        "hemV": BODY_HEM_V,
        "hemAllowanceV": HEM_ALLOW / MPU,
        "mirroredInModelX": (not front),
        "note": ("+U is the viewer's right when looking at this panel from outside; +V is up the garment. "
                 "collarBottomUV is the collar seam at centre front/back; a print 'T cm below the collar' has its "
                 "top edge at collarBottomUV.v - T/100/metresPerV."),
    }


bw = math.hypot(*(pit - sp)) and float((pit - sp) @ nin)
sleeves = {}
for key, uc, front_sign in (("right", SLEEVE_R_UC, 1), ("left", SLEEVE_L_UC, -1)):
    sleeves[key] = {
        "uvRect": [uc - bw / MPU, SLEEVE_HEM_V, uc + bw / MPU, SLEEVE_TOP_V],
        "centreU": uc, "hemV": SLEEVE_HEM_V, "shoulderV": SLEEVE_TOP_V,
        "hemHalfWidthU": SLEEVE_OPEN / MPU, "frontDirU": front_sign,
        "hemAllowanceV": HEM_ALLOW / MPU,
        "note": "Wearer's %s sleeve, unfolded about the over-arm line (centreU). Hem is the bottom edge; "
                "the front half lies on the %s of centreU." % (key, "right" if front_sign > 0 else "left"),
    }
LABEL_T = 0.045
contract = {
    "model": "tee.glb",
    "units": "metres; glTF +Y up, front of the shirt faces +Z, origin at the chest centre",
    "texture": [2048, 2048],
    "metresPerUV": MPU,
    "front": panel_contract(True),
    "back": panel_contract(False),
    "sleeves": sleeves,
    "sleeveLabel": {
        "uv": [SLEEVE_R_UC + LABEL_T / MPU, SLEEVE_HEM_V],
        "sizeMetres": [0.020, 0.026],
        "anchor": "bottom-centre",
        "note": "Woven label on the wearer's right sleeve, front side: bottom edge on the sleeve hem, "
                "centred %.1f cm in front of the over-arm line, upright (+V points to the shoulder)." % (LABEL_T * 100),
    },
    "collar": {"uvRect": collar_uv_rect, "widthMetres": COLLAR_W,
               "note": "Rib band strip: U runs round the neck starting at centre back (centre front in the middle), "
                       "V runs from the seam over the top edge to the inside."},
    "stitch": {"fromEdgeMetres": 0.020, "rowGapMetres": 0.0022},
    "materials": ["body", "collar"],
    "triangles": int(len(F)), "vertices": int(len(V)),
    "bounds": {"min": [float(V[:, 0].min()), float(V[:, 2].min()), float(-V[:, 1].max())],
               "max": [float(V[:, 0].max()), float(V[:, 2].max()), float(-V[:, 1].min())],
               "note": "glTF axes (x right, y up, z towards viewer)"},
    "pattern": {"pitToPit": 2 * HALF_CHEST, "length": LENGTH, "neckWidth": 2 * HPS_X,
                "frontNeckDrop": NECK_DROP_F, "backNeckDrop": NECK_DROP_B, "sleeveLength": SLEEVE_LEN,
                "sleeveOpening": SLEEVE_OPEN, "shoulderToShoulder": 2 * SH_X},
}
with open(OUT_JSON, "w") as fh:
    json.dump(contract, fh, indent=2)
log(f"wrote {OUT_GLB} ({os.path.getsize(OUT_GLB)/1e6:.2f} MB) and {OUT_JSON}  total {time.time()-t0:.0f}s")
