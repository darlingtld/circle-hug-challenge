#!/usr/bin/env node
/**
 * Deterministically renders all 11 classroom videos from assets/video-stage.html:
 * - 4 seamless clockwise animal walk loops (8.0s, 720p, muted)
 * - 7 two-beat gameplay teaching videos (24.0s, 1080p, Mandarin toddler VO + marimba BGM, zero text occlusion)
 *
 * Usage:
 *   node assets/render-videos.mjs               # render all 11
 *   node assets/render-videos.mjs 01-warmup     # render specific clip(s)
 *   CHROME_BIN=/path/to/chrome node assets/render-videos.mjs
 */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";

const ASSETS_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname));
const PROJECT_DIR = path.resolve(ASSETS_DIR, "..");
const VIDEOS_DIR = path.join(PROJECT_DIR, "videos");
const CHROME =
  process.env.CHROME_BIN ||
  (fs.existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : "google-chrome");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".mp3": "audio/mpeg",
};

const CLIPS = [
  { id: "walk-kids",       dur: 8.0, fps: 24, w: 1280, h: 720, audio: null },
  { id: "walk-01-penguin", dur: 8.0, fps: 24, w: 1280, h: 720, audio: null },
  { id: "walk-02-rabbit",  dur: 8.0, fps: 24, w: 1280, h: 720, audio: null },
  { id: "walk-03-fox",     dur: 8.0, fps: 24, w: 1280, h: 720, audio: null },
  { id: "walk-04-bear",    dur: 8.0, fps: 24, w: 1280, h: 720, audio: null },
  { id: "01-warmup",     dur: 24.0, fps: 24, w: 1920, h: 1080, audio: { voA: "stage-vo-01-a.mp3",  voB: "stage-vo-01-b.mp3",  delayBMs: 12000 } },
  { id: "02-count-hug",  dur: 24.0, fps: 24, w: 1920, h: 1080, audio: { voA: "stage-vo-02-a.mp3",  voB: "stage-vo-02-b.mp3",  delayBMs: 11800 } },
  { id: "03a-color-same",dur: 24.0, fps: 24, w: 1920, h: 1080, audio: { voA: "stage-vo-03a-a.mp3", voB: "stage-vo-03a-b.mp3", delayBMs: 11600 } },
  { id: "03b-color-pair",dur: 24.0, fps: 24, w: 1920, h: 1080, audio: { voA: "stage-vo-03b-a.mp3", voB: "stage-vo-03b-b.mp3", delayBMs: 11200 } },
  { id: "04a-num-same",  dur: 24.0, fps: 24, w: 1920, h: 1080, audio: { voA: "stage-vo-04a-a.mp3", voB: "stage-vo-04a-b.mp3", delayBMs: 11600 } },
  { id: "04b-num-pair",  dur: 24.0, fps: 24, w: 1920, h: 1080, audio: { voA: "stage-vo-04b-a.mp3", voB: "stage-vo-04b-b.mp3", delayBMs: 11200 } },
  { id: "05-cooldown",   dur: 24.0, fps: 24, w: 1920, h: 1080, audio: { voA: "stage-vo-05-a.mp3",  voB: "stage-vo-05-b.mp3",  delayBMs: 11200 } },
];

async function ensurePatrolBgm() {
  const p = path.join(ASSETS_DIR, "bgm-patrol.mp3");
  if (fs.existsSync(p)) return { path: p, temp: false };
  execFileSync("node", [path.join(ASSETS_DIR, "build-media.mjs")], { stdio: "inherit" });
  return { path: p, temp: true };
}

async function main() {
  const filterArgs = process.argv.slice(2);
  const targets = filterArgs.length ? CLIPS.filter((c) => filterArgs.includes(c.id)) : CLIPS;
  if (!targets.length) throw new Error(`No matching clips for args: ${filterArgs.join(" ")}`);

  const bgmInfo = targets.some((c) => c.audio) ? await ensurePatrolBgm() : null;

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    const fp = path.join(ASSETS_DIR, urlPath === "/" ? "video-stage.html" : urlPath);
    if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(fp).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(fp).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;

  const cdpPort = 9970 + Math.floor(Math.random() * 25);
  const chrome = spawn(CHROME, [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    `--remote-debugging-port=${cdpPort}`,
    "--window-size=1920,1080",
    `http://127.0.0.1:${port}/video-stage.html`,
  ], { stdio: "ignore" });

  let wsUrl = null;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 200));
    try {
      const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
  }
  if (!wsUrl) throw new Error("Failed to connect to headless Chrome CDP");

  const ws = new WebSocket(wsUrl);
  await new Promise((r) => (ws.onopen = r));
  let nextId = 1;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || "Eval error");
    return r.result?.value;
  };

  await send("Page.enable");
  await send("Runtime.enable");
  await evalJs("window.__assetsReady");

  for (const clip of targets) {
    const outPath = path.join(VIDEOS_DIR, `${clip.id}.mp4`);
    const totalFrames = Math.round(clip.dur * clip.fps);

    const ffArgs = [
      "-y", "-v", "error",
      "-f", "image2pipe", "-vcodec", "mjpeg", "-r", String(clip.fps), "-i", "-",
    ];
    if (clip.audio) {
      ffArgs.push(
        "-t", String(clip.dur), "-i", bgmInfo.path,
        "-i", path.join(ASSETS_DIR, clip.audio.voA),
        "-i", path.join(ASSETS_DIR, clip.audio.voB),
        "-filter_complex",
        [
          `[0:v]scale=${clip.w}:${clip.h}:flags=lanczos,format=yuv420p[vout]`,
          `[1:a]afade=t=in:st=0:d=0.4,afade=t=out:st=${(clip.dur - 0.8).toFixed(2)}:d=0.8,volume=0.18[bgm]`,
          `[2:a]adelay=550|550,volume=1.42[va]`,
          `[3:a]adelay=${clip.audio.delayBMs}|${clip.audio.delayBMs},volume=1.42[vb]`,
          `[bgm][va][vb]amix=inputs=3:duration=first:dropout_transition=0[aout]`,
        ].join(";"),
        "-map", "[vout]", "-map", "[aout]",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart",
        outPath
      );
    } else {
      ffArgs.push(
        "-vf", `scale=${clip.w}:${clip.h}:flags=lanczos,format=yuv420p`,
        "-an",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        outPath
      );
    }

    const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "inherit", "inherit"] });
    const ffDone = new Promise((resolve, reject) => {
      ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
      ff.on("error", reject);
    });

    for (let f = 0; f < totalFrames; f++) {
      const t = f / clip.fps;
      const b64 = await evalJs(`window.renderClipFrame(${JSON.stringify(clip.id)}, ${t.toFixed(4)}); canvas.toDataURL("image/jpeg", 0.94).slice(23);`);
      const buf = Buffer.from(b64, "base64");
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once("drain", r));
      }
    }
    ff.stdin.end();
    await ffDone;
    console.log(`Rendered ${clip.id}.mp4 (${clip.w}x${clip.h}, ${clip.dur}s, ${(fs.statSync(outPath).size / 1024 / 1024).toFixed(2)} MB)`);
  }

  ws.close();
  chrome.kill();
  server.close();
  if (bgmInfo?.temp && fs.existsSync(bgmInfo.path)) fs.unlinkSync(bgmInfo.path);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
