import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = path.resolve(process.cwd(), 'public', 'icons');

function makeCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = makeCrcTable();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type 0
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const alpha = clamp01(a);
  const inv = 1 - alpha;
  buf[idx] = Math.round(buf[idx] * inv + r * alpha);
  buf[idx + 1] = Math.round(buf[idx + 1] * inv + g * alpha);
  buf[idx + 2] = Math.round(buf[idx + 2] * inv + b * alpha);
  buf[idx + 3] = Math.round(clamp01(buf[idx + 3] / 255 + alpha * (1 - buf[idx + 3] / 255)) * 255);
}

function sdRoundedRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - r;
}

function renderIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const pad = maskable ? 0 : size * 0.06;
  const radius = maskable ? 0 : size * 0.22;
  const half = size / 2;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const nx = x / size;
      const ny = y / size;

      // Gradient latar indigo (#4338ca) -> teal (#0d9488)
      const t = clamp01((nx + ny) * 0.5);
      const bgR = Math.round(lerp(67, 13, t));
      const bgG = Math.round(lerp(56, 148, t));
      const bgB = Math.round(lerp(202, 136, t));

      const distBg = sdRoundedRect(x + 0.5, y + 0.5, half, half, half - pad, half - pad, radius);
      const aaBg = clamp01(0.5 - distBg);
      if (aaBg <= 0) continue;

      rgba[idx] = bgR;
      rgba[idx + 1] = bgG;
      rgba[idx + 2] = bgB;
      rgba[idx + 3] = Math.round(aaBg * 255);

      // Kartu gelap transparan di tengah
      const cardHalf = size * (maskable ? 0.34 : 0.37);
      const distCard = sdRoundedRect(x + 0.5, y + 0.5, half, half, cardHalf, cardHalf, size * 0.12);
      const aaCard = clamp01(0.5 - distCard);
      if (aaCard > 0) {
        blendPixel(rgba, idx, 15, 23, 42, aaCard * 0.22);
      }

      // 3 baris checklist putih/lembut
      const bar1 = sdRoundedRect(
        x + 0.5,
        y + 0.5,
        size * 0.4,
        size * 0.34,
        size * 0.17,
        size * 0.032,
        size * 0.03,
      );
      const bar2 = sdRoundedRect(
        x + 0.5,
        y + 0.5,
        size * 0.48,
        size * 0.5,
        size * 0.25,
        size * 0.032,
        size * 0.03,
      );
      const bar3 = sdRoundedRect(
        x + 0.5,
        y + 0.5,
        size * 0.42,
        size * 0.66,
        size * 0.19,
        size * 0.032,
        size * 0.03,
      );

      blendPixel(rgba, idx, 255, 255, 255, clamp01(0.5 - bar1));
      blendPixel(rgba, idx, 224, 231, 255, clamp01(0.5 - bar2));
      blendPixel(rgba, idx, 204, 251, 241, clamp01(0.5 - bar3));

      // Lencana hijau di kanan atas & kuning di kanan bawah
      const dCheckCircle = Math.hypot(x + 0.5 - size * 0.72, y + 0.5 - size * 0.34) - size * 0.085;
      blendPixel(rgba, idx, 52, 211, 153, clamp01(0.5 - dCheckCircle));

      const dWarnCircle = Math.hypot(x + 0.5 - size * 0.72, y + 0.5 - size * 0.66) - size * 0.085;
      blendPixel(rgba, idx, 245, 158, 11, clamp01(0.5 - dWarnCircle));
    }
  }

  return encodePngRgba(size, size, rgba);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'pwa-192x192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(OUT_DIR, 'pwa-512x512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(OUT_DIR, 'pwa-maskable-512x512.png'), renderIcon(512, true));
fs.writeFileSync(path.join(OUT_DIR, 'apple-touch-icon.png'), renderIcon(180, false));
console.log('Generated PWA PNG icons in public/icons/');
