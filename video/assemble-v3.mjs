/**
 * Cuts the v3 demo to the recorded voiceover: raw screen footage (out/v3/raw.mp4), the paper clip
 * (out/research-raw.mp4), rendered scenes and overlays (out/v3/scenes), captions, cleaned voiceover.
 *
 *   node video/assemble-v3.mjs   → video/out/v3/pennyhound-v3.mp4
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const V3 = join(here, 'out', 'v3');
const SC = join(V3, 'scenes');
const SEG = join(V3, 'seg');
mkdirSync(SEG, { recursive: true });
const RAW = join(V3, 'raw.mp4');
const PAPER = join(here, 'out', 'research-raw.mp4');
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const ENC = ['-c:v', 'libx264', '-crf', '15', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', '30', '-an'];

// crop window (w, h, x, y) is scaled to 1920×1080: zooms in on the page content, which sits in the middle of the frame
const ZOOM = { shop: [1280, 720, 320, 0], checks: [1280, 720, 320, 100], tight: [1120, 630, 360, 250], verify: [1280, 720, 320, 40] };
const crop = ([w, h, x, y]) => `crop=${w}:${h}:${x}:${y},scale=1920:1080:flags=lanczos`;

/** One clip of raw footage (or several, joined) fitted to `dur` seconds, zoomed, with an optional overlay. */
function footage(name, { src = RAW, parts, dur, zoom, overlay }) {
  const inputs = [];
  const chains = [];
  parts.forEach(([a, b], i) => {
    inputs.push('-ss', String(a), '-t', String(b - a), '-i', src);
    chains.push(`[${i}:v]setpts=PTS-STARTPTS,fps=30${zoom ? ',' + crop(zoom) : ''}[p${i}]`);
  });
  const inDur = parts.reduce((s, [a, b]) => s + (b - a), 0);
  const join_ = parts.length > 1 ? `${parts.map((_, i) => `[p${i}]`).join('')}concat=n=${parts.length}:v=1:a=0[j]` : '[p0]null[j]';
  const f = dur / inDur;
  // stretch or squeeze to fit, then hold the last frame if anything is left over
  let graph = `${chains.join(';')};${join_};[j]setpts=PTS*${f.toFixed(5)},fps=30,tpad=stop_mode=clone:stop_duration=1[v0]`;
  let last = 'v0';
  if (overlay) {
    inputs.push('-framerate', '30', '-i', join(SC, overlay, '%05d.png'));
    graph += `;[${parts.length}:v]format=rgba[ov];[v0][ov]overlay=0:0:eof_action=pass:format=auto[v1]`;
    last = 'v1';
  }
  const out = join(SEG, `${name}.mp4`);
  ff([...inputs, '-filter_complex', graph, '-map', `[${last}]`, '-t', String(dur), ...ENC, out]);
  return out;
}
function scene(id, dur) {
  const out = join(SEG, `${id}.mp4`);
  ff(['-i', join(SC, `${id}.mp4`), '-vf', 'fps=30,tpad=stop_mode=clone:stop_duration=1', '-t', String(dur), ...ENC, out]);
  return out;
}

const segs = [
  footage('H', { parts: [[35.3, 43.3]], dur: 8.0, zoom: ZOOM.tight, overlay: 'oH' }),
  scene('P', 15.6),
  footage('R', { src: PAPER, parts: [[1.0, 7.6]], dur: 6.6 }),
  scene('S', 25.0),
  footage('C1', { parts: [[2.0, 21.0]], dur: 14.4, zoom: ZOOM.shop, overlay: 'oC1' }),
  footage('C2', { parts: [[21.0, 37.95]], dur: 19.9, zoom: ZOOM.checks, overlay: 'oC2' }),
  footage('C3', { parts: [[37.95, 43.3]], dur: 5.5, zoom: ZOOM.checks, overlay: 'oC3' }),
  scene('X', 22.5),
  footage('V', { parts: [[90.0, 93.5], [102.0, 106.9]], dur: 8.4, zoom: ZOOM.verify, overlay: 'oV' }),
  footage('C4', { parts: [[70.0, 75.9]], dur: 5.9, zoom: ZOOM.checks, overlay: 'oC4' }),
  scene('N', 6.5),
  scene('E', 6.2),
];
const list = join(SEG, 'list.txt');
writeFileSync(list, segs.map((s) => `file '${s.replace(/\\/g, '/')}'`).join('\n'));
const silent = join(V3, 'video-silent.mp4');
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent]);

// ─── Captions from the word timings, with names spelled right and the muted words left out ───────────
const segsW = JSON.parse(readFileSync(join(V3, 'words.json'), 'utf8'));
const MUTE = [104.7, 107.08]; // "now I flipped 1 bit," is muted in vo_fix.wav: no single-bit flip turns this receipt's 0 into 1
let words = (Array.isArray(segsW) ? segsW : segsW.segments).flatMap((s) => s.words.map((w) => ({ w: w.w.trim(), s: w.s, e: w.e })));
words = words.filter((w) => !(w.s >= MUTE[0] - 0.05 && w.e <= MUTE[1] + 0.05));
for (let i = 0; i < words.length - 1; i++) {
  const pair = `${words[i].w} ${words[i + 1].w}`.toLowerCase().replace(/[^a-z ]/g, '');
  if (pair === 'tape out' || pair === 'clinic cart') {
    words[i] = { w: pair === 'tape out' ? 'TapeOut' : 'ClinicCart' + words[i + 1].w.replace(/^[A-Za-z]+/, ''), s: words[i].s, e: words[i + 1].e };
    words.splice(i + 1, 1);
  }
}
const fix = (t) =>
  t
    .replace(/\bX402\b/g, 'x402')
    .replace(/\bXlayer\b/gi, 'X Layer')
    .replace(/\bPennyhound\b/g, 'PennyHound')
    .replace(/\bfeels\b/g, 'fails.')
    .replace(/\bfails\. there\b/g, 'fails. There')
    .replace(/\bseller is paid\b/g, 'seller paid')
    .replace(/\bexact byte\b/g, 'exact bytes');
const chunks = [];
let cur = null;
for (const w of words) {
  const gap = cur ? w.s - cur.e : 0;
  if (!cur || gap > 0.45 || (cur.t + ' ' + w.w).length > 44 || /[.?!]$/.test(cur.t)) {
    if (cur) chunks.push(cur);
    cur = { t: w.w, s: w.s, e: w.e };
  } else {
    cur.t += ' ' + w.w;
    cur.e = w.e;
  }
}
chunks.push(cur);
const ts = (x) => {
  const h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), s = (x % 60).toFixed(2).padStart(5, '0');
  return `${h}:${String(m).padStart(2, '0')}:${s}`;
};
const ass = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Segoe UI Semibold,40,&H00FFFFFF,&H00FFFFFF,&H2A140D0B,&H2A140D0B,0,0,0,0,100,100,0,0,3,14,0,2,80,80,44,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${chunks
  .map((c, i) => {
    const end = Math.min(c.e + 0.35, chunks[i + 1] ? chunks[i + 1].s - 0.02 : c.e + 0.6);
    return `Dialogue: 0,${ts(c.s)},${ts(end)},Cap,,0,0,0,,{\\fad(80,80)}${fix(c.t)}`;
  })
  .join('\n')}
`;
const assFile = join(V3, 'captions.ass');
writeFileSync(assFile, ass);

// ─── Voiceover: muted line, cleaned, loudness-normalised ─────────────────────────────────────────────
const vo = join(V3, 'vo_fix.wav');
if (!existsSync(vo)) throw new Error('vo_fix.wav missing');
const voClean = join(V3, 'vo-clean.wav');
ff(['-i', vo, '-af', 'highpass=f=85,lowpass=f=13000,afftdn=nf=-30,deesser=i=0.3,equalizer=f=220:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1.4:g=2,acompressor=threshold=-22dB:ratio=3:attack=6:release=140:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=8,apad', '-t', '144.5', '-ar', '48000', voClean]);

const out = join(V3, 'pennyhound-v3.mp4');
const assArg = assFile.replace(/\\/g, '/').replace(':', '\\:');
ff(['-i', silent, '-i', voClean, '-filter_complex', `[0:v]subtitles='${assArg}':fontsdir='C\\:/Windows/Fonts'[v]`, '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', '144.5', out]);
console.log(out);
