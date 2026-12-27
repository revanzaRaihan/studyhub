from __future__ import annotations

from pathlib import Path
from typing import Sequence
from PIL import Image


def pack_sprite_sheet(
    frames: Sequence[Image.Image],
    cols: int | None = None,
    out_path: str | Path | None = None,
) -> Image.Image:
    """Combine equal-sized RGBA frames into a crisp grid sprite sheet."""
    if not frames:
        raise ValueError("frames must contain at least one PIL.Image")

    rgba_frames = [f.convert("RGBA") for f in frames]
    frame_w, frame_h = rgba_frames[0].size
    num_cols = cols if cols is not None and cols > 0 else len(rgba_frames)
    num_rows = (len(rgba_frames) + num_cols - 1) // num_cols

    sheet = Image.new("RGBA", (frame_w * num_cols, frame_h * num_rows), (0, 0, 0, 0))
    for idx, frame in enumerate(rgba_frames):
        if frame.size != (frame_w, frame_h):
            frame = frame.resize((frame_w, frame_h), resample=Image.Resampling.NEAREST)
        col = idx % num_cols
        row = idx // num_cols
        sheet.paste(frame, (col * frame_w, row * frame_h))

    if out_path is not None:
        target = Path(out_path)
        target.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(target, format="PNG")

    return sheet
