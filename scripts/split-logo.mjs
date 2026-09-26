import sharp from "sharp";
import fs from "fs";

const input = "IMG_3036.PNG";
const { data, info } = await sharp(input)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width: w, height: h } = info;
const n = w * h;

function sat(r, g, b) {
  return Math.max(r, g, b) - Math.min(r, g, b);
}
function warm(r, g, b) {
  return r - b;
}

function isNudeStar(r, g, b) {
  const s = sat(r, g, b);
  const wm = warm(r, g, b);
  // Peach star cluster ~ sat/warm 40–48
  return s >= 28 && wm >= 28 && r >= 180 && g >= 150 && b >= 130;
}

function isMark(r, g, b) {
  const s = sat(r, g, b);
  const wm = warm(r, g, b);
  // Warm cream leaf/curve ~ sat/warm 12–18 — exclude flat background
  return s >= 8 && wm >= 8 && !isNudeStar(r, g, b);
}

const nudeMask = new Uint8Array(n);
const markMask = new Uint8Array(n);

for (let i = 0; i < n; i++) {
  const o = i * 4;
  const r = data[o];
  const g = data[o + 1];
  const b = data[o + 2];
  if (isNudeStar(r, g, b)) nudeMask[i] = 1;
  else if (isMark(r, g, b)) markMask[i] = 1;
}

// Dilate nude so star AA edges don't leave cream fragments on the mark
const dilatedNude = new Uint8Array(n);
const radius = 2;
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!nudeMask[i]) continue;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        dilatedNude[ny * w + nx] = 1;
      }
    }
  }
}

const full = Buffer.alloc(data.length);
const mark = Buffer.alloc(data.length);
const star = Buffer.alloc(data.length);

let nude = 0;
let markCount = 0;

for (let i = 0; i < n; i++) {
  const o = i * 4;
  if (nudeMask[i]) {
    nude++;
    star[o] = data[o];
    star[o + 1] = data[o + 1];
    star[o + 2] = data[o + 2];
    star[o + 3] = 255;
    full[o] = data[o];
    full[o + 1] = data[o + 1];
    full[o + 2] = data[o + 2];
    full[o + 3] = 255;
    continue;
  }
  if (markMask[i] && !dilatedNude[i]) {
    markCount++;
    // Clean cream mark for reliable invert-to-black
    mark[o] = 245;
    mark[o + 1] = 240;
    mark[o + 2] = 234;
    mark[o + 3] = 255;
    full[o] = 245;
    full[o + 1] = 240;
    full[o + 2] = 234;
    full[o + 3] = 255;
  }
}

console.log({ nude, markCount, w, h });

await fs.promises.mkdir("public/brand", { recursive: true });

await sharp(full, { raw: { width: w, height: h, channels: 4 } })
  .png()
  .toFile("public/brand/logo-header.png");

await sharp(mark, { raw: { width: w, height: h, channels: 4 } })
  .png()
  .toFile("public/brand/logo-header-mark.png");

await sharp(star, { raw: { width: w, height: h, channels: 4 } })
  .png()
  .toFile("public/brand/logo-header-star.png");

console.log("done");
