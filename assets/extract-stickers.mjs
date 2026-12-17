#!/usr/bin/env node
/**
 * Extracts 24 transparent 512x512 RGBA sticker PNGs from 4 2048x2048 sticker sheets
 * (3 cols x 2 rows each, numbers 1..6), dropping the bottom-right watermark band
 * (y >= 93.1% height) and using exterior BFS flood-fill so interior white areas
 * (stocking fluffy cuff, numeral outlines, white die-cut edge) remain 100% opaque.
 *
 * Usage:
 *   node assets/extract-stickers.mjs <sheet-dir>
 *   STICKER_SRC_DIR=/path/to/sheets node assets/extract-stickers.mjs
 *
 * Expects red-tree.jpg, yellow-stocking.jpg, blue-bell.jpg, green-snowflake.jpg in <sheet-dir>.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ASSETS_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname));
const OUT_DIR = path.join(ASSETS_DIR, "stickers");
fs.mkdirSync(OUT_DIR, { recursive: true });

const SRC_DIR = process.argv[2] || process.env.STICKER_SRC_DIR;
if (!SRC_DIR) {
  console.error("Usage: node assets/extract-stickers.mjs <sheet-dir>");
  console.error("Expected files: red-tree.jpg, yellow-stocking.jpg, blue-bell.jpg, green-snowflake.jpg");
  process.exit(1);
}

const SHEETS = [
  "red-tree",
  "yellow-stocking",
  "blue-bell",
  "green-snowflake",
].map((prefix) => ({
  src: path.join(SRC_DIR, `${prefix}.jpg`),
  prefix,
}));

for (const sheet of SHEETS) {
  if (!fs.existsSync(sheet.src)) {
    throw new Error(`Missing sticker sheet: ${sheet.src}`);
  }
}

function findSpans(flags, minLen = 40) {
  const spans = [];
  let start = -1;
  for (let i = 0; i < flags.length; i++) {
    if (flags[i] && start < 0) start = i;
    else if (!flags[i] && start >= 0) {
      if (i - start >= minLen) spans.push([start, i]);
      start = -1;
    }
  }
  if (start >= 0 && flags.length - start >= minLen) spans.push([start, flags.length]);
  return spans;
}

function isBgPixel(rgb, offset) {
  const r = rgb[offset], g = rgb[offset + 1], b = rgb[offset + 2];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  // Eat both off-white sheet background (~250) and faint gray die-cut drop shadow (~222..240)
  // so no floating hairline remains on dark backgrounds; stops cleanly at the colored sticker contour.
  return min >= 220 && (max - min) <= 18;
}

function extractSheet({ src, prefix }) {
  const dims = execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", src,
  ], { encoding: "utf8" }).trim();
  const [W, H] = dims.split("x").map(Number);
  const watermarkCutoffY = Math.floor(H * 0.931); // 1906 on 2048px -> cleanly excludes bottom-right watermark

  const rgb = execFileSync("ffmpeg", [
    "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1",
  ], { maxBuffer: W * H * 3 + 1024 * 1024 });

  const rowHas = new Uint8Array(watermarkCutoffY);
  const colHas = new Uint8Array(W);
  for (let y = 0; y < watermarkCutoffY; y++) {
    const base = y * W * 3;
    for (let x = 0; x < W; x++) {
      const i = base + x * 3;
      if (rgb[i] < 230 || rgb[i + 1] < 230 || rgb[i + 2] < 230) {
        rowHas[y] = 1;
        colHas[x] = 1;
      }
    }
  }
  const cols = findSpans(colHas, 100);
  const rows = findSpans(rowHas, 100);
  if (cols.length !== 3 || rows.length !== 2) {
    throw new Error(`Unexpected grid for ${prefix}: cols=${JSON.stringify(cols)} rows=${JSON.stringify(rows)}`);
  }

  // Compute safe non-overlapping cell bounds using midpoints between adjacent sticker spans
  const colBounds = cols.map(([a, b], idx) => {
    const left = idx === 0 ? Math.max(0, a - 28) : Math.floor((cols[idx - 1][1] + a) / 2);
    const right = idx === cols.length - 1 ? Math.min(W, b + 28) : Math.ceil((b + cols[idx + 1][0]) / 2);
    return [left, right];
  });
  const rowBounds = rows.map(([a, b], idx) => {
    const top = idx === 0 ? Math.max(0, a - 28) : Math.floor((rows[idx - 1][1] + a) / 2);
    const bot = idx === rows.length - 1 ? Math.min(watermarkCutoffY, b + 24) : Math.ceil((b + rows[idx + 1][0]) / 2);
    return [top, bot];
  });

  let num = 1;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const [x0, x1] = colBounds[c];
      const [y0, y1] = rowBounds[r];
      const cw = x1 - x0;
      const ch = y1 - y0;

      // Copy cell to RGBA with exterior BFS background transparency
      const cellRgb = Buffer.allocUnsafe(cw * ch * 3);
      for (let y = 0; y < ch; y++) {
        const srcOff = ((y0 + y) * W + x0) * 3;
        rgb.copy(cellRgb, y * cw * 3, srcOff, srcOff + cw * 3);
      }

      const visited = new Uint8Array(cw * ch);
      const queue = new Int32Array(cw * ch);
      let head = 0, tail = 0;

      const pushIfBg = (x, y) => {
        const p = y * cw + x;
        if (visited[p]) return;
        if (isBgPixel(cellRgb, p * 3)) {
          visited[p] = 1;
          queue[tail++] = p;
        }
      };

      for (let x = 0; x < cw; x++) {
        pushIfBg(x, 0);
        pushIfBg(x, ch - 1);
      }
      for (let y = 0; y < ch; y++) {
        pushIfBg(0, y);
        pushIfBg(cw - 1, y);
      }

      while (head < tail) {
        const p = queue[head++];
        const x = p % cw;
        const y = (p - x) / cw;
        if (x > 0) pushIfBg(x - 1, y);
        if (x + 1 < cw) pushIfBg(x + 1, y);
        if (y > 0) pushIfBg(x, y - 1);
        if (y + 1 < ch) pushIfBg(x, y + 1);
      }

      // Compute tight opaque bounding box and build RGBA buffer with 1px soft anti-alias edge
      const rgba = Buffer.allocUnsafe(cw * ch * 4);
      let minX = cw, minY = ch, maxX = -1, maxY = -1;
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const p = y * cw + x;
          const o3 = p * 3, o4 = p * 4;
          rgba[o4] = cellRgb[o3];
          rgba[o4 + 1] = cellRgb[o3 + 1];
          rgba[o4 + 2] = cellRgb[o3 + 2];
          if (visited[p]) {
            rgba[o4 + 3] = 0;
          } else {
            // Soft feathering if pixel borders transparent background and is very light gray
            const bordersBg =
              (x > 0 && visited[p - 1]) ||
              (x + 1 < cw && visited[p + 1]) ||
              (y > 0 && visited[p - cw]) ||
              (y + 1 < ch && visited[p + cw]);
            const lum = (cellRgb[o3] + cellRgb[o3 + 1] + cellRgb[o3 + 2]) / 3;
            rgba[o4 + 3] = (bordersBg && lum > 232) ? 140 : 255;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      const pad = 10;
      const bx = Math.max(0, minX - pad);
      const by = Math.max(0, minY - pad);
      const bw = Math.min(cw - bx, (maxX - minX + 1) + pad * 2);
      const bh = Math.min(ch - by, (maxY - minY + 1) + pad * 2);

      const outPng = path.join(OUT_DIR, `${prefix}-${num}.png`);
      const ff = spawnSync("ffmpeg", [
        "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${cw}x${ch}`, "-i", "pipe:0",
        "-vf", `crop=${bw}:${bh}:${bx}:${by},scale=488:488:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000`,
        outPng,
      ], { input: rgba });
      if (ff.status !== 0) throw new Error(`ffmpeg failed for ${outPng}: ${ff.stderr?.toString()}`);
      num++;
    }
  }
  console.log(`Extracted 6 stickers for ${prefix}`);
}

for (const sheet of SHEETS) extractSheet(sheet);
console.log("All 24 transparent sticker PNGs written to:", OUT_DIR);
