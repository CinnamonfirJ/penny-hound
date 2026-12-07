/**
 * Renders the animated scenes in video/scenes-v3.html frame by frame (deterministic: every animation is paused and
 * set to t), 1920×1080 at 30 fps. Full scenes → out/v3/scenes/<id>.mp4; overlays (ids starting with "o") → PNG
 * sequences with alpha in out/v3/scenes/<id>/.
 *
 *   node video/render-v3.mjs [P S X N E oH oC1 oC2 oC3 oV oC4]
 */
import { chromium } from 'playwright';
import { mkdirSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, 'out', 'v3', 'scenes');
mkdirSync(OUT, { recursive: true });
const FPS = 30;
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['P', 'S', 'X', 'N', 'E', 'oH', 'oC1', 'oC2', 'oC3', 'oV', 'oC4'];
const proofFile = join(here, 'out', 'v3', 'proof.json');
const proof = existsSync(proofFile) ? readFileSync(proofFile, 'utf8') : null;

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
for (const id of ids) {
  const url = `${pathToFileURL(join(here, 'scenes-v3.html')).href}?scene=${id}${id === 'X' && proof ? `&proof=${encodeURIComponent(proof)}` : ''}`;
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  const dur = await page.evaluate(() => window.DUR);
  const n = Math.round(dur * FPS);
  const alpha = id.startsWith('o');
  const dir = join(OUT, id);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await page.evaluate((t) => window.setT(t), i / FPS);
    const f = join(dir, `${String(i).padStart(5, '0')}.${alpha ? 'png' : 'jpg'}`);
    await page.screenshot(alpha ? { path: f, omitBackground: true } : { path: f, type: 'jpeg', quality: 96 });
  }
  if (!alpha) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(dir, '%05d.jpg'), '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', join(OUT, `${id}.mp4`)]);
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(`${id}: ${n} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
await browser.close();
