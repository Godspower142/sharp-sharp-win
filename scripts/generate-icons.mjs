import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Standard CRC32 implementation for PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    if (c & 1) {
      c = 0xedb88320 ^ (c >>> 1);
    } else {
      c = c >>> 1;
    }
  }
  CRC_TABLE[n] = c;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const toCrc = Buffer.concat([typeBuf, data]);
  const crcVal = crc32(toCrc);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal, 0);

  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function drawCrown(width, height, isMaskable) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  
  // Colors
  // Purple-900: #3B0764 -> 59, 7, 100
  const bgR = 59, bgG = 7, bgB = 100, bgA = 255;
  // Crown Yellow: #FACC15 -> 250, 204, 21
  const crownR = 250, crownG = 204, crownB = 21;
  // Crown Accent / Highlight: #FEF08A -> 254, 240, 138
  const accR = 254, accG = 240, accB = 138;

  // Scale crown geometry
  // Maskable needs safe margin: 80% safe zone
  const scale = isMaskable ? 0.42 : 0.52;
  const cx = width / 2;
  const cy = height * 0.52;
  const crownW = width * scale;
  const crownH = crownW * 0.72;

  // Crown polygon definition relative to normalized coords [-1..1, -1..1]
  // 5 points at top: (-1, -0.6), (-0.5, -0.1), (0, -0.9), (0.5, -0.1), (1, -0.6)
  // Base: from (0.85, 0.7) to (-0.85, 0.7)
  const left = cx - crownW / 2;
  const right = cx + crownW / 2;
  const top = cy - crownH / 2;
  const bottom = cy + crownH / 2;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * (width * 4 + 1);
    raw[rowOffset] = 0; // Filter byte 0 (None)

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;

      // Default background: purple-900
      let r = bgR, g = bgG, b = bgB, a = bgA;

      // Check if inside crown boundary
      if (x >= left && x <= right && y >= top && y <= bottom) {
        const nx = (x - cx) / (crownW / 2); // -1 to 1
        const ny = (y - cy) / (crownH / 2); // -1 to 1

        // Crown silhouette check:
        // Base box: ny between 0.35 and 0.75, |nx| <= 0.82
        const isBase = ny >= 0.35 && ny <= 0.75 && Math.abs(nx) <= 0.82;
        // Base trim line: ny between 0.65 and 0.75
        const isTrim = ny >= 0.65 && ny <= 0.75 && Math.abs(nx) <= 0.82;

        // Spikes: 3 main peaks at nx = -0.75, nx = 0, nx = 0.75
        // V valleys at nx = -0.38, nx = 0.38
        let spikeTop = 1.0;
        const absX = Math.abs(nx);
        if (absX < 0.38) {
          // Center peak (peaks at 0 with ny = -0.85, valleys at 0.38 with ny = 0.1)
          spikeTop = -0.85 + (absX / 0.38) * 0.95;
        } else if (absX <= 0.85) {
          // Outer peaks (valleys at 0.38 with ny = 0.1, peaks at 0.75 with ny = -0.55, outer edge at 0.85 with ny = 0.4)
          if (absX <= 0.75) {
            spikeTop = 0.1 - ((absX - 0.38) / 0.37) * 0.65;
          } else {
            spikeTop = -0.55 + ((absX - 0.75) / 0.1) * 0.95;
          }
        }

        const isSpikeBody = ny >= spikeTop && ny <= 0.38 && absX <= 0.82;

        // Jewels on peak tips (circles)
        const dCenterTip = Math.hypot(nx - 0, ny - -0.85);
        const dLeftTip = Math.hypot(nx - -0.75, ny - -0.55);
        const dRightTip = Math.hypot(nx - 0.75, ny - -0.55);
        const isJewel = dCenterTip < 0.12 || dLeftTip < 0.11 || dRightTip < 0.11;

        if (isBase || isSpikeBody || isJewel) {
          if (isTrim || isJewel) {
            r = accR;
            g = accG;
            b = accB;
          } else {
            r = crownR;
            g = crownG;
            b = crownB;
          }
        }
      }

      raw[pxOffset] = r;
      raw[pxOffset + 1] = g;
      raw[pxOffset + 2] = b;
      raw[pxOffset + 3] = a;
    }
  }

  return raw;
}

function generatePng(width, height, isMaskable = false) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdrChunk = createChunk('IHDR', ihdrData);

  // Scanline data & IDAT
  const rawScanlines = drawCrown(width, height, isMaskable);
  const compressed = zlib.deflateSync(rawScanlines, { level: 9 });
  const idatChunk = createChunk('IDAT', compressed);

  // IEND
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const outDir = path.join(process.cwd(), 'public', 'icons');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

fs.writeFileSync(path.join(outDir, 'icon-192.png'), generatePng(192, 192, false));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), generatePng(512, 512, false));
fs.writeFileSync(path.join(outDir, 'icon-maskable-192.png'), generatePng(192, 192, true));
fs.writeFileSync(path.join(outDir, 'icon-maskable-512.png'), generatePng(512, 512, true));

console.log('Successfully generated icons in public/icons');

