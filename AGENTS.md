# StudyHub — Project & PS1/DS Low-Poly Sprite Pipeline Rules

## Python Environment & Commands (Windows)

- **Virtual Environment**: `.venv` (Python 3.11+ / 3.12)
- **Install dependencies**:
  ```powershell
  uv pip install --python .venv\Scripts\python.exe -r requirements.txt
  ```
- **Run test character verification & generate animal/hat sprite sheets**:
  ```powershell
  .\.venv\Scripts\python.exe src\render_sprite.py
  ```
- **Web App Dev / Build**:
  ```powershell
  npm run dev
  npm run build
  ```

## Folder Structure

- `assets/models/` — Generated and source `.obj` / `.glb` low-poly 3D character meshes
- `assets/textures/` — Low-resolution pixel-art palette and surface textures (`64x64` / `128x128` PNG)
- `output/sprites/` — Rendered transparent `RGBA` PNG sprites (`test_character.png`) and packed grid sprite sheets
- `public/sprites/` — Web-ready mirror of `output/sprites/` consumed by the Vite React frontend
- `src/render_sprite.py` — Headless offscreen PS1/DS low-poly renderer (`trimesh` + `pyrender`)
- `src/sheet_packer.py` — Sprite-sheet grid packer utility combining rendered frames into `RGBA` sheets

## Strict PS1 / Nintendo DS Rendering Conventions

1. **Flat Facet Shading Only**: Always unweld triangle vertices (`smooth=False`, unaveraged face normals) so every polygon face renders with sharp, blocky light steps.
2. **Nearest-Neighbor Textures**: Use `GL_NEAREST` for both `minFilter` and `magFilter`—never bilinear/trilinear filtering.
3. **Orthographic RGBA No-MSAA**: Render through `pyrender.OrthographicCamera` at low resolution (`128x128` default, or `256x256`) with `bg_color=[0, 0, 0, 0]`, `samples=0` (MSAA disabled), and hard 1-bit alpha thresholding to preserve crisp aliased retro edges.
