// 生成 1024x1024 扁平风格应用图标 PNG（零外部依赖）
// 设计：深色圆角底 + 红色弹头（真弹）+ 浅灰弹头（空包弹）
const fs = require('fs');
const zlib = require('zlib');

const W = 1024;
const H = 1024;
const px = Buffer.alloc(W * H * 4, 0);

function put(x, y, r, g, b, a) {
  const i = (y * W + x) * 4;
  px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
}

// 深色底（整幅方形，Windows 会自行做圆角遮罩）
const bg = [26, 26, 32];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, bg[0], bg[1], bg[2], 255);

// 弹头形状：上半圆 + 圆角矩形弹体 + 平底
function bullet(cx, top, w, h, color) {
  const [r, g, b] = color;
  const radius = w / 2;
  const bottom = top + h;
  const cy = top + radius; // 圆心
  for (let y = Math.floor(top); y < Math.ceil(bottom); y++) {
    for (let x = Math.floor(cx - radius - 1); x <= Math.ceil(cx + radius + 1); x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      let inside = false;
      if (y <= cy) {
        // 半圆顶
        const dx = x - cx, dy = y - cy;
        inside = dx * dx + dy * dy <= radius * radius;
      } else if (y <= bottom) {
        inside = Math.abs(x - cx) <= radius;
      }
      if (inside) put(x, y, r, g, b, 255);
    }
  }
}

// 红色真弹（大）
bullet(400, 232, 300, 560, [213, 69, 60]);
// 浅灰空包弹（小）
bullet(706, 360, 190, 432, [201, 201, 212]);

// 编码 PNG（RGBA，filter 0）
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;
  px.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8bit RGBA
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

fs.writeFileSync(process.argv[2] || 'app-icon.png', png);
console.log('PNG written:', process.argv[2] || 'app-icon.png', png.length, 'bytes');
