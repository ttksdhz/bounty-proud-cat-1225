// generate.js — draws "Proud Cat, Obvious Crime Scene" as a deterministic
// 1024x1024 PNG using only Node built-ins (no dependencies, no network).
// Scene: a smug orange tabby sits upright in the middle of a warm room,
// serenely pretending it had nothing to do with the flowerpot it just
// knocked over. Soil trails from the overturned pot toward the cat.
// Wordless: no text anywhere in the image.

import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

export const WIDTH = 1024;
export const HEIGHT = 1024;

// ---------------------------------------------------------------------------
// Tiny software rasterizer (RGBA canvas, opaque output)
// ---------------------------------------------------------------------------

const canvas = new Uint8Array(WIDTH * HEIGHT * 4);

function setPixel(x, y, c) {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || xi >= WIDTH || yi < 0 || yi >= HEIGHT) return;
  const i = (yi * WIDTH + xi) * 4;
  canvas[i] = c[0];
  canvas[i + 1] = c[1];
  canvas[i + 2] = c[2];
  canvas[i + 3] = 255;
}

function fillRect(x0, y0, x1, y1, c) {
  const xa = Math.max(0, Math.floor(x0));
  const xb = Math.min(WIDTH - 1, Math.ceil(x1));
  const ya = Math.max(0, Math.floor(y0));
  const yb = Math.min(HEIGHT - 1, Math.ceil(y1));
  for (let y = ya; y <= yb; y++) {
    for (let x = xa; x <= xb; x++) setPixel(x, y, c);
  }
}

function circle(cx, cy, r, c) {
  const r2 = r * r;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) setPixel(x, y, c);
    }
  }
}

function ellipse(cx, cy, rx, ry, c) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPixel(x, y, c);
    }
  }
}

// Even-odd scanline polygon fill. pts: [[x,y], ...]
function polygon(pts, c) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of pts) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) {
        setPixel(x, y, c);
      }
    }
  }
}

// Thick line with round caps, drawn as a chain of circles.
function line(x1, y1, x2, y2, w, c) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(len));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    circle(x1 + dx * t, y1 + dy * t, w / 2, c);
  }
}

// Quadratic bezier stroke, round caps.
function bezier(x1, y1, cx, cy, x2, y2, w, c) {
  let px = x1;
  let py = y1;
  for (let i = 1; i <= 40; i++) {
    const t = i / 40;
    const mt = 1 - t;
    const x = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
    const y = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
    line(px, py, x, y, w, c);
    px = x;
    py = y;
  }
}

// ---------------------------------------------------------------------------
// Palette (flat picture-book colours)
// ---------------------------------------------------------------------------

const WALL = [247, 230, 188];
const WALL_SOFT = [251, 239, 203];
const FLOOR = [220, 169, 104];
const FLOOR_LINE = [192, 138, 78];
const BASEBOARD = [253, 243, 216];
const RUG = [201, 111, 74];
const RUG_IN = [219, 138, 103];
const FRAME = [138, 90, 51];
const GLASS = [191, 224, 238];
const SUN = [255, 214, 107];
const CLOUD = [255, 255, 255];
const CAT = [237, 154, 62];
const CAT_LIGHT = [247, 201, 138];
const CAT_DARK = [217, 126, 34];
const PINK = [242, 160, 160];
const NOSE = [232, 122, 122];
const DARK = [59, 42, 32];
const SOIL = [91, 58, 36];
const SOIL_DARK = [70, 44, 26];
const POT = [201, 111, 74];
const POT_DARK = [168, 84, 54];
const LEAF = [94, 143, 62];
const LEAF_DARK = [78, 122, 58];
const BLUSH = [246, 180, 143];

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

function drawBackground() {
  fillRect(0, 0, WIDTH, 700, WALL);
  // soft sun patch on the wall behind the cat
  circle(512, 520, 330, WALL_SOFT);
  // floor
  fillRect(0, 700, WIDTH, HEIGHT, FLOOR);
  line(0, 782, WIDTH, 782, 4, FLOOR_LINE);
  line(0, 864, WIDTH, 864, 4, FLOOR_LINE);
  line(0, 946, WIDTH, 946, 4, FLOOR_LINE);
  // baseboard
  fillRect(0, 688, WIDTH, 712, BASEBOARD);
  // rug under the cat
  ellipse(560, 890, 340, 92, RUG);
  ellipse(560, 890, 280, 66, RUG_IN);

  // window, top left
  fillRect(64, 76, 296, 336, FRAME);
  fillRect(80, 92, 280, 320, GLASS);
  circle(180, 170, 42, SUN);
  circle(140, 260, 26, CLOUD);
  circle(168, 252, 32, CLOUD);
  circle(198, 262, 24, CLOUD);
  line(180, 92, 180, 320, 8, FRAME);
  line(80, 206, 280, 206, 8, FRAME);

  // small framed picture on the wall, top right
  fillRect(786, 96, 956, 252, FRAME);
  fillRect(800, 110, 942, 238, [253, 246, 227]);
  circle(900, 150, 22, SUN);
  polygon(
    [
      [800, 238],
      [850, 180],
      [900, 238],
    ],
    [139, 178, 111],
  );
  polygon(
    [
      [860, 238],
      [915, 195],
      [942, 238],
    ],
    [94, 143, 62],
  );
}

function drawTail() {
  // tail sweeps out to the LEFT of the body and curls up, so the right
  // side stays clear for the overturned pot
  bezier(395, 880, 300, 930, 262, 850, 34, CAT);
  bezier(262, 850, 246, 800, 288, 772, 34, CAT);
  // darker tip
  circle(292, 770, 17, CAT_DARK);
  // tail stripes
  line(322, 912, 300, 884, 10, CAT_DARK);
  line(276, 888, 258, 858, 10, CAT_DARK);
}

function drawPotAndMess() {
  // soil trail spilling from the pot mouth leftward toward the cat,
  // in the clear gap between cat and pot
  ellipse(712, 938, 58, 17, SOIL);
  ellipse(656, 950, 44, 14, SOIL);
  ellipse(612, 956, 28, 11, SOIL);
  circle(688, 918, 11, SOIL_DARK);
  circle(646, 930, 9, SOIL_DARK);
  circle(742, 956, 10, SOIL_DARK);
  circle(596, 946, 8, SOIL_DARK);
  circle(706, 962, 8, SOIL_DARK);
  circle(628, 966, 7, SOIL_DARK);

  // plant leaves sprawled out of the pot mouth
  polygon(
    [
      [748, 862],
      [692, 812],
      [722, 872],
    ],
    LEAF,
  );
  polygon(
    [
      [748, 878],
      [682, 848],
      [726, 894],
    ],
    LEAF_DARK,
  );
  polygon(
    [
      [748, 892],
      [698, 906],
      [742, 918],
    ],
    LEAF,
  );
  polygon(
    [
      [760, 856],
      [784, 812],
      [788, 856],
    ],
    LEAF_DARK,
  );
  line(748, 874, 704, 832, 7, LEAF_DARK);
  line(748, 878, 694, 860, 7, LEAF_DARK);

  // the overturned terracotta pot, lying on its side, mouth to the left,
  // fully clear of the cat so the mess reads at a glance
  polygon(
    [
      [752, 818],
      [928, 852],
      [928, 920],
      [752, 930],
    ],
    POT,
  );
  // rim band at the mouth
  polygon(
    [
      [736, 812],
      [764, 818],
      [764, 936],
      [736, 930],
    ],
    POT_DARK,
  );
  // dark opening with soil inside
  ellipse(750, 874, 15, 58, SOIL_DARK);
  // pot base edge
  line(928, 852, 928, 920, 10, POT_DARK);
  // a crack line on the pot
  line(830, 880, 858, 904, 5, POT_DARK);
  line(858, 904, 852, 918, 5, POT_DARK);
}

function drawCat() {
  // body, sitting upright
  ellipse(512, 770, 152, 178, CAT);
  // belly patch
  ellipse(512, 806, 96, 122, CAT_LIGHT);
  // side stripes
  line(386, 730, 402, 790, 13, CAT_DARK);
  line(382, 800, 400, 850, 13, CAT_DARK);
  line(638, 730, 622, 790, 13, CAT_DARK);
  line(642, 800, 624, 850, 13, CAT_DARK);

  // hind feet peeking out at the sides
  ellipse(392, 922, 56, 26, CAT);
  ellipse(632, 922, 56, 26, CAT);

  // front paws, neatly together
  ellipse(470, 912, 44, 30, CAT);
  ellipse(554, 912, 44, 30, CAT);
  line(470, 890, 470, 934, 4, CAT_DARK);
  line(554, 890, 554, 934, 4, CAT_DARK);

  // ears
  polygon(
    [
      [398, 392],
      [446, 296],
      [486, 398],
    ],
    CAT,
  );
  polygon(
    [
      [626, 392],
      [578, 296],
      [538, 398],
    ],
    CAT,
  );
  polygon(
    [
      [424, 380],
      [448, 322],
      [470, 382],
    ],
    PINK,
  );
  polygon(
    [
      [600, 380],
      [576, 322],
      [554, 382],
    ],
    PINK,
  );

  // head
  circle(512, 478, 136, CAT);
  // forehead stripes
  line(478, 356, 478, 392, 12, CAT_DARK);
  line(512, 348, 512, 386, 12, CAT_DARK);
  line(546, 356, 546, 392, 12, CAT_DARK);

  // smug half-closed eyes: white, pupil low, lid covering the top
  ellipse(452, 472, 32, 24, [255, 255, 255]);
  ellipse(572, 472, 32, 24, [255, 255, 255]);
  circle(452, 480, 12, DARK);
  circle(572, 480, 12, DARK);
  // lids (head colour over the top of each eye) + lid line, slanted
  // slightly down toward the nose: the bored, unbothered half-mast look
  ellipse(452, 452, 34, 16, CAT);
  ellipse(572, 452, 34, 16, CAT);
  bezier(420, 462, 452, 448, 484, 454, 5, DARK);
  bezier(540, 454, 572, 448, 604, 462, 5, DARK);

  // blush
  ellipse(424, 566, 24, 13, BLUSH);
  ellipse(600, 566, 24, 13, BLUSH);

  // nose + smug asymmetric smirk
  polygon(
    [
      [498, 534],
      [526, 534],
      [512, 552],
    ],
    NOSE,
  );
  // nose + one-sided smirk: short dip on the left, long upturn to the right
  bezier(512, 552, 500, 570, 484, 572, 5, DARK);
  bezier(512, 552, 530, 572, 556, 556, 5, DARK);

  // whiskers
  line(436, 548, 372, 532, 4, DARK);
  line(436, 562, 374, 562, 4, DARK);
  line(436, 576, 376, 592, 4, DARK);
  line(588, 548, 652, 532, 4, DARK);
  line(588, 562, 650, 562, 4, DARK);
  line(588, 576, 648, 592, 4, DARK);
}

function drawScene() {
  canvas.fill(0);
  drawBackground();
  drawTail();
  drawPotAndMess();
  drawCat();
}

// ---------------------------------------------------------------------------
// PNG encoder (colour type 2, RGB, filter 0, zlib via node:zlib)
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

export function render() {
  drawScene();
  const raw = Buffer.alloc(HEIGHT * (1 + WIDTH * 3));
  for (let y = 0; y < HEIGHT; y++) {
    raw[y * (1 + WIDTH * 3)] = 0; // filter: none
    for (let x = 0; x < WIDTH; x++) {
      const src = (y * WIDTH + x) * 4;
      const dst = y * (1 + WIDTH * 3) + 1 + x * 3;
      raw[dst] = canvas[src];
      raw[dst + 1] = canvas[src + 1];
      raw[dst + 2] = canvas[src + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(WIDTH, 0);
  ihdr.writeUInt32BE(HEIGHT, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Run directly: node generate.js  ->  writes /output/entry.png
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  mkdirSync("/output", { recursive: true });
  const png = render();
  writeFileSync("/output/entry.png", png);
  console.log(`wrote /output/entry.png (${png.length} bytes)`);
}
