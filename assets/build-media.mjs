#!/usr/bin/env node
/**
 * Synthesizes copyright-free 112 BPM marimba + glockenspiel patrol BGM (bgm-patrol.mp3)
 * and bundles Base64 assets into circle-hug-console.html (--bundle).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ASSETS_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname));
const PROJECT_DIR = path.resolve(ASSETS_DIR, "..");

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function generatePatrolBgm() {
  const sampleRate = 44100;
  const bpm = 112;
  const stepDur = 60 / bpm / 2; // eighth note ~0.267857s
  const totalSec = 82; // slightly longer than 75s video for smooth fadeout
  const numSamples = Math.floor(sampleRate * totalSec);
  const buf = new Float32Array(numSamples);

  // Cheerful C-major / F-major / G-major playful kindergarten march melody (32 eighth-note bar loop)
  // MIDI notes: C5=72, D5=74, E5=76, F5=77, G5=79, A5=81, C6=84
  const melody = [
    72, 0, 76, 79, 81, 0, 79, 0,
    77, 0, 76, 74, 72, 0, 74, 0,
    76, 0, 79, 84, 81, 0, 79, 0,
    74, 76, 77, 79, 76, 0, 0, 0,
    79, 0, 81, 79, 76, 0, 72, 0,
    74, 0, 77, 74, 79, 0, 76, 0,
    81, 0, 79, 77, 76, 0, 74, 0,
    72, 74, 76, 79, 72, 0, 0, 0,
  ];
  // Bouncy bassline on beats (MIDI C3=48, F3=53, G3=55, A3=57)
  const bass = [
    48, 0, 55, 0, 48, 0, 55, 0,
    53, 0, 55, 0, 48, 0, 55, 0,
    48, 0, 55, 0, 53, 0, 48, 0,
    50, 0, 55, 0, 48, 0, 55, 0,
    55, 0, 48, 0, 57, 0, 48, 0,
    53, 0, 50, 0, 55, 0, 48, 0,
    53, 0, 57, 0, 48, 0, 55, 0,
    48, 0, 55, 0, 48, 0, 0, 0,
  ];
  // Sparkling ice-chime accents on downbeats
  const chimes = [
    84, 0, 0, 0, 88, 0, 0, 0,
    89, 0, 0, 0, 84, 0, 0, 0,
    91, 0, 0, 0, 89, 0, 0, 0,
    86, 0, 0, 0, 84, 0, 0, 0,
  ];

  const totalSteps = Math.ceil(totalSec / stepDur);

  function addNote(startSec, freq, dur, amp, timbre) {
    const startIdx = Math.floor(startSec * sampleRate);
    const len = Math.floor(dur * sampleRate);
    for (let i = 0; i < len; i++) {
      const idx = startIdx + i;
      if (idx >= numSamples) break;
      const t = i / sampleRate;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * timbre.decay);
      let s = Math.sin(2 * Math.PI * freq * t);
      if (timbre.h2) s += timbre.h2 * Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-t * timbre.decay * 1.6);
      if (timbre.h3) s += timbre.h3 * Math.sin(2 * Math.PI * freq * 3 * t) * Math.exp(-t * timbre.decay * 2.2);
      if (timbre.h4) s += timbre.h4 * Math.sin(2 * Math.PI * freq * 4 * t) * Math.exp(-t * timbre.decay * 2.8);
      buf[idx] += s * env * amp;
    }
  }

  function addShaker(startSec, amp) {
    const startIdx = Math.floor(startSec * sampleRate);
    const len = Math.floor(0.045 * sampleRate);
    let seed = (startIdx * 1103515245 + 12345) & 0x7fffffff;
    for (let i = 0; i < len; i++) {
      const idx = startIdx + i;
      if (idx >= numSamples) break;
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const n = (seed / 0x7fffffff) * 2 - 1;
      const t = i / sampleRate;
      const env = Math.exp(-t * 95);
      buf[idx] += n * env * amp;
    }
  }

  for (let step = 0; step < totalSteps; step++) {
    const startSec = step * stepDur;
    const m = melody[step % melody.length];
    const b = bass[step % bass.length];
    const c = chimes[step % chimes.length];

    if (m > 0) {
      // Warm marimba
      addNote(startSec, midiToFreq(m), 0.38, 0.24, { decay: 8.5, h2: 0.16, h3: 0.04, h4: 0.14 });
    }
    if (b > 0) {
      // Soft bouncy wood-bass
      addNote(startSec, midiToFreq(b), 0.35, 0.20, { decay: 7.0, h2: 0.22 });
    }
    if (c > 0 && step % 8 === 0) {
      // Sparkling Elsa ice glockenspiel
      addNote(startSec, midiToFreq(c), 0.72, 0.09, { decay: 4.5, h2: 0.12, h3: 0.08 });
    }
    // Light rhythmic shaker / woodblock pulse
    if (step % 2 === 1) addShaker(startSec, 0.032);
    if (step % 4 === 2) addNote(startSec, 820, 0.05, 0.05, { decay: 45 });
  }

  // Gentle fade-in (0.5s) and fade-out (2s) + soft clip normalization
  let peak = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    if (t < 0.4) buf[i] *= t / 0.4;
    if (t > totalSec - 2.0) buf[i] *= Math.max(0, (totalSec - t) / 2.0);
    const a = Math.abs(buf[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0 ? 0.85 / peak : 1;

  // Write 16-bit mono PCM WAV
  const wavPath = path.join(ASSETS_DIR, "bgm-patrol.wav");
  const mp3Path = path.join(ASSETS_DIR, "bgm-patrol.mp3");
  const dataBytes = numSamples * 2;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + dataBytes, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < numSamples; i++) {
    const v = Math.max(-1, Math.min(1, buf[i] * scale));
    wav.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(wavPath, wav);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", wavPath, "-c:a", "libmp3lame", "-b:a", "128k", mp3Path]);
  fs.unlinkSync(wavPath);
  console.log("Generated:", mp3Path, `(${(fs.statSync(mp3Path).size / 1024).toFixed(1)} KB)`);
}

function bundleConsole() {
  const tplPath = path.join(PROJECT_DIR, "circle-hug-console.html");
  if (!fs.existsSync(tplPath)) {
    throw new Error(`Missing console HTML: ${tplPath}`);
  }
  let html = fs.readFileSync(tplPath, "utf8");

  const audioKeys = [
    "cue-walk", "cue-freeze", "cue-count-2", "cue-count-3", "cue-count-4", "cue-count-5", "cue-count-6",
    "cue-intro-stickers", "cue-intro-tree", "cue-intro-stock", "cue-intro-bell", "cue-intro-snow",
    "cue-rc-tree", "cue-rc-stock", "cue-rc-bell", "cue-rc-snow",
    "cue-rc-num-1", "cue-rc-num-2", "cue-rc-num-3", "cue-rc-num-4", "cue-rc-num-5", "cue-rc-num-6",
    "cue-color-same",
    "cue-pattern-pair-0", "cue-pattern-pair-1", "cue-pattern-pair-2",
    "cue-num-same",
    "cue-num-pair-0", "cue-num-pair-1", "cue-num-pair-2",
    "cue-award"
  ];
  const audioObj = {};
  for (const key of audioKeys) {
    const p = path.join(ASSETS_DIR, `${key}.mp3`);
    if (fs.existsSync(p)) {
      audioObj[key] = `data:audio/mpeg;base64,${fs.readFileSync(p).toString("base64")}`;
    }
  }

  const imgKeys = ["scene-freeze", "scene-award"];
  const imgObj = {};
  for (const key of imgKeys) {
    const p = path.join(ASSETS_DIR, `${key}.jpg`);
    if (fs.existsSync(p)) {
      // Create compact classroom-screen JPEG (960px wide, q=4) to keep single-file HTML fast
      const tmp = path.join(ASSETS_DIR, `.tmp-${key}.jpg`);
      execFileSync("ffmpeg", ["-y", "-v", "error", "-i", p, "-vf", "scale=960:-2", "-q:v", "4", tmp]);
      imgObj[key] = `data:image/jpeg;base64,${fs.readFileSync(tmp).toString("base64")}`;
      fs.unlinkSync(tmp);
    }
  }

  const audioBlock = `/* __EMBED_AUDIO_START__ */\n      const AUDIO = ${JSON.stringify(audioObj)};\n      /* __EMBED_AUDIO_END__ */`;
  const imgBlock = `/* __EMBED_IMAGES_START__ */\n      const SCENE_IMGS = ${JSON.stringify(imgObj)};\n      /* __EMBED_IMAGES_END__ */`;

  html = html.replace(/\/\* __EMBED_AUDIO_START__ \*\/[\s\S]*?\/\* __EMBED_AUDIO_END__ \*\//, audioBlock);
  html = html.replace(/\/\* __EMBED_IMAGES_START__ \*\/[\s\S]*?\/\* __EMBED_IMAGES_END__ \*\//, imgBlock);

  fs.writeFileSync(tplPath, html, "utf8");
  console.log("Bundled offline console:", tplPath, `(${(fs.statSync(tplPath).size / 1024).toFixed(1)} KB)`);
}

if (process.argv.includes("--bundle")) {
  bundleConsole();
} else {
  generatePatrolBgm();
}
