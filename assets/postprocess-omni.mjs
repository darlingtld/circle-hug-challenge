#!/usr/bin/env node
/**
 * Two-beat 24s Omni video post-processor:
 *  - `--extract-last <id>`: extracts the crisp final frame of raw-<id>-a.mp4 to raw-<id>-a-last.png
 *    so Part B can be generated seamlessly via `generate_video --image.path`.
 *  - default (no args): renders 14 transparent 1920x1080 RGBA lower-third pills (Beat A & Beat B),
 *    crossfades raw-<id>-a.mp4 + raw-<id>-b.mp4 (~23.7s), applies dynamic Beat A (0..11.8s) and
 *    Beat B (11.8s..end) pills, and mixes two-part slow Mandarin toddler voiceovers over ducked Omni SFX.
 */
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ASSETS_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname));
const PROJECT_DIR = path.resolve(ASSETS_DIR, "..");
const VIDEOS_DIR = path.join(PROJECT_DIR, "videos");
const CHROME =
  process.env.CHROME_BIN ||
  (fs.existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : "google-chrome");

const STICKERS_DIR = path.join(ASSETS_DIR, "stickers");
function stickerImg(name) {
  const b64 = fs.readFileSync(path.join(STICKERS_DIR, `${name}.png`)).toString("base64");
  return `<img class="st-ico" src="data:image/png;base64,${b64}" />`;
}

const CLIPS = [
  {
    id: "01-warmup",
    voA: "stage-vo-01-a.mp3",
    voB: "stage-vo-01-b.mp3",
    pillA: () => `绕着艾莎转圈圈 · 认识 ${stickerImg("red-tree-1")} ${stickerImg("yellow-stocking-2")} ${stickerImg("blue-bell-3")} ${stickerImg("green-snowflake-4")} 贴纸`,
    pillB: () => `❄️ 艾莎施魔法！抱紧肩膀变身小雪人 ⭐`,
    accentA: "#38bdf8",
    accentB: "#fde047",
  },
  {
    id: "02-count-hug",
    voA: "stage-vo-02-a.mp3",
    voB: "stage-vo-02-b.mp3",
    pillA: () => `🐰 兔子跳转圈圈 · ❄️ 大风雪！2人抱一抱 ●●`,
    pillB: () => `🎲 骰子抽人数（2–6人）· ⛄ 抱成小雪球 · 老师来凑数`,
    accentA: "#fb923c",
    accentB: "#38bdf8",
  },
  {
    id: "03a-color-same",
    voA: "stage-vo-03a-a.mp3",
    voB: "stage-vo-03a-b.mp3",
    pillA: () => `🦊 踮脚转圈圈 · 看看贴纸 ${stickerImg("red-tree-1")} ${stickerImg("yellow-stocking-1")} ${stickerImg("blue-bell-1")} ${stickerImg("green-snowflake-1")}`,
    pillB: () => `一样图案抱一抱 · ${stickerImg("red-tree-1")}抱${stickerImg("red-tree-2")} · ${stickerImg("blue-bell-1")}抱${stickerImg("blue-bell-2")} 🙌`,
    accentA: "#fb7185",
    accentB: "#38bdf8",
  },
  {
    id: "03b-color-pair",
    voA: "stage-vo-03b-a.mp3",
    voB: "stage-vo-03b-b.mp3",
    pillA: () => `🎲 魔法骰子抽一对！${stickerImg("red-tree-1")} 红圣诞树 找 ${stickerImg("yellow-stocking-1")} 黄圣诞袜`,
    pillB: () => `${stickerImg("red-tree-1")} 🤝 ${stickerImg("yellow-stocking-1")} · 摇摇暖暖抱一抱 ☀️`,
    accentA: "#facc15",
    accentB: "#fb7185",
  },
  {
    id: "04a-num-same",
    voA: "stage-vo-04a-a.mp3",
    voB: "stage-vo-04a-b.mp3",
    pillA: () => `🐻 大步转圈圈 · 数数贴纸数字 ${stickerImg("red-tree-1")} ${stickerImg("yellow-stocking-2")} ${stickerImg("blue-bell-3")} ${stickerImg("green-snowflake-6")}`,
    pillB: () => `一样数字抱一抱 · ${stickerImg("yellow-stocking-2")} 🤝 ${stickerImg("blue-bell-2")} · ${stickerImg("red-tree-6")} 🤝 ${stickerImg("green-snowflake-6")}`,
    accentA: "#38bdf8",
    accentB: "#4ade80",
  },
  {
    id: "04b-num-pair",
    voA: "stage-vo-04b-a.mp3",
    voB: "stage-vo-04b-b.mp3",
    pillA: () => `🎲 数字好朋友配对！${stickerImg("red-tree-1")}找${stickerImg("yellow-stocking-2")} · ${stickerImg("blue-bell-3")}找${stickerImg("green-snowflake-4")} · ${stickerImg("red-tree-5")}找${stickerImg("blue-bell-6")}`,
    pillB: () => `${stickerImg("red-tree-1")} 🤝 ${stickerImg("yellow-stocking-2")} · ${stickerImg("red-tree-5")} 🤝 ${stickerImg("blue-bell-6")} 暖暖抱一抱 ☀️`,
    accentA: "#4ade80",
    accentB: "#facc15",
  },
  {
    id: "05-cooldown",
    voA: "stage-vo-05-a.mp3",
    voB: "stage-vo-05-b.mp3",
    pillA: () => `🫧 慢慢转圈坐下来 · 吸气闻花香 · 呼出小雪花`,
    pillB: () => `👸 艾莎挥棒点亮5颗星 · 城堡解冻大合影 ⭐`,
    accentA: "#7dd3fc",
    accentB: "#fde047",
  },
];

function extractLastFrame(clipId) {
  const inMp4 = path.join(VIDEOS_DIR, `raw-${clipId}-a.mp4`);
  const outPng = path.join(VIDEOS_DIR, `raw-${clipId}-a-last.png`);
  if (!fs.existsSync(inMp4)) throw new Error(`Missing ${inMp4}`);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-sseof", "-0.08", "-i", inMp4, "-frames:v", "1", outPng]);
  console.log("Extracted last frame:", outPng);
}

function probeDuration(filePath) {
  const out = execFileSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", filePath,
  ], { encoding: "utf8" }).trim();
  return parseFloat(out);
}

async function renderOverlayPngs() {
  const chrome = spawn(
    CHROME,
    ["--remote-debugging-port=0", "--window-size=1920,1080", "--no-sandbox", "about:blank"],
    { stdio: ["ignore", "pipe", "pipe"] }
  );
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = "";
    chrome.stderr.on("data", (d) => {
      buf += d.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) resolve(m[1]);
    });
    setTimeout(() => reject(new Error("Chrome CDP start timeout")), 15000);
  });

  const listUrl = wsUrl.replace(/^ws:/, "http:").replace(/\/devtools\/browser\/.*$/, "/json");
  const targets = await (await fetch(listUrl)).json();
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));

  let id = 1;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) p.reject(new Error(m.error.message));
      else p.resolve(m.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const i = id++;
      pending.set(i, { resolve, reject });
      ws.send(JSON.stringify({ id: i, method, params }));
    });

  await send("Page.enable");
  const { frameTree } = await send("Page.getFrameTree");
  const frameId = frameTree.frame.id;
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });

  async function snapPill(text, accent, outPng) {
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8" /><style>
      html, body { margin: 0; padding: 0; width: 1920px; height: 1080px; background: transparent; overflow: hidden;
        font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif; }
      .wrap { position: fixed; left: 0; right: 0; bottom: 38px; display: flex; justify-content: center; }
      .pill {
        background: rgba(10, 28, 56, 0.92);
        color: #ffffff;
        border: 5px solid ${accent};
        border-radius: 999px;
        padding: 12px 40px;
        font-size: 40px;
        font-weight: 900;
        letter-spacing: 1px;
        box-shadow: 0 14px 36px rgba(6, 18, 38, 0.48);
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        max-width: 1840px;
      }
      .st-ico {
        height: 64px;
        width: 64px;
        object-fit: contain;
        filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.45));
        vertical-align: middle;
        flex: none;
      }
    </style></head><body><div class="wrap"><div class="pill">${text}</div></div></body></html>`;
    await send("Page.setDocumentContent", { frameId, html });
    await new Promise((r) => setTimeout(r, 250));
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(outPng, Buffer.from(data, "base64"));
  }

  for (const clip of CLIPS) {
    await snapPill(clip.pillA(), clip.accentA, path.join(VIDEOS_DIR, `.ov-${clip.id}-a.png`));
    await snapPill(clip.pillB(), clip.accentB, path.join(VIDEOS_DIR, `.ov-${clip.id}-b.png`));
  }

  ws.close();
  chrome.kill();
}

async function muxAll(onlyIds = null) {
  const targets = onlyIds && onlyIds.length > 0 ? CLIPS.filter((c) => onlyIds.includes(c.id)) : CLIPS;

  for (const clip of targets) {
    const rawA = path.join(VIDEOS_DIR, `raw-${clip.id}-a.mp4`);
    const rawB = path.join(VIDEOS_DIR, `raw-${clip.id}-b.mp4`);
    const lastPng = path.join(VIDEOS_DIR, `raw-${clip.id}-a-last.png`);
    const voA = path.join(ASSETS_DIR, clip.voA);
    const voB = path.join(ASSETS_DIR, clip.voB);
    const outPath = path.join(VIDEOS_DIR, `${clip.id}.mp4`);

    if (!fs.existsSync(rawA) || !fs.existsSync(rawB)) {
      throw new Error(`Missing raw parts for ${clip.id}: ${rawA} / ${rawB}`);
    }

    const durA = probeDuration(rawA);
    const fadeDur = 0.40;
    const xfadeOffset = Math.max(0.5, durA - fadeDur).toFixed(3);
    const voBDelayMs = Math.round((Number(xfadeOffset) + 0.45) * 1000);

    // Clean unobstructed 1080p video: zero burned-in dark bars or pills covering children!
    // [0:v] & [1:v] -> scale 1920x1080, fps 24 -> seamless xfade
    // [0:a] & [1:a] -> acrossfade -> duck to 0.24 -> mix slow Mandarin voiceovers A (+550ms) and B (+voBDelayMs)
    const filterComplex = [
      `[0:v]scale=1920:1080:flags=lanczos,fps=24,format=yuv420p,settb=AVTB[v0]`,
      `[1:v]scale=1920:1080:flags=lanczos,fps=24,format=yuv420p,settb=AVTB[v1]`,
      `[v0][v1]xfade=transition=fade:duration=${fadeDur}:offset=${xfadeOffset}[vout]`,
      `[0:a][1:a]acrossfade=d=${fadeDur}:c1=tri:c2=tri,volume=0.24[sfx]`,
      `[2:a]adelay=550|550,volume=1.38[va]`,
      `[3:a]adelay=${voBDelayMs}|${voBDelayMs},volume=1.38[vb]`,
      `[sfx][va][vb]amix=inputs=3:duration=first:dropout_transition=0[aout]`,
    ].join(";");

    execFileSync("ffmpeg", [
      "-y", "-v", "error",
      "-i", rawA,
      "-i", rawB,
      "-i", voA,
      "-i", voB,
      "-filter_complex", filterComplex,
      "-map", "[vout]",
      "-map", "[aout]",
      "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
      "-movflags", "+faststart",
      outPath,
    ]);

    for (const tmp of [rawA, rawB, lastPng]) {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    }
    const finalDur = probeDuration(outPath);
    console.log("Muxed clean 24s video:", outPath, `(${finalDur.toFixed(2)}s, ${(fs.statSync(outPath).size / 1024 / 1024).toFixed(2)} MB)`);
  }
}

const exIdx = process.argv.indexOf("--extract-last");
const onlyIdx = process.argv.indexOf("--only");
if (exIdx >= 0) {
  const ids = process.argv.slice(exIdx + 1);
  for (const id of ids) extractLastFrame(id);
} else if (onlyIdx >= 0) {
  muxAll(process.argv.slice(onlyIdx + 1)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else {
  muxAll().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
