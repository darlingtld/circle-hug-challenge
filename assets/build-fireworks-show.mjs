#!/usr/bin/env node
/**
 * Assembles the 55.2s 1080p 24fps Disney Ice Castle Projection Fireworks Show
 * (`videos/05-cooldown.mp4`, <=45 MiB) from:
 *   - 6 AI-generated 1080p clips in `assets/fireworks-show/clips/`
 *   - Deterministic stone-blended 4-sticker architectural projection overlays (`projection-overlay.html`)
 *   - `music/s7-let-it-go.mp3` climax slice (152.8s -> 208.0s)
 *   - Opening/closing Mandarin VO cues (`vo-open.mp3`, `vo-close.mp3`)
 *
 * Usage:
 *   node assets/build-fireworks-show.mjs
 */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn, execFileSync } from "node:child_process";

const ASSETS_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname));
const PROJECT_DIR = path.resolve(ASSETS_DIR, "..");
const SHOW_DIR = path.join(ASSETS_DIR, "fireworks-show");
const CLIPS_DIR = path.join(SHOW_DIR, "clips");
const TMP_DIR = path.join(SHOW_DIR, ".tmp-build");
const OUT_VIDEO = path.join(PROJECT_DIR, "videos", "05-cooldown.mp4");

const CHROME =
  process.env.CHROME_BIN ||
  (fs.existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : "google-chrome");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const REQUIRED_CLIPS = [
  { file: "clip1-act1.mp4",     dur: 11.8 }, // 0.0 - 11.8s
  { file: "clip2-act2.mp4",     dur: 13.7 }, // 11.8 - 25.5s
  { file: "clip3-act3a.mp4",    dur: 5.5  }, // 25.5 - 31.0s
  { file: "clip4-closeup2.mp4", dur: 4.0  }, // 31.0 - 35.0s
  { file: "clip5-act3b.mp4",    dur: 9.6  }, // 35.0 - 44.6s
  { file: "clip6-act4.mp4",     dur: 10.6 }, // 44.6 - 55.2s
];

function runFfmpeg(args) {
  execFileSync("ffmpeg", ["-y", "-v", "error", ...args], { stdio: "inherit" });
}

async function waitForCdp(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("Chrome CDP failed to start");
}

async function renderOverlayPasses() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    const fp = path.join(ASSETS_DIR, urlPath.replace(/^\/+/, ""));
    if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(fp).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(fp).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;

  const cdpPort = 9940 + Math.floor(Math.random() * 40);
  const chrome = spawn(CHROME, [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    `--remote-debugging-port=${cdpPort}`,
    "--window-size=1920,1080",
    "--hide-scrollbars",
    `http://127.0.0.1:${port}/fireworks-show/projection-overlay.html`,
  ], { stdio: "ignore" });

  let ws;
  try {
    const wsUrl = await waitForCdp(cdpPort);
    ws = new WebSocket(wsUrl);
    await new Promise((r, rej) => { ws.onopen = r; ws.onerror = rej; });
    let msgId = 0;
    const pending = new Map();
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const { resolve, reject } = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
      }
    };
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = ++msgId;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });

    let ready = false;
    for (let i = 0; i < 100; i++) {
      const r = await send("Runtime.evaluate", { expression: "window.__overlayReady === true", returnByValue: true });
      if (r.result?.value === true) { ready = true; break; }
      await new Promise((res) => setTimeout(res, 100));
    }
    if (!ready) throw new Error("projection-overlay.html never became ready");

    const passes = [
      { name: "inhale",   dur: 1.0,  out: path.join(TMP_DIR, "ov-inhale.mov") },
      { name: "stickers", dur: 13.7, out: path.join(TMP_DIR, "ov-stickers.mov") },
      { name: "finale",   dur: 10.6, out: path.join(TMP_DIR, "ov-finale.mov") },
    ];

    for (const p of passes) {
      const frames = Math.round(p.dur * 24);
      console.log(`Rendering overlay pass "${p.name}" (${frames} frames @ 24fps)...`);
      const ff = spawn("ffmpeg", [
        "-y", "-v", "error",
        "-f", "image2pipe", "-vcodec", "png", "-r", "24", "-i", "pipe:0",
        "-c:v", "png", "-pix_fmt", "rgba",
        p.out,
      ], { stdio: ["pipe", "inherit", "pipe"] });
      let errText = "";
      ff.stderr.on("data", (d) => (errText += d.toString()));

      for (let i = 0; i < frames; i++) {
        const t = (i / 24).toFixed(5);
        const ev = await send("Runtime.evaluate", {
          expression: `window.renderPassFrame(${JSON.stringify(p.name)}, ${t})`,
          returnByValue: true,
        });
        if (ev.exceptionDetails) throw new Error(ev.exceptionDetails.text || "Overlay render exception");
        const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
        const buf = Buffer.from(shot.data, "base64");
        if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once("drain", res));
      }
      ff.stdin.end();
      const code = await new Promise((res) => ff.on("close", res));
      if (code !== 0) throw new Error(`Overlay ffmpeg failed (${code}): ${errText}`);
    }
  } finally {
    if (ws) ws.close();
    chrome.kill("SIGKILL");
    server.close();
  }
}

async function main() {
  for (const c of REQUIRED_CLIPS) {
    const p = path.join(CLIPS_DIR, c.file);
    if (!fs.existsSync(p)) throw new Error(`Missing required AI clip: ${p}`);
  }
  fs.mkdirSync(TMP_DIR, { recursive: true });

  await renderOverlayPasses();

  // 1) Prepare each of the 6 segments (1920x1080 @ 24fps, limited-range yuv420p, exact durations)
  console.log("Compositing 6 segments...");

  // Seg 1: Clip 1 (0..11.8s) + dark inhale & converging ice star on final 1.0s (10.8..11.8s)
  const seg1 = path.join(TMP_DIR, "seg1.mkv");
  runFfmpeg([
    "-i", path.join(CLIPS_DIR, "clip1-act1.mp4"),
    "-itsoffset", "10.8", "-i", path.join(TMP_DIR, "ov-inhale.mov"),
    "-filter_complex", "[0:v]trim=0:11.8,setpts=PTS-STARTPTS,fps=24,scale=1920:1080:flags=lanczos,fade=t=in:st=0:d=0.4[base];[base][1:v]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[v]",
    "-map", "[v]", "-t", "11.8", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-an", seg1,
  ]);

  // Seg 2: Clip 2 (11.8..25.5s, 13.7s) + stone-blended 4-sticker projection + smooth digital push-in Close-up #1 (local 6.7..10.7s = global 18.5..22.5s)
  const seg2Raw = path.join(TMP_DIR, "seg2-raw.mkv");
  runFfmpeg([
    "-i", path.join(CLIPS_DIR, "clip2-act2.mp4"),
    "-i", path.join(TMP_DIR, "ov-stickers.mov"),
    "-filter_complex", "[0:v]trim=0:13.7,setpts=PTS-STARTPTS,fps=24,scale=1920:1080:flags=lanczos[base];[base][1:v]overlay=0:0:format=auto,format=yuv420p[v]",
    "-map", "[v]", "-t", "13.7", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-an", seg2Raw,
  ]);

  // Apply pixel-locked digital zoompush (1.0 -> 1.32 -> 1.0 centered on castle facade x=0.50, y=0.63) during local t=6.7..10.7s (frames 161..257)
  const seg2 = path.join(TMP_DIR, "seg2.mkv");
  const zExpr = "if(between(it,6.7,10.7),1+0.32*pow(sin((it-6.7)/4.0*PI),2),1)";
  runFfmpeg([
    "-i", seg2Raw,
    "-vf", `zoompan=z='${zExpr}':x='iw/2-(iw/zoom/2)':y='ih*0.63-(ih/zoom*0.63)':d=1:s=1920x1080:fps=24,format=yuv420p`,
    "-t", "13.7", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-an", seg2,
  ]);

  // Seg 3: Clip 3 (25.5..31.0s, 5.5s) — fan barrage
  const seg3 = path.join(TMP_DIR, "seg3.mkv");
  runFfmpeg([
    "-i", path.join(CLIPS_DIR, "clip3-act3a.mp4"),
    "-vf", "trim=0:5.5,setpts=PTS-STARTPTS,fps=24,scale=1920:1080:flags=lanczos,format=yuv420p",
    "-t", "5.5", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-an", seg3,
  ]);

  // Seg 4: Clip 4 (31.0..35.0s, 4.0s) — Close-up #2 spire hero shot
  const seg4 = path.join(TMP_DIR, "seg4.mkv");
  runFfmpeg([
    "-i", path.join(CLIPS_DIR, "clip4-closeup2.mp4"),
    "-vf", "trim=0:4.0,setpts=PTS-STARTPTS,fps=24,scale=1920:1080:flags=lanczos,format=yuv420p",
    "-t", "4.0", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-an", seg4,
  ]);

  // Seg 5: Clip 5 (35.0..44.6s, 9.6s) — chorus crescendo + hearts + 6-shell pre-finale
  const seg5 = path.join(TMP_DIR, "seg5.mkv");
  runFfmpeg([
    "-i", path.join(CLIPS_DIR, "clip5-act3b.mp4"),
    "-vf", "trim=0:9.6,setpts=PTS-STARTPTS,fps=24,scale=1920:1080:flags=lanczos,format=yuv420p",
    "-t", "9.6", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-an", seg5,
  ]);

  // Seg 6: Clip 6 (44.6..55.2s, 10.6s) + golden flash + upper-sky finale celebration title
  const seg6 = path.join(TMP_DIR, "seg6.mkv");
  runFfmpeg([
    "-i", path.join(CLIPS_DIR, "clip6-act4.mp4"),
    "-i", path.join(TMP_DIR, "ov-finale.mov"),
    "-filter_complex", "[0:v]trim=0:10.6,setpts=PTS-STARTPTS,fps=24,scale=1920:1080:flags=lanczos[base];[base][1:v]overlay=0:0:format=auto,format=yuv420p[v]",
    "-map", "[v]", "-t", "10.6", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-an", seg6,
  ]);

  // 2) Concatenate all 6 visual segments + gentle 1.5% anti-banding night-sky dither
  console.log("Concatenating 55.2s master video track...");
  const concatList = path.join(TMP_DIR, "concat.txt");
  fs.writeFileSync(
    concatList,
    [seg1, seg2, seg3, seg4, seg5, seg6].map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n") + "\n"
  );
  const videoMaster = path.join(TMP_DIR, "video-master.mkv");
  runFfmpeg([
    "-f", "concat", "-safe", "0", "-i", concatList,
    "-vf", "noise=alls=2:allf=t,format=yuv420p",
    "-r", "24", "-t", "55.2",
    "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-an", videoMaster,
  ]);

  // 3) Build 4-track mastered audio mix (Let It Go climax + auto-ducked VO open/close + native clip fireworks SFX)
  console.log("Mastering 4-track audio (-14 LUFS)...");
  const sfxMaster = path.join(TMP_DIR, "sfx-concat.wav");
  runFfmpeg([
    ...REQUIRED_CLIPS.flatMap((c) => ["-i", path.join(CLIPS_DIR, c.file)]),
    "-filter_complex",
    REQUIRED_CLIPS.map((c, idx) => `[${idx}:a]atrim=0:${c.dur},asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[a${idx}]`).join(";") +
      `;${REQUIRED_CLIPS.map((_, idx) => `[a${idx}]`).join("")}concat=n=${REQUIRED_CLIPS.length}:v=0:a=1[sfxraw];` +
      // Baseline -6 dB (0.50); mute cleanly during 11.2..11.8s inhale; lift to parity (0.95) on 11.8..13.2s and 44.6..47.2s mega impacts!
      `[sfxraw]volume='if(between(t,11.15,11.78),0.05,if(between(t,11.8,13.2)+between(t,44.6,47.2),0.95,0.48))':eval=frame,afade=t=in:st=0:d=0.3,afade=t=out:st=53.5:d=1.7[sfxout]`,
    "-map", "[sfxout]", "-t", "55.2", "-c:a", "pcm_s16le", sfxMaster,
  ]);

  const audioMaster = path.join(TMP_DIR, "audio-master.wav");
  runFfmpeg([
    "-ss", "152.8", "-t", "55.2", "-i", path.join(PROJECT_DIR, "music", "s7-let-it-go.mp3"),
    "-i", sfxMaster,
    "-i", path.join(SHOW_DIR, "vo-open.mp3"),
    "-i", path.join(SHOW_DIR, "vo-close.mp3"),
    "-filter_complex",
    // Smooth -6 dB ducking (0.50) during opening VO (0.5..6.9s) and closing VO (49.2..54.5s)
    `[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,afade=t=in:st=0:d=0.15,afade=t=out:st=54.0:d=1.2,` +
      `volume='if(between(t,0.4,7.0)+between(t,49.0,54.6),0.52,1.0)':eval=frame[bgm];` +
      `[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[sfx];` +
      `[2:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=500|500,volume=1.18[vo1];` +
      `[3:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=49200|49200,volume=1.18[vo2];` +
      `[bgm][sfx][vo1][vo2]amix=inputs=4:duration=first:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`,
    "-map", "[aout]", "-t", "55.2", "-c:a", "pcm_s16le", audioMaster,
  ]);

  // 4) Final 2-pass VBR 6000k libx264 encode (24fps, aq-mode=3 dark-sky anti-banding, <=45 MiB)
  console.log("Encoding 2-pass 1080p24 VBR 6 Mbps final MP4...");
  const passLog = path.join(TMP_DIR, "x264pass");
  const x264Opts = [
    "-c:v", "libx264", "-preset", "slow",
    "-b:v", "6000k", "-maxrate", "8000k", "-bufsize", "12000k",
    "-pix_fmt", "yuv420p",
    "-x264-params", "aq-mode=3:aq-strength=0.9:deblock=-1,-1",
    "-r", "24", "-t", "55.2",
  ];
  runFfmpeg(["-i", videoMaster, ...x264Opts, "-pass", "1", "-passlogfile", passLog, "-an", "-f", "null", "/dev/null"]);
  runFfmpeg([
    "-i", videoMaster, "-i", audioMaster,
    ...x264Opts, "-pass", "2", "-passlogfile", passLog,
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
    "-movflags", "+faststart",
    OUT_VIDEO,
  ]);

  const bytes = fs.statSync(OUT_VIDEO).size;
  const mib = bytes / (1024 * 1024);
  console.log(`Built ${OUT_VIDEO}: ${mib.toFixed(2)} MiB`);
  if (mib > 45) throw new Error(`Output exceeds 45 MiB budget: ${mib.toFixed(2)} MiB`);

  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
