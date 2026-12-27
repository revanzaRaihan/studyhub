import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const UPLOAD_DIR =
  'C:/Users/user/.gemini/antigravity/brain/890f73bb-4bf5-49cb-ac83-bf00fd8dd9ed/.user_uploaded';
const OUT_DIR = path.resolve('public/assets');

const FILES = {
  ref: path.join(UPLOAD_DIR, 'media_1798262262915_5d7045b9.jpg'),
  penguinLaptop: path.join(UPLOAD_DIR, 'media_1798262404394_e3e7dc09.png'),
  penguinBook: path.join(UPLOAD_DIR, 'media_1798262414818_78327029.png'),
  fgGrass: path.join(UPLOAD_DIR, 'media_1798262423118_bd33856b.png'),
  tvMonitor: path.join(UPLOAD_DIR, 'media_1798262431826_e551375c.jpg'),
  bgFull: path.join(UPLOAD_DIR, 'media_1798262472398_b2c3c333.png'),
};

async function trimPng(inputPath, outName, maxWidth) {
  let pipeline = sharp(inputPath).trim({ threshold: 5 });
  const metaBuffer = await pipeline.toBuffer({ resolveWithObject: true });
  if (metaBuffer.info.width > maxWidth) {
    pipeline = sharp(metaBuffer.data).resize({
      width: maxWidth,
      kernel: 'lanczos3',
    });
  } else {
    pipeline = sharp(metaBuffer.data);
  }
  const outPath = path.join(OUT_DIR, outName);
  const info = await pipeline.webp({ quality: 90, alphaQuality: 95 }).toFile(outPath);
  console.log(`${outName}: ${info.width}x${info.height} (${(info.size / 1024).toFixed(1)} KB)`);
  return info;
}

async function processSky() {
  // Crop pure sky portion and resize to lightweight GPU-friendly width
  const outPath = path.join(OUT_DIR, 'bg-sky.webp');
  const info = await sharp(FILES.bgFull)
    .extract({ left: 0, top: 0, width: 1440, height: 1392 })
    .resize({ width: 1200 })
    .webp({ quality: 86 })
    .toFile(outPath);
  console.log(`bg-sky.webp: ${info.width}x${info.height} (${(info.size / 1024).toFixed(1)} KB)`);
}

async function processGrass() {
  // Find exact top non-transparent row across full 1440px width so horizontal aspect stays intact
  const { data, info } = await sharp(FILES.fgGrass)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let minY = info.height;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] > 10) {
        minY = y;
        break;
      }
    }
    if (minY < info.height) break;
  }

  const outPath = path.join(OUT_DIR, 'fg-grass.webp');
  const outInfo = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .extract({
      left: 0,
      top: Math.max(0, minY - 2),
      width: info.width,
      height: info.height - Math.max(0, minY - 2),
    })
    .resize({ width: 1200 })
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(outPath);
  console.log(`fg-grass.webp: ${outInfo.width}x${outInfo.height} (${(outInfo.size / 1024).toFixed(1)} KB)`);
}

async function processTvMonitor() {
  const { data, info } = await sharp(FILES.tvMonitor)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const total = W * H;

  // 1. Flood-fill exterior black background from image borders
  const ext = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBg = (idx) => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    return Math.max(r, g, b) <= 38;
  };

  const pushIfBg = (x, y) => {
    const idx = y * W + x;
    if (!ext[idx] && isBg(idx)) {
      ext[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < W; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, H - 1);
  }
  for (let y = 0; y < H; y++) {
    pushIfBg(0, y);
    pushIfBg(W - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % W;
    const y = (idx - x) / W;
    if (x > 0) pushIfBg(x - 1, y);
    if (x < W - 1) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y < H - 1) pushIfBg(x, y + 1);
  }

  // Zero alpha on exterior pixels
  for (let i = 0; i < total; i++) {
    if (ext[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // 2-pass edge defringe & anti-alias against black JPEG halo
  for (let pass = 0; pass < 2; pass++) {
    const nextZero = [];
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const idx = y * W + x;
        if (ext[idx]) continue;

        let touchesExt = 0;
        let interiorR = 0;
        let interiorG = 0;
        let interiorB = 0;
        let interiorCount = 0;

        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const ny = y + dy;
            const nx = x + dx;
            if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
            const nIdx = ny * W + nx;
            if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && ext[nIdx]) {
              touchesExt++;
            } else if (!ext[nIdx]) {
              const no = nIdx * 4;
              const nm = Math.max(data[no], data[no + 1], data[no + 2]);
              if (nm > 95) {
                interiorR += data[no];
                interiorG += data[no + 1];
                interiorB += data[no + 2];
                interiorCount++;
              }
            }
          }
        }

        if (touchesExt > 0) {
          const o = idx * 4;
          const m = Math.max(data[o], data[o + 1], data[o + 2]);
          if (m < 65) {
            nextZero.push(idx);
          } else if (m < 150 && interiorCount > 0) {
            // Feather alpha and replace dark JPEG fringe color with clean interior color
            const alpha = Math.round(((m - 50) / 100) * 255);
            data[o] = Math.round(interiorR / interiorCount);
            data[o + 1] = Math.round(interiorG / interiorCount);
            data[o + 2] = Math.round(interiorB / interiorCount);
            data[o + 3] = Math.min(data[o + 3], Math.max(30, alpha));
          }
        }
      }
    }
    for (const idx of nextZero) {
      ext[idx] = 1;
      data[idx * 4 + 3] = 0;
    }
  }

  // Find non-transparent bounding box of the monitor
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (data[(y * W + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  console.log(`TV Monitor trimmed bounds: x=${minX}..${maxX}, y=${minY}..${maxY}`);

  // Check screen bounds near top/bottom/left/right corners to confirm exact inner screen rectangle
  // Earlier center scan found screen glass: x=216..1432, y=350..1398
  const screenLeft = 216;
  const screenRight = 1432;
  const screenTop = 350;
  const screenBottom = 1398;
  const screenW = screenRight - screenLeft;
  const screenH = screenBottom - screenTop;

  // Save crisp inner screen wallpaper resized to optimal GPU texture size
  const screenInfo = await sharp(FILES.tvMonitor)
    .extract({
      left: screenLeft,
      top: screenTop,
      width: screenW,
      height: screenH,
    })
    .resize({ width: 900 })
    .webp({ quality: 88 })
    .toFile(path.join(OUT_DIR, 'tv-screen-bg.webp'));
  console.log(`tv-screen-bg.webp: ${screenInfo.width}x${screenInfo.height} (${(screenInfo.size / 1024).toFixed(1)} KB)`);

  // Also save pure Bliss middle desktop area (without top bar / taskbar if needed) or keep full screen bg
  // Now punch out the inner screen hole in tv-frame with a 2px soft inner feather so bezel frames interactive screen cleanly!
  const holeLeft = screenLeft;
  const holeRight = screenRight + 2;
  const holeTop = screenTop;
  const holeBottom = screenBottom + 2;

  for (let y = holeTop; y < holeBottom; y++) {
    for (let x = holeLeft; x < holeRight; x++) {
      const distEdge = Math.min(
        x - holeLeft,
        holeRight - 1 - x,
        y - holeTop,
        holeBottom - 1 - y
      );
      // Small 4px corner radius check
      const dxCorner =
        x < holeLeft + 5
          ? holeLeft + 5 - x
          : x >= holeRight - 5
            ? x - (holeRight - 6)
            : 0;
      const dyCorner =
        y < holeTop + 5
          ? holeTop + 5 - y
          : y >= holeBottom - 5
            ? y - (holeBottom - 6)
            : 0;
      if (dxCorner > 0 && dyCorner > 0 && dxCorner * dxCorner + dyCorner * dyCorner > 25) {
        continue; // Keep rounded CRT corner pixel!
      }

      const o = (y * W + x) * 4;
      if (distEdge === 0) {
        data[o + 3] = 140;
      } else if (distEdge === 1) {
        data[o + 3] = 50;
      } else {
        data[o + 3] = 0;
      }
    }
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  const frameInfo = await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left: minX, top: minY, width: cropW, height: cropH })
    .resize({ width: 1120 })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(path.join(OUT_DIR, 'tv-frame.webp'));

  // Log exact percentage coordinates of the screen cutout relative to trimmed tv-frame.webp!
  const pctLeft = (((screenLeft - minX) / cropW) * 100).toFixed(3);
  const pctTop = (((screenTop - minY) / cropH) * 100).toFixed(3);
  const pctWidth = ((screenW / cropW) * 100).toFixed(3);
  const pctHeight = ((screenH / cropH) * 100).toFixed(3);

  console.log(`tv-frame.webp: ${frameInfo.width}x${frameInfo.height} (${(frameInfo.size / 1024).toFixed(1)} KB)`);
  console.log(
    `Screen cutout % inside tv-frame: left=${pctLeft}%, top=${pctTop}%, width=${pctWidth}%, height=${pctHeight}%`
  );
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await Promise.all([
    trimPng(FILES.penguinLaptop, 'penguin-laptop.webp', 500),
    trimPng(FILES.penguinBook, 'penguin-book.webp', 440),
    processSky(),
    processGrass(),
    processTvMonitor(),
  ]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
