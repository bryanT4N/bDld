import zlib from "node:zlib";

// B站粉 with its saturation lowered, as a diagonal gradient from the top left.
const LIGHT = [0xf0, 0x8c, 0xab];
const DARK = [0xd4, 0x5a, 0x82];

const clamp = (x) => Math.min(1, Math.max(0, x));

function segmentDistance(x, y, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

// Distance to the nearest of several polylines, each a list of [x, y] points.
function lines(...paths) {
  const segments = paths.flatMap((points) => points.slice(1).map((p, i) => [...points[i], ...p]));
  return (x, y) => Math.min(...segments.map((s) => segmentDistance(x, y, ...s)));
}

// Distance to the right half of a circle, an open line ending at its top and bottom.
function rightArc(cx, cy, r) {
  return (x, y) =>
    x >= cx ? Math.abs(Math.hypot(x - cx, y - cy) - r) : Math.min(Math.hypot(x - cx, y - cy + r), Math.hypot(x - cx, y - cy - r));
}

// Signed distance to a rounded rectangle, negative inside.
function roundRect(cx, cy, halfWidth, halfHeight, r) {
  return (x, y) => {
    const qx = Math.abs(x - cx) - halfWidth + r;
    const qy = Math.abs(y - cy) - halfHeight + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };
}

// A down arrow: the shaft runs from top to bottom at cx, and the head reaches `half` to each side.
function arrow(cx, top, bottom, half) {
  return lines([[cx, top], [cx, bottom]], [[cx - half, bottom - half], [cx, bottom], [cx + half, bottom - half]]);
}

/**
 * The glyph on a 20-unit grid with Material Symbols' 2-unit stroke, as the signed distance from
 * a grid position to the nearest stroke edge: a video frame holding "B↓". At 16 px the letter
 * would blur, so the frame holds only the arrow; small sizes also thicken the stroke so it stays
 * close to two pixels.
 */
function glyph(size) {
  const stroke = size <= 16 ? 2.6 : size <= 32 ? 2.3 : 2;
  const frame = roundRect(10, 10, 9.25, 7.75, 3.4);
  const ring = (x, y) => Math.abs(frame(x, y)) - stroke / 2;
  if (size <= 16) {
    const down = arrow(10, 6.4, 13.6, 3);
    return (x, y) => Math.min(ring(x, y), down(x, y) - stroke / 2);
  }
  // "B↓" sits about 2.5 units inside the frame, with a 1-unit gap between letter and arrow. Its
  // stroke stays 1.5 units at every size, so the gap and the B's counters stay open at 32 px.
  // The lower bowl is a little wider than the upper one.
  const letter = lines([[5, 6.4], [5, 13.6]], [[5, 6.4], [6.95, 6.4]], [[5, 9.85], [7.05, 9.85]], [[5, 13.6], [7.05, 13.6]]);
  const upperBowl = rightArc(6.95, 8.125, 1.725);
  const lowerBowl = rightArc(7.05, 11.725, 1.875);
  const down = arrow(13.2, 6.4, 13.6, 1.8);
  return (x, y) => Math.min(ring(x, y), Math.min(letter(x, y), upperBowl(x, y), lowerBowl(x, y), down(x, y)) - 0.75);
}

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "latin1");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/** PNG bytes for a width x height RGBA image; `pixel(x, y)` returns [r, g, b, a] at pixel centres in [0, 1). */
export function png(width, height, pixel) {
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let py = 0; py < height; py++) {
    raw[py * (width * 4 + 1)] = 0;
    for (let px = 0; px < width; px++) {
      const o = py * (width * 4 + 1) + 1 + px * 4;
      const [r, g, b, a] = pixel(px, py);
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
      raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * The extension icon as PNG bytes: a line glyph in the style of Chrome's toolbar icons. From
 * 48 px up it keeps Chrome's transparent margin (16 px at 128).
 */
export function iconPng(size) {
  const margin = size >= 128 ? 16 : size >= 48 ? 4 : size / 16;
  const scale = (size - 2 * margin) / 20;
  const shape = glyph(size);
  return png(size, size, (px, py) => {
    const x = (px + 0.5 - margin) / scale;
    const y = (py + 0.5 - margin) / scale;
    const t = clamp((x * 0.35 + y * 0.65) / 20);
    const alpha = clamp(0.5 - shape(x, y) * scale);
    return [...LIGHT.map((c, i) => Math.round(c + (DARK[i] - c) * t)), Math.round(alpha * 255)];
  });
}

/** A neutral blue-grey gradient used as a stand-in video cover. */
export function coverPng(width, height) {
  return png(width, height, (x, y) => {
    const t = (x / width) * 0.6 + (y / height) * 0.4;
    return [Math.round(96 + 60 * t), Math.round(118 + 56 * t), Math.round(140 + 50 * t), 255];
  });
}
