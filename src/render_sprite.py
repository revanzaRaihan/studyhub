from __future__ import annotations

import math
import shutil
import sys
from pathlib import Path

import numpy as np

# Compatibility shim for pyrender on newer NumPy builds
if not hasattr(np, "infty"):
    np.infty = np.inf  # type: ignore[attr-defined]

import OpenGL.GL as gl
import pyglet
import pyrender
import trimesh
from PIL import Image
from pyrender.platforms.pyglet_platform import PygletPlatform

# Ensure sibling import works when running `python src/render_sprite.py`
sys.path.insert(0, str(Path(__file__).resolve().parent))
from sheet_packer import pack_sprite_sheet  # noqa: E402

ROOT_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT_DIR / "assets" / "models"
TEXTURES_DIR = ROOT_DIR / "assets" / "textures"
OUTPUT_SPRITES_DIR = ROOT_DIR / "output" / "sprites"
PUBLIC_SPRITES_DIR = ROOT_DIR / "public" / "sprites"
OUTPUT_ICONS_DIR = OUTPUT_SPRITES_DIR / "icons"
PUBLIC_ICONS_DIR = PUBLIC_SPRITES_DIR / "icons"

ANIMALS = ("cat", "dog", "snake", "mouse")
HATS = (
    "none",
    "cap",
    "party",
    "wizard",
    "crown",
    # 8 Achievement Pass Special Hats
    "sprout",
    "headphones",
    "propeller",
    "viking",
    "cowboy",
    "cyber",
    "astro",
    "halo",
)

# 8x8 color cells inside a 64x64 pixel-art atlas (8x8 pixels per swatch cell, crisp pixel detail)
PALETTE_SWATCHES: dict[str, tuple[int, int, int]] = {
    "skin_peach": (248, 212, 178),
    "shirt_cobalt": (56, 118, 214),
    "pants_navy": (32, 46, 78),
    "shoe_dark": (38, 34, 40),
    "eye_ink": (22, 22, 30),
    "eye_shine": (252, 252, 255),
    "blush_pink": (244, 148, 166),
    # Cat (warm ginger tabby + cream)
    "cat_main": (242, 154, 68),
    "cat_light": (253, 232, 198),
    "cat_ear": (235, 116, 134),
    # Dog (golden shiba + cream + dark nose)
    "dog_main": (218, 152, 78),
    "dog_light": (248, 235, 210),
    "dog_dark": (74, 52, 42),
    # Snake (emerald green + sunny belly)
    "snake_main": (74, 194, 108),
    "snake_light": (240, 228, 120),
    "snake_dark": (42, 134, 74),
    # Mouse (soft slate gray + pastel pink ears)
    "mouse_main": (166, 174, 192),
    "mouse_light": (236, 238, 245),
    "mouse_pink": (244, 162, 184),
    # Starter Hats
    "hat_cap_red": (226, 58, 66),
    "hat_cap_brim": (245, 245, 250),
    "hat_party_cyan": (58, 198, 240),
    "hat_party_yellow": (255, 224, 72),
    "hat_wizard_purple": (94, 62, 196),
    "hat_gold": (250, 204, 46),
    # Achievement Pass Hats & 3D Prize Icons
    "sprout_green": (92, 220, 78),
    "sprout_stem": (48, 146, 54),
    "headphone_band": (42, 46, 60),
    "headphone_neon": (255, 88, 188),
    "prop_blue": (52, 132, 244),
    "prop_green": (78, 208, 104),
    "viking_iron": (134, 146, 166),
    "viking_horn": (246, 238, 210),
    "cowboy_leather": (156, 88, 44),
    "cowboy_band": (86, 44, 22),
    "cyber_dark": (28, 30, 44),
    "cyber_visor": (255, 56, 212),
    "astro_white": (240, 245, 252),
    "astro_visor": (46, 218, 248),
    "chest_wood": (172, 98, 40),
    "chest_cobalt": (42, 118, 232),
    "silver_trim": (212, 222, 238),
    "present_red": (224, 44, 58),
    "gold_deep": (206, 146, 22),
}


class NoMSAAPygletPlatform(PygletPlatform):
    """Force sample_buffers=0, samples=0 on Windows/Desktop OpenGL for crisp aliased PS1 edges."""

    def init_context(self) -> None:
        pyglet.options["shadow_window"] = False
        conf = pyglet.gl.Config(
            depth_size=24,
            double_buffer=True,
            alpha_size=8,
            sample_buffers=0,
            samples=0,
        )
        self._window = pyglet.window.Window(
            config=conf,
            visible=False,
            resizable=False,
            width=self.viewport_width,
            height=self.viewport_height,
        )

    def make_current(self) -> None:
        super().make_current()
        gl.glDisable(gl.GL_MULTISAMPLE)


class PS1OffscreenRenderer:
    """Headless orthographic RGBA renderer with MSAA disabled and flat shading."""

    def __init__(self, width: int = 128, height: int = 128) -> None:
        self.width = width
        self.height = height
        self._platform = NoMSAAPygletPlatform(width, height)
        self._platform.init_context()
        self._platform.make_current()
        self._renderer = pyrender.Renderer(width, height)

    def render_rgba(self, scene: pyrender.Scene) -> Image.Image:
        self._platform.make_current()
        gl.glDisable(gl.GL_MULTISAMPLE)
        flags = pyrender.RenderFlags.OFFSCREEN | pyrender.RenderFlags.RGBA
        color, _ = self._renderer.render(scene, flags)

        # Enforce hard 1-bit pixel alpha and un-premultiply edge RGB so zero AA fringe remains
        rgba = color.astype(np.float32)
        alpha = rgba[:, :, 3:4]
        safe_a = np.maximum(alpha / 255.0, 1e-5)
        rgb = np.clip(rgba[:, :, :3] / safe_a, 0, 255)
        hard_mask = alpha >= 112.0
        out = np.zeros((self.height, self.width, 4), dtype=np.uint8)
        out[:, :, :3] = np.where(hard_mask, rgb, 0).astype(np.uint8)
        out[:, :, 3:4] = np.where(hard_mask, 255, 0).astype(np.uint8)
        return Image.fromarray(out, mode="RGBA")

    def delete(self) -> None:
        self._renderer.delete()
        self._platform.delete_context()


def build_pixel_palette_texture(tex_path: Path) -> tuple[Image.Image, dict[str, tuple[float, float]]]:
    """Generate a 64x64 pixel-art texture with subtle checker pixel dither per 8x8 cell."""
    tex_path.parent.mkdir(parents=True, exist_ok=True)
    img = Image.new("RGBA", (64, 64), (255, 255, 255, 255))
    px = img.load()
    uv_centers: dict[str, tuple[float, float]] = {}

    keys = list(PALETTE_SWATCHES.keys())
    for idx, name in enumerate(keys):
        r, g, b = PALETTE_SWATCHES[name]
        cx = (idx % 8) * 8
        cy = (idx // 8) * 8
        for dy in range(8):
            for dx in range(8):
                # Subtle retro PS1 2-tone pixel grain inside each swatch
                nudge = -7 if ((dx + dy) % 2 == 1 and dx not in (0, 7) and dy not in (0, 7)) else 0
                px[cx + dx, cy + dy] = (
                    max(0, min(255, r + nudge)),
                    max(0, min(255, g + nudge)),
                    max(0, min(255, b + nudge)),
                    255,
                )
        # Note PIL top-left vs OpenGL UV bottom-left (1 - v)
        u = (cx + 4.0) / 64.0
        v = 1.0 - ((cy + 4.0) / 64.0)
        uv_centers[name] = (u, v)

    img.save(tex_path, format="PNG")
    return img, uv_centers


def make_part(
    mesh: trimesh.Trimesh,
    uv_center: tuple[float, float],
    translate: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rotate_xyz: tuple[float, float, float] = (0.0, 0.0, 0.0),
    scale: tuple[float, float, float] = (1.0, 1.0, 1.0),
) -> tuple[np.ndarray, np.ndarray]:
    """Transform a low-poly primitive, unweld all faces for flat shading, and assign pixel UVs."""
    m = mesh.copy()
    m.apply_scale(scale)
    rx, ry, rz = rotate_xyz
    if rx != 0.0:
        m.apply_transform(trimesh.transformations.rotation_matrix(rx, [1, 0, 0]))
    if ry != 0.0:
        m.apply_transform(trimesh.transformations.rotation_matrix(ry, [0, 1, 0]))
    if rz != 0.0:
        m.apply_transform(trimesh.transformations.rotation_matrix(rz, [0, 0, 1]))
    m.apply_translation(translate)

    # Unweld every triangle so face normals are strictly unaveraged (PS1 flat facets!)
    tris = m.triangles.reshape(-1, 3)
    u0, v0 = uv_center
    # Span a tiny 4x4 texel quad inside the 8x8 swatch cell so pixel dither shows crisply
    du = 2.0 / 64.0
    tri_uv = np.tile(
        np.array([[u0 - du, v0 - du], [u0 + du, v0 - du], [u0, v0 + du]], dtype=np.float32),
        (len(m.triangles), 1),
    )
    return tris, tri_uv


def assemble_flat_mesh(
    parts: list[tuple[np.ndarray, np.ndarray]],
    tex_img: Image.Image,
) -> trimesh.Trimesh:
    verts = np.vstack([p[0] for p in parts])
    uvs = np.vstack([p[1] for p in parts])
    faces = np.arange(len(verts), dtype=np.int64).reshape(-1, 3)
    visual = trimesh.visual.TextureVisuals(uv=uvs, image=tex_img)
    return trimesh.Trimesh(vertices=verts, faces=faces, visual=visual, process=False)


def to_ps1_pyrender_mesh(mesh: trimesh.Trimesh, tex_img: Image.Image) -> pyrender.Mesh:
    """Convert flat-unwelded trimesh into a pyrender.Mesh with strict GL_NEAREST texture sampling."""
    nearest_sampler = pyrender.Sampler(
        magFilter=gl.GL_NEAREST,
        minFilter=gl.GL_NEAREST,
        wrapS=gl.GL_CLAMP_TO_EDGE,
        wrapT=gl.GL_CLAMP_TO_EDGE,
    )
    texture = pyrender.Texture(
        source=tex_img,
        source_channels="RGBA",
        sampler=nearest_sampler,
    )
    material = pyrender.MetallicRoughnessMaterial(
        baseColorTexture=texture,
        metallicFactor=0.0,
        roughnessFactor=1.0,
        alphaMode="OPAQUE",
    )
    return pyrender.Mesh.from_trimesh(mesh, material=material, smooth=False)


def cone_prim(sections: int = 6) -> trimesh.Trimesh:
    return trimesh.creation.cone(radius=0.5, height=1.0, sections=sections)


def cyl_prim(sections: int = 6) -> trimesh.Trimesh:
    return trimesh.creation.cylinder(radius=0.5, height=1.0, sections=sections)


def box_prim() -> trimesh.Trimesh:
    return trimesh.creation.box(extents=(1.0, 1.0, 1.0))


def ico_prim(subdivisions: int = 1) -> trimesh.Trimesh:
    return trimesh.creation.icosphere(subdivisions=subdivisions, radius=0.5)


def build_test_character(
    uv: dict[str, tuple[float, float]],
    tex_img: Image.Image,
) -> trimesh.Trimesh:
    """Procedural PS1/DS low-poly chibi test character (faceted head, blocky torso, limbs)."""
    parts = [
        # Chibi low-poly head
        make_part(ico_prim(1), uv["skin_peach"], (0.0, 0.42, 0.0), scale=(0.68, 0.64, 0.64)),
        # Pixel eyes + blush
        make_part(box_prim(), uv["eye_ink"], (-0.14, 0.43, 0.30), scale=(0.08, 0.11, 0.05)),
        make_part(box_prim(), uv["eye_ink"], (0.14, 0.43, 0.30), scale=(0.08, 0.11, 0.05)),
        make_part(box_prim(), uv["blush_pink"], (-0.22, 0.35, 0.28), scale=(0.09, 0.05, 0.04)),
        make_part(box_prim(), uv["blush_pink"], (0.22, 0.35, 0.28), scale=(0.09, 0.05, 0.04)),
        # Blocky torso
        make_part(cyl_prim(6), uv["shirt_cobalt"], (0.0, -0.04, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.46, 0.40, 0.44)),
        # Blocky arms
        make_part(box_prim(), uv["shirt_cobalt"], (-0.30, -0.02, 0.0), rotate_xyz=(0, 0, 0.25), scale=(0.14, 0.34, 0.14)),
        make_part(box_prim(), uv["shirt_cobalt"], (0.30, -0.02, 0.0), rotate_xyz=(0, 0, -0.25), scale=(0.14, 0.34, 0.14)),
        # Blocky legs & shoes
        make_part(box_prim(), uv["pants_navy"], (-0.11, -0.40, 0.0), scale=(0.15, 0.30, 0.16)),
        make_part(box_prim(), uv["pants_navy"], (0.11, -0.40, 0.0), scale=(0.15, 0.30, 0.16)),
        make_part(box_prim(), uv["shoe_dark"], (-0.11, -0.57, 0.04), scale=(0.17, 0.10, 0.23)),
        make_part(box_prim(), uv["shoe_dark"], (0.11, -0.57, 0.04), scale=(0.17, 0.10, 0.23)),
    ]
    return assemble_flat_mesh(parts, tex_img)


def add_hat_parts(
    hat: str,
    head_y: float,
    uv: dict[str, tuple[float, float]],
    frame_idx: int = 0,
) -> list[tuple[np.ndarray, np.ndarray]]:
    """Build low-poly hat meshes perched on top of the animal head (with per-hat 3D idle motion on frame 1)."""
    top_y = head_y + 0.28
    idle_alt = 1.0 if frame_idx == 1 else 0.0

    if hat == "none":
        return []
    if hat == "cap":
        return [
            make_part(ico_prim(1), uv["hat_cap_red"], (0.0, top_y + 0.02, 0.0), scale=(0.56, 0.28, 0.56)),
            make_part(box_prim(), uv["hat_cap_brim"], (0.0, top_y - 0.04, 0.25), rotate_xyz=(0.1, 0, 0), scale=(0.44, 0.06, 0.28)),
        ]
    if hat == "party":
        return [
            make_part(cone_prim(6), uv["hat_party_cyan"], (0.0, top_y - 0.02, 0.0), rotate_xyz=(-math.pi / 2, 0, 0), scale=(0.36, 0.36, 0.46)),
            make_part(ico_prim(0), uv["hat_party_yellow"], (0.0, top_y + 0.44, 0.0), scale=(0.14, 0.14, 0.14)),
        ]
    if hat == "wizard":
        return [
            make_part(cyl_prim(7), uv["hat_wizard_purple"], (0.0, top_y - 0.02, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.82, 0.82, 0.06)),
            make_part(cyl_prim(7), uv["hat_gold"], (0.0, top_y + 0.03, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.46, 0.46, 0.07)),
            make_part(cone_prim(6), uv["hat_wizard_purple"], (-0.02, top_y + 0.04, -0.02), rotate_xyz=(-math.pi / 2 - 0.14, 0, 0.12), scale=(0.44, 0.44, 0.52)),
        ]
    if hat == "crown":
        parts = [
            make_part(cyl_prim(6), uv["hat_gold"], (0.0, top_y + 0.03, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.46, 0.46, 0.14)),
        ]
        for angle in (0.0, math.pi / 2, math.pi, 1.5 * math.pi):
            sx = math.cos(angle) * 0.16
            sz = math.sin(angle) * 0.16
            parts.append(
                make_part(cone_prim(4), uv["hat_gold"], (sx, top_y + 0.09, sz), rotate_xyz=(-math.pi / 2, 0, 0), scale=(0.13, 0.13, 0.18))
            )
        return parts

    # --- 8 ACHIEVEMENT PASS SPECIAL HATS ---
    if hat == "sprout":
        flap = 0.24 * idle_alt
        return [
            make_part(cyl_prim(5), uv["sprout_stem"], (0.0, top_y + 0.08, 0.0), rotate_xyz=(math.pi / 2, 0, 0.08 - flap * 0.3), scale=(0.08, 0.08, 0.24)),
            make_part(box_prim(), uv["sprout_green"], (-0.14, top_y + 0.20 + flap * 0.06, 0.02), rotate_xyz=(0.18, 0.1, 0.48 - flap), scale=(0.24, 0.06, 0.14)),
            make_part(box_prim(), uv["sprout_green"], (0.14, top_y + 0.21 + flap * 0.06, -0.02), rotate_xyz=(-0.18, -0.1, -0.48 + flap), scale=(0.24, 0.06, 0.14)),
        ]

    if hat == "headphones":
        pulse = 0.025 * idle_alt
        return [
            # Top headband arch segments
            make_part(box_prim(), uv["headphone_band"], (0.0, top_y + 0.07, 0.0), scale=(0.64, 0.07, 0.14)),
            make_part(box_prim(), uv["headphone_band"], (-0.33, top_y - 0.08, 0.0), rotate_xyz=(0, 0, 0.14), scale=(0.08, 0.28, 0.14)),
            make_part(box_prim(), uv["headphone_band"], (0.33, top_y - 0.08, 0.0), rotate_xyz=(0, 0, -0.14), scale=(0.08, 0.28, 0.14)),
            # Chunky neon earcups over left & right sides of head
            make_part(cyl_prim(6), uv["headphone_neon"], (-0.35 - pulse, head_y + 0.02, 0.02), rotate_xyz=(0, math.pi / 2, 0), scale=(0.25, 0.25, 0.13)),
            make_part(cyl_prim(6), uv["headphone_neon"], (0.35 + pulse, head_y + 0.02, 0.02), rotate_xyz=(0, math.pi / 2, 0), scale=(0.25, 0.25, 0.13)),
            make_part(cyl_prim(6), uv["hat_party_cyan"], (-0.39 - pulse, head_y + 0.02, 0.02), rotate_xyz=(0, math.pi / 2, 0), scale=(0.15, 0.15, 0.06)),
            make_part(cyl_prim(6), uv["hat_party_cyan"], (0.39 + pulse, head_y + 0.02, 0.02), rotate_xyz=(0, math.pi / 2, 0), scale=(0.15, 0.15, 0.06)),
        ]

    if hat == "propeller":
        spin = (math.pi / 2.0) * frame_idx
        return [
            make_part(ico_prim(1), uv["prop_blue"], (0.0, top_y + 0.01, 0.0), scale=(0.54, 0.26, 0.54)),
            make_part(cyl_prim(6), uv["hat_party_yellow"], (0.0, top_y - 0.03, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.57, 0.57, 0.07)),
            make_part(cyl_prim(5), uv["silver_trim"], (0.0, top_y + 0.16, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.08, 0.08, 0.14)),
            make_part(box_prim(), uv["hat_cap_red"], (0.0, top_y + 0.22, 0.0), rotate_xyz=(0, spin, 0), scale=(0.52, 0.04, 0.10)),
            make_part(box_prim(), uv["prop_green"], (0.0, top_y + 0.23, 0.0), rotate_xyz=(0, spin + math.pi / 2, 0), scale=(0.44, 0.04, 0.09)),
            make_part(ico_prim(0), uv["hat_gold"], (0.0, top_y + 0.25, 0.0), scale=(0.10, 0.10, 0.10)),
        ]

    if hat == "viking":
        return [
            make_part(ico_prim(1), uv["viking_iron"], (0.0, top_y + 0.03, 0.0), scale=(0.58, 0.34, 0.58)),
            make_part(cyl_prim(7), uv["hat_gold"], (0.0, top_y - 0.04, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.61, 0.61, 0.08)),
            make_part(box_prim(), uv["hat_gold"], (0.0, top_y - 0.08, 0.29), scale=(0.08, 0.14, 0.06)),
            # Left & right curved low-poly ivory horns
            make_part(cone_prim(5), uv["viking_horn"], (-0.31, top_y + 0.08, 0.02), rotate_xyz=(-math.pi / 2, 0, 0.68), scale=(0.16, 0.16, 0.34)),
            make_part(cone_prim(5), uv["viking_horn"], (0.31, top_y + 0.08, 0.02), rotate_xyz=(-math.pi / 2, 0, -0.68), scale=(0.16, 0.16, 0.34)),
        ]

    if hat == "cowboy":
        tip = -0.08 * idle_alt
        return [
            # Wide curved Stetson brim + upturned side wings
            make_part(cyl_prim(8), uv["cowboy_leather"], (0.0, top_y - 0.03, 0.02), rotate_xyz=(math.pi / 2 + tip, 0, 0), scale=(0.86, 0.78, 0.06)),
            make_part(box_prim(), uv["cowboy_leather"], (-0.36, top_y + 0.02, 0.0), rotate_xyz=(tip, 0, 0.38), scale=(0.18, 0.06, 0.54)),
            make_part(box_prim(), uv["cowboy_leather"], (0.36, top_y + 0.02, 0.0), rotate_xyz=(tip, 0, -0.38), scale=(0.18, 0.06, 0.54)),
            # Hatband + pinched Stetson crown + sheriff star
            make_part(cyl_prim(7), uv["cowboy_band"], (0.0, top_y + 0.03, 0.0), rotate_xyz=(math.pi / 2 + tip, 0, 0), scale=(0.50, 0.52, 0.08)),
            make_part(cyl_prim(6), uv["cowboy_leather"], (0.0, top_y + 0.14, 0.0), rotate_xyz=(math.pi / 2 + tip, 0, 0), scale=(0.45, 0.48, 0.22)),
            make_part(ico_prim(0), uv["hat_gold"], (0.0, top_y + 0.06, 0.26), scale=(0.11, 0.11, 0.07)),
        ]

    if hat == "cyber":
        visor_c = uv["astro_visor"] if frame_idx == 1 else uv["cyber_visor"]
        return [
            # Futuristic tech headband + glowing AR visor + twin side cyber fins
            make_part(cyl_prim(7), uv["cyber_dark"], (0.0, top_y - 0.06, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.64, 0.64, 0.13)),
            make_part(box_prim(), visor_c, (0.0, top_y - 0.07, 0.27), rotate_xyz=(0.06, 0, 0), scale=(0.54, 0.15, 0.14)),
            make_part(box_prim(), uv["hat_gold"], (0.0, top_y - 0.01, 0.28), scale=(0.56, 0.04, 0.15)),
            make_part(cone_prim(4), uv["cyber_visor"], (-0.33, top_y + 0.06, -0.04), rotate_xyz=(-math.pi / 2 + 0.3, 0, 0.22), scale=(0.11, 0.14, 0.28)),
            make_part(cone_prim(4), uv["cyber_visor"], (0.33, top_y + 0.06, -0.04), rotate_xyz=(-math.pi / 2 + 0.3, 0, -0.22), scale=(0.11, 0.14, 0.28)),
        ]

    if hat == "astro":
        return [
            # Chunky NASA helmet hood + panoramic cyan visor + side radio antenna
            make_part(ico_prim(1), uv["astro_white"], (0.0, top_y - 0.03, -0.02), scale=(0.68, 0.48, 0.66)),
            make_part(cyl_prim(7), uv["silver_trim"], (0.0, top_y - 0.16, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.66, 0.66, 0.07)),
            make_part(box_prim(), uv["astro_visor"], (0.0, top_y - 0.02, 0.27), rotate_xyz=(-0.15, 0, 0), scale=(0.48, 0.22, 0.14)),
            make_part(cyl_prim(5), uv["silver_trim"], (0.34, top_y + 0.12, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.06, 0.06, 0.24)),
            make_part(ico_prim(0), uv["hat_cap_red"], (0.34, top_y + 0.26, 0.0), scale=(0.11, 0.11, 0.11)),
        ]

    if hat == "halo":
        hover = 0.05 * idle_alt
        rot_offset = (math.pi / 8.0) * idle_alt
        ring_y = top_y + 0.18 + hover
        parts = []
        segs = 8
        radius = 0.24
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs + rot_offset
            hx = math.cos(a) * radius
            hz = math.sin(a) * radius
            parts.append(
                make_part(
                    box_prim(),
                    uv["hat_gold"],
                    (hx, ring_y, hz),
                    rotate_xyz=(0.12, -a, 0.0),
                    scale=(0.08, 0.07, 0.21),
                )
            )
        parts.append(
            make_part(ico_prim(0), uv["eye_shine"], (0.0, ring_y + 0.08, 0.22), scale=(0.09, 0.12, 0.09))
        )
        return parts

    return []


def build_animal_frame(
    animal: str,
    hat: str,
    frame_idx: int,
    uv: dict[str, tuple[float, float]],
    tex_img: Image.Image,
) -> trimesh.Trimesh:
    """Build one of 4 animation frames (0=idle1, 1=idle2, 2=walkA, 3=walkB) for a chibi animal + hat."""
    bob = 0.04 if frame_idx in (1, 2, 3) else 0.0
    arm_flair_l = (0.0, 0.0, 0.25)
    arm_flair_r = (0.0, 0.0, -0.25)
    arm_lift = 0.0

    # Distinct 3D idle pose signatures on Frame 1 for each Achievement Pass hat!
    if frame_idx == 1:
        if hat in ("propeller", "astro", "halo"):
            bob = 0.075
            arm_flair_l = (0.0, 0.0, 0.52)
            arm_flair_r = (0.0, 0.0, -0.52)
            arm_lift = 0.04
        elif hat == "viking":
            bob = 0.06
            arm_flair_l = (-0.55, 0.0, 0.65)
            arm_flair_r = (-0.55, 0.0, -0.65)
            arm_lift = 0.08
        elif hat == "headphones":
            bob = 0.02
            arm_flair_l = (-0.28, 0.0, 0.42)
            arm_flair_r = (0.28, 0.0, -0.42)
        elif hat == "cowboy":
            bob = 0.045
            arm_flair_r = (-0.65, 0.0, -0.55)
            arm_lift = 0.03
        elif hat == "sprout":
            bob = 0.06
            arm_flair_l = (0.0, 0.0, 0.45)
            arm_flair_r = (0.0, 0.0, -0.45)
        elif hat == "cyber":
            bob = 0.05
            arm_flair_l = (-0.35, 0.0, 0.32)
            arm_flair_r = (-0.35, 0.0, -0.32)

    stride = 0.0
    if frame_idx == 2:
        stride = 0.36
    elif frame_idx == 3:
        stride = -0.36

    head_y = 0.32 + bob
    body_y = -0.10 + bob * 0.7

    parts: list[tuple[np.ndarray, np.ndarray]] = []

    if animal == "cat":
        main_c, light_c = uv["cat_main"], uv["cat_light"]
        # Pointy pyramid cat ears
        parts.extend([
            make_part(cone_prim(4), main_c, (-0.21, head_y + 0.22, 0.0), rotate_xyz=(-math.pi / 2, 0.2, 0.25), scale=(0.24, 0.20, 0.28)),
            make_part(cone_prim(4), main_c, (0.21, head_y + 0.22, 0.0), rotate_xyz=(-math.pi / 2, -0.2, -0.25), scale=(0.24, 0.20, 0.28)),
            make_part(cone_prim(4), uv["cat_ear"], (-0.21, head_y + 0.22, 0.03), rotate_xyz=(-math.pi / 2, 0.2, 0.25), scale=(0.13, 0.11, 0.18)),
            make_part(cone_prim(4), uv["cat_ear"], (0.21, head_y + 0.22, 0.03), rotate_xyz=(-math.pi / 2, -0.2, -0.25), scale=(0.13, 0.11, 0.18)),
            # Snout + tail
            make_part(box_prim(), light_c, (0.0, head_y - 0.07, 0.29), scale=(0.22, 0.13, 0.10)),
            make_part(box_prim(), main_c, (-0.22, body_y - 0.04, -0.22), rotate_xyz=(0.5, 0, 0.5 + stride * 0.4), scale=(0.10, 0.36, 0.10)),
        ])
    elif animal == "dog":
        main_c, light_c = uv["dog_main"], uv["dog_light"]
        # Floppy angled puppy ears + dark nose prism + perky tail
        parts.extend([
            make_part(box_prim(), uv["dog_dark"], (-0.31, head_y + 0.05, 0.02), rotate_xyz=(0, 0, 0.38), scale=(0.13, 0.30, 0.18)),
            make_part(box_prim(), uv["dog_dark"], (0.31, head_y + 0.05, 0.02), rotate_xyz=(0, 0, -0.38), scale=(0.13, 0.30, 0.18)),
            make_part(box_prim(), light_c, (0.0, head_y - 0.06, 0.28), scale=(0.24, 0.16, 0.16)),
            make_part(box_prim(), uv["dog_dark"], (0.0, head_y - 0.02, 0.37), scale=(0.10, 0.08, 0.07)),
            make_part(cone_prim(5), main_c, (-0.18, body_y + 0.02, -0.24), rotate_xyz=(-0.9, 0, 0.3 + stride * 0.5), scale=(0.14, 0.14, 0.30)),
        ])
    elif animal == "mouse":
        main_c, light_c = uv["mouse_main"], uv["mouse_light"]
        # Big iconic round low-poly mouse ears + pointy nose
        parts.extend([
            make_part(cyl_prim(7), main_c, (-0.27, head_y + 0.24, -0.02), scale=(0.30, 0.30, 0.09)),
            make_part(cyl_prim(7), main_c, (0.27, head_y + 0.24, -0.02), scale=(0.30, 0.30, 0.09)),
            make_part(cyl_prim(7), uv["mouse_pink"], (-0.27, head_y + 0.24, 0.01), scale=(0.19, 0.19, 0.07)),
            make_part(cyl_prim(7), uv["mouse_pink"], (0.27, head_y + 0.24, 0.01), scale=(0.19, 0.19, 0.07)),
            make_part(cone_prim(5), light_c, (0.0, head_y - 0.07, 0.26), scale=(0.20, 0.16, 0.18)),
            make_part(box_prim(), uv["mouse_pink"], (0.0, head_y - 0.06, 0.36), scale=(0.08, 0.07, 0.07)),
            make_part(box_prim(), uv["mouse_pink"], (-0.18, body_y - 0.12, -0.24), rotate_xyz=(0.3, 0, 0.6), scale=(0.06, 0.34, 0.06)),
        ])
    else:  # snake
        main_c, light_c = uv["snake_main"], uv["snake_light"]
        slither = 0.06 if frame_idx == 2 else (-0.06 if frame_idx == 3 else 0.0)
        parts.extend([
            # Faceted snake head + cute flicker tongue
            make_part(ico_prim(1), main_c, (slither * 0.5, head_y - 0.02, 0.04), scale=(0.64, 0.52, 0.68)),
            make_part(box_prim(), uv["eye_ink"], (-0.15 + slither * 0.5, head_y + 0.02, 0.33), scale=(0.09, 0.11, 0.05)),
            make_part(box_prim(), uv["eye_ink"], (0.15 + slither * 0.5, head_y + 0.02, 0.33), scale=(0.09, 0.11, 0.05)),
            make_part(box_prim(), uv["eye_shine"], (-0.13 + slither * 0.5, head_y + 0.05, 0.35), scale=(0.04, 0.04, 0.04)),
            make_part(box_prim(), uv["eye_shine"], (0.17 + slither * 0.5, head_y + 0.05, 0.35), scale=(0.04, 0.04, 0.04)),
            make_part(box_prim(), uv["hat_cap_red"], (slither * 0.5, head_y - 0.13, 0.38), scale=(0.06, 0.03, 0.13)),
            # Upright neck + coiled low-poly snake rings
            make_part(cyl_prim(6), main_c, (0.0, body_y + 0.08, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.34, 0.32, 0.36)),
            make_part(box_prim(), light_c, (0.0, body_y + 0.08, 0.15), scale=(0.20, 0.30, 0.06)),
            make_part(cyl_prim(7), uv["snake_dark"], (-slither, -0.34 + bob * 0.3, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.62, 0.54, 0.18)),
            make_part(cyl_prim(7), main_c, (slither, -0.47, 0.02), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.76, 0.66, 0.18)),
            make_part(cone_prim(5), main_c, (-0.36 + slither, -0.46, -0.10), rotate_xyz=(-math.pi / 2, 0, 0.4), scale=(0.16, 0.16, 0.28)),
        ])
        parts.extend(add_hat_parts(hat, head_y - 0.05, uv, frame_idx))
        return assemble_flat_mesh(parts, tex_img)

    # Shared chibi head, pixel eyes, belly patch, torso, and walking limbs for Cat / Dog / Mouse
    l_arm_rot = (-stride, 0.0, 0.25) if frame_idx in (2, 3) else arm_flair_l
    r_arm_rot = (stride, 0.0, -0.25) if frame_idx in (2, 3) else arm_flair_r
    parts.extend([
        make_part(ico_prim(1), main_c, (0.0, head_y, 0.0), scale=(0.66, 0.60, 0.62)),
        make_part(box_prim(), uv["eye_ink"], (-0.15, head_y + 0.02, 0.29), scale=(0.08, 0.11, 0.05)),
        make_part(box_prim(), uv["eye_ink"], (0.15, head_y + 0.02, 0.29), scale=(0.08, 0.11, 0.05)),
        make_part(box_prim(), uv["eye_shine"], (-0.13, head_y + 0.05, 0.31), scale=(0.04, 0.04, 0.04)),
        make_part(box_prim(), uv["eye_shine"], (0.17, head_y + 0.05, 0.31), scale=(0.04, 0.04, 0.04)),
        make_part(box_prim(), uv["blush_pink"], (-0.23, head_y - 0.05, 0.26), scale=(0.08, 0.05, 0.04)),
        make_part(box_prim(), uv["blush_pink"], (0.23, head_y - 0.05, 0.26), scale=(0.08, 0.05, 0.04)),
        # Chibi body + cream tummy
        make_part(cyl_prim(6), main_c, (0.0, body_y, 0.0), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.44, 0.38, 0.40)),
        make_part(box_prim(), light_c, (0.0, body_y - 0.01, 0.17), scale=(0.24, 0.28, 0.06)),
        # Swinging / special-idle arms
        make_part(box_prim(), main_c, (-0.27, body_y + 0.01 + arm_lift, -stride * 0.18), rotate_xyz=l_arm_rot, scale=(0.13, 0.28, 0.13)),
        make_part(box_prim(), main_c, (0.27, body_y + 0.01 + arm_lift, stride * 0.18), rotate_xyz=r_arm_rot, scale=(0.13, 0.28, 0.13)),
        # Walking legs
        make_part(box_prim(), main_c, (-0.11, -0.43 + max(0.0, stride * 0.12), stride * 0.22), rotate_xyz=(stride * 0.7, 0, 0), scale=(0.15, 0.26, 0.17)),
        make_part(box_prim(), main_c, (0.11, -0.43 + max(0.0, -stride * 0.12), -stride * 0.22), rotate_xyz=(-stride * 0.7, 0, 0), scale=(0.15, 0.26, 0.17)),
    ])
    parts.extend(add_hat_parts(hat, head_y, uv, frame_idx))
    return assemble_flat_mesh(parts, tex_img)


def build_pass_icon_mesh(
    kind: str,
    uv: dict[str, tuple[float, float]],
    tex_img: Image.Image,
) -> trimesh.Trimesh:
    """Build standalone PS1/DS low-poly 3D meshes for Achievement Pass prizes & icons."""
    parts: list[tuple[np.ndarray, np.ndarray]] = []

    if kind == "coin_stack":
        # Stack of 3 chunky golden low-poly coins + leaning hero front coin
        for idx, (cx, cy, cz) in enumerate([(-0.18, -0.14, -0.08), (-0.16, 0.01, -0.08), (-0.19, 0.16, -0.08)]):
            c_uv = uv["hat_gold"] if idx % 2 == 0 else uv["hat_party_yellow"]
            parts.append(make_part(cyl_prim(8), c_uv, (cx, cy, cz), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.56, 0.56, 0.13)))
            parts.append(make_part(cyl_prim(8), uv["gold_deep"], (cx, cy, cz), rotate_xyz=(math.pi / 2, 0, 0), scale=(0.36, 0.36, 0.145)))
        # Upright gleaming front coin
        parts.append(make_part(cyl_prim(8), uv["hat_gold"], (0.20, -0.02, 0.18), rotate_xyz=(0.18, -0.25, 0.0), scale=(0.58, 0.58, 0.13)))
        parts.append(make_part(box_prim(), uv["hat_party_yellow"], (0.20, -0.02, 0.25), rotate_xyz=(0.18, -0.25, 0.0), scale=(0.12, 0.28, 0.04)))
        return assemble_flat_mesh(parts, tex_img)

    if kind in ("chest_cobalt", "chest_gold"):
        body_uv = uv["chest_cobalt"] if kind == "chest_cobalt" else uv["chest_wood"]
        trim_uv = uv["silver_trim"] if kind == "chest_cobalt" else uv["hat_gold"]
        gem_uv = uv["astro_visor"] if kind == "chest_cobalt" else uv["present_red"]
        parts.extend([
            # Lower chest box + curved faceted lid
            make_part(box_prim(), body_uv, (0.0, -0.14, 0.0), scale=(0.82, 0.44, 0.58)),
            make_part(cyl_prim(6), body_uv, (0.0, 0.10, 0.0), rotate_xyz=(0, math.pi / 2, 0), scale=(0.56, 0.44, 0.80)),
            # Side & center metal straps
            make_part(box_prim(), trim_uv, (-0.28, -0.02, 0.0), scale=(0.11, 0.70, 0.62)),
            make_part(box_prim(), trim_uv, (0.28, -0.02, 0.0), scale=(0.11, 0.70, 0.62)),
            make_part(box_prim(), trim_uv, (0.0, -0.14, 0.0), scale=(0.86, 0.10, 0.62)),
            # Front lock plate + faceted gem clasp
            make_part(box_prim(), trim_uv, (0.0, -0.02, 0.30), scale=(0.22, 0.24, 0.07)),
            make_part(ico_prim(0), gem_uv, (0.0, -0.01, 0.34), scale=(0.12, 0.14, 0.08)),
        ])
        return assemble_flat_mesh(parts, tex_img)

    if kind == "present_revan":
        # Grand Level 25 Present from Mr. Revan: crimson gift box + gold cross-ribbons + 4-loop 3D bow
        parts.extend([
            make_part(box_prim(), uv["present_red"], (0.0, -0.12, 0.0), scale=(0.74, 0.56, 0.74)),
            make_part(box_prim(), uv["present_red"], (0.0, 0.18, 0.0), scale=(0.82, 0.14, 0.82)),
            # Golden cross-ribbons wrapping box & lid
            make_part(box_prim(), uv["hat_gold"], (0.0, -0.04, 0.0), scale=(0.18, 0.74, 0.78)),
            make_part(box_prim(), uv["hat_gold"], (0.0, -0.04, 0.0), scale=(0.78, 0.74, 0.18)),
            make_part(box_prim(), uv["hat_gold"], (0.0, 0.18, 0.0), scale=(0.20, 0.16, 0.85)),
            make_part(box_prim(), uv["hat_gold"], (0.0, 0.18, 0.0), scale=(0.85, 0.16, 0.20)),
            # Faceted 4-wing 3D bow on top
            make_part(cone_prim(4), uv["hat_party_yellow"], (-0.16, 0.33, 0.08), rotate_xyz=(-math.pi / 2, 0.3, 0.65), scale=(0.20, 0.16, 0.30)),
            make_part(cone_prim(4), uv["hat_party_yellow"], (0.16, 0.33, -0.08), rotate_xyz=(-math.pi / 2, -0.3, -0.65), scale=(0.20, 0.16, 0.30)),
            make_part(cone_prim(4), uv["hat_gold"], (-0.10, 0.32, -0.14), rotate_xyz=(-math.pi / 2, -0.4, 0.55), scale=(0.18, 0.15, 0.26)),
            make_part(cone_prim(4), uv["hat_gold"], (0.10, 0.32, 0.14), rotate_xyz=(-math.pi / 2, 0.4, -0.55), scale=(0.18, 0.15, 0.26)),
            make_part(ico_prim(0), uv["hat_gold"], (0.0, 0.30, 0.0), scale=(0.16, 0.14, 0.16)),
        ])
        return assemble_flat_mesh(parts, tex_img)

    if kind == "pass_ticket":
        # Golden Season Pass ticket tilted dynamically in 3D with ruby star badge
        tilt = (0.18, 0.0, 0.22)
        parts.extend([
            make_part(box_prim(), uv["hat_gold"], (0.0, 0.0, 0.0), rotate_xyz=tilt, scale=(0.94, 0.56, 0.11)),
            make_part(box_prim(), uv["gold_deep"], (0.0, 0.0, 0.03), rotate_xyz=tilt, scale=(0.76, 0.40, 0.09)),
            make_part(ico_prim(0), uv["present_red"], (-0.12, -0.02, 0.08), rotate_xyz=tilt, scale=(0.24, 0.24, 0.10)),
            make_part(box_prim(), uv["hat_party_yellow"], (0.20, 0.04, 0.08), rotate_xyz=tilt, scale=(0.18, 0.07, 0.08)),
            make_part(box_prim(), uv["hat_party_yellow"], (0.20, -0.08, 0.08), rotate_xyz=tilt, scale=(0.18, 0.07, 0.08)),
        ])
        return assemble_flat_mesh(parts, tex_img)

    raise ValueError(f"Unknown icon kind: {kind}")


def render_mesh_orthographic(
    renderer: PS1OffscreenRenderer,
    mesh: trimesh.Trimesh,
    tex_img: Image.Image,
    yaw_rad: float = 0.34,
    mag: float = 0.94,
    cam_y: float = 0.60,
    pitch: float = -0.18,
) -> Image.Image:
    """Render a flat-shaded low-poly mesh with an orthographic camera onto transparent RGBA."""
    scene = pyrender.Scene(
        bg_color=[0.0, 0.0, 0.0, 0.0],
        ambient_light=[0.54, 0.54, 0.58],
    )

    pyr_mesh = to_ps1_pyrender_mesh(mesh, tex_img)
    model_rot = trimesh.transformations.rotation_matrix(yaw_rad, [0, 1, 0])
    scene.add(pyr_mesh, pose=model_rot)

    camera = pyrender.OrthographicCamera(xmag=mag, ymag=mag, znear=0.05, zfar=10.0)
    cam_pose = np.array(
        [
            [1.0, 0.0, 0.0, 0.0],
            [0.0, math.cos(pitch), -math.sin(pitch), cam_y],
            [0.0, math.sin(pitch), math.cos(pitch), 2.4],
            [0.0, 0.0, 0.0, 1.0],
        ],
        dtype=np.float32,
    )
    scene.add(camera, pose=cam_pose)

    key_light = pyrender.DirectionalLight(color=[1.0, 0.98, 0.94], intensity=2.4)
    key_pose = trimesh.transformations.euler_matrix(-0.65, 0.55, 0.0)
    scene.add(key_light, pose=key_pose)

    rim_light = pyrender.DirectionalLight(color=[0.78, 0.88, 1.0], intensity=0.85)
    rim_pose = trimesh.transformations.euler_matrix(-0.3, -0.9, 0.0)
    scene.add(rim_light, pose=rim_pose)

    return renderer.render_rgba(scene)


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    TEXTURES_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_SPRITES_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_SPRITES_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_ICONS_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_ICONS_DIR.mkdir(parents=True, exist_ok=True)

    tex_img, uv = build_pixel_palette_texture(TEXTURES_DIR / "ps1_palette_64.png")
    renderer = PS1OffscreenRenderer(width=128, height=128)

    try:
        # 1. Required procedural test character verification
        test_mesh = build_test_character(uv, tex_img)
        test_mesh.export(MODELS_DIR / "test_character.glb")
        test_img = render_mesh_orthographic(renderer, test_mesh, tex_img)
        test_out = OUTPUT_SPRITES_DIR / "test_character.png"
        test_img.save(test_out, format="PNG")
        print(f"Verified test render: {test_out} ({test_img.size}, mode={test_img.mode})")

        # 2. Render 8-frame (4 cols x 2 rows: Row 0 = Front 3/4, Row 1 = Back 3/4) PS1/DS sprite sheets
        for animal in ANIMALS:
            base_mesh = build_animal_frame(animal, "none", 0, uv, tex_img)
            base_mesh.export(MODELS_DIR / f"{animal}.glb")

            for hat in HATS:
                front_frames = [
                    render_mesh_orthographic(
                        renderer,
                        build_animal_frame(animal, hat, f_idx, uv, tex_img),
                        tex_img,
                        yaw_rad=0.38,
                    )
                    for f_idx in range(4)
                ]
                back_frames = [
                    render_mesh_orthographic(
                        renderer,
                        build_animal_frame(animal, hat, f_idx, uv, tex_img),
                        tex_img,
                        yaw_rad=math.pi - 0.38,
                    )
                    for f_idx in range(4)
                ]
                sheet_name = f"{animal}_{hat}.png"
                out_sheet = OUTPUT_SPRITES_DIR / sheet_name
                pack_sprite_sheet(front_frames + back_frames, cols=4, out_path=out_sheet)
                shutil.copy2(out_sheet, PUBLIC_SPRITES_DIR / sheet_name)

        print(
            f"Generated {len(ANIMALS) * len(HATS)} PS1/DS 8-frame (front+back) sprite sheets in {OUTPUT_SPRITES_DIR} and {PUBLIC_SPRITES_DIR}"
        )

        # 3. Render standalone PS1/DS 3D Pass Prize Icons (coins, chests, ticket, Mr. Revan present, and all 12 wearable hats!)
        icon_kinds = ("coin_stack", "chest_cobalt", "chest_gold", "present_revan", "pass_ticket")
        for kind in icon_kinds:
            icon_mesh = build_pass_icon_mesh(kind, uv, tex_img)
            icon_mesh.export(MODELS_DIR / f"icon_{kind}.glb")
            icon_img = render_mesh_orthographic(
                renderer,
                icon_mesh,
                tex_img,
                yaw_rad=0.46 if kind != "pass_ticket" else 0.24,
                mag=0.62,
                cam_y=0.52,
                pitch=-0.22,
            )
            out_icon = OUTPUT_ICONS_DIR / f"{kind}.png"
            icon_img.save(out_icon, format="PNG")
            shutil.copy2(out_icon, PUBLIC_ICONS_DIR / f"{kind}.png")

        for hat in HATS:
            if hat == "none":
                continue
            # Center standalone hat mesh cleanly inside zoomed-in 128x128 icon frame
            center_y = -0.22 if hat != "headphones" else -0.02
            if hat == "halo":
                center_y = -0.40
            elif hat in ("party", "wizard"):
                center_y = -0.34
            hat_parts = add_hat_parts(hat, center_y, uv, frame_idx=0)
            hat_mesh = assemble_flat_mesh(hat_parts, tex_img)
            hat_img = render_mesh_orthographic(
                renderer,
                hat_mesh,
                tex_img,
                yaw_rad=0.44,
                mag=0.54 if hat not in ("wizard", "cowboy") else 0.60,
                cam_y=0.54,
                pitch=-0.22,
            )
            hat_file = f"hat_{hat}.png"
            out_hat = OUTPUT_ICONS_DIR / hat_file
            hat_img.save(out_hat, format="PNG")
            shutil.copy2(out_hat, PUBLIC_ICONS_DIR / hat_file)

        print(f"Generated standalone PS1/DS 3D pass icons in {OUTPUT_ICONS_DIR} and {PUBLIC_ICONS_DIR}")
    finally:
        renderer.delete()


if __name__ == "__main__":
    main()
