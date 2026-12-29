// Generates public/og-image.png (1200x630) — navy bg, mint D+ tile, DUKAAN+ wordmark
const zlib = require('zlib');
const fs = require('fs');

const W = 1200, H = 630;
const buf = Buffer.alloc(W * H * 4);

const setPx = (x, y, r, g, b) => {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
};

// Background: vertical gradient navy-900 -> navy-700 with faint grid dots
for (let y = 0; y < H; y++) {
  const t = y / H;
  const r = Math.round(0x0E + (0x1B - 0x0E) * t);
  const g = Math.round(0x1F + (0x2D - 0x1F) * t);
  const b = Math.round(0x33 + (0x48 - 0x33) * t);
  for (let x = 0; x < W; x++) setPx(x, y, r, g, b);
}
for (let gy = 40; gy < H; gy += 40)
  for (let gx = 40; gx < W; gx += 40) setPx(gx, gy, 255, 255, 255);

const fillRect = (x0, y0, w, h, r, g, b) => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) setPx(x, y, r, g, b);
};
const fillRoundRect = (x0, y0, w, h, rad, r, g, b) => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const dx = Math.max(rad - (x - x0), (x - x0) - (w - 1 - rad), 0);
    const dy = Math.max(rad - (y - y0), (y - y0) - (h - 1 - rad), 0);
    if (dx * dx + dy * dy <= rad * rad) setPx(x, y, r, g, b);
  }
};

// 5x7 bitmap font
const FONT = {
  D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  U: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  K: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
  A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  N: ['X...X', 'XX..X', 'XX..X', 'X.X.X', 'X..XX', 'X..XX', 'X...X'],
  '+': ['.....', '..X..', '..X..', 'XXXXX', '..X..', '..X..', '.....'],
};
const drawText = (text, x0, y0, scale, r, g, b, spacing = 1) => {
  let cx = x0;
  for (const ch of text) {
    const rows = FONT[ch];
    if (!rows) { cx += 3 * scale; continue; }
    for (let ry = 0; ry < 7; ry++)
      for (let rx = 0; rx < 5; rx++)
        if (rows[ry][rx] === 'X') fillRect(cx + rx * scale, y0 + ry * scale, scale, scale, r, g, b);
    cx += (5 + spacing) * scale;
  }
  return cx - (spacing * scale); // width drawn (minus trailing spacing)
};

// Mint tile (gradient) with navy D+
const TX = 120, TY = (H - 200) / 2, TS = 200;
for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
  const t = (x + y) / (2 * TS);
  const r = Math.round(0x65 + (0x45 - 0x65) * t);
  const g = Math.round(0xD6 + (0xC4 - 0xD6) * t);
  const b = Math.round(0xB0 + (0x9D - 0xB0) * t);
  const dx = Math.max(28 - x, x - (TS - 1 - 28), 0);
  const dy = Math.max(28 - y, y - (TS - 1 - 28), 0);
  if (dx * dx + dy * dy <= 28 * 28) setPx(TX + x, TY + y, r, g, b);
}
const glyphScale = 13;
const gw = (5 + 1 + 5) * glyphScale; // D + plus
const gh = 7 * glyphScale;
drawText('D', TX + Math.round((TS - gw) / 2), TY + Math.round((TS - gh) / 2), glyphScale, 0x14, 0x2B, 0x46, 0);
drawText('+', TX + Math.round((TS - gw) / 2) + 6 * glyphScale, TY + Math.round((TS - gh) / 2), glyphScale, 0x14, 0x2B, 0x46, 0);

// Wordmark DUKAAN+ beside the tile
const wordScale = 17;
const wordY = Math.round((H - 7 * wordScale) / 2);
let wx = TX + TS + 70;
wx = drawText('DUKAAN', wx, wordY, wordScale, 255, 255, 255) + 1 * wordScale;
drawText('+', wx, wordY, wordScale, 0x65, 0xD6, 0xB0);

// Encode PNG
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
const crc32 = (b) => {
  let c = 0xffffffff;
  for (const byte of b) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const stride = W * 4 + 1;
const raw = Buffer.alloc(stride * H);
for (let y = 0; y < H; y++) {
  raw[y * stride] = 0;
  buf.copy(raw, y * stride + 1, y * W * 4, (y + 1) * W * 4);
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync('public/og-image.png', png);
console.log('written', png.length, 'bytes');
