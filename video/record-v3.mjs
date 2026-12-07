/**
 * Records the v3 demo footage at 1920×1080: two ClinicCart orders (stopped, then confirmed), then the PennyHound
 * receipt and Verify pages for the refunded certificate call. Needs ClinicCart on :5180 and a PennyHound gateway that
 * serves the site on :8899 (the ClinicCart store key points at it). Every call is a real X Layer transaction.
 *
 *   node video/record-v3.mjs   → video/out/v3/raw.mp4 + video/out/v3/markers.json
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out', 'v3');
const RAW = join(OUT, 'frames');
mkdirSync(RAW, { recursive: true });
for (const f of readdirSync(RAW)) rmSync(join(RAW, f));
const SHOP = process.env.SHOP_URL ?? 'http://localhost:5180';
const PH = process.env.PH_URL ?? 'http://localhost:8899';
const W = 1920;
const H = 1080;

const CURSOR = `
addEventListener('DOMContentLoaded', () => {
  const c = document.createElement('div');
  c.id = '__cur';
  c.style.cssText = 'position:fixed;z-index:2147483647;left:0;top:0;width:26px;height:26px;pointer-events:none;transition:transform .5s cubic-bezier(.32,.72,0,1);transform:translate(960px,600px)';
  c.innerHTML = '<svg width="26" height="26" viewBox="0 0 22 22"><path d="M3 2l15 8-7 1.6L8 19z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  document.body.appendChild(c);
  addEventListener('mousemove', (e) => { c.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; }, true);
  addEventListener('mousedown', (e) => {
    const r = document.createElement('div');
    r.style.cssText = 'position:fixed;z-index:2147483646;pointer-events:none;left:' + (e.clientX - 20) + 'px;top:' + (e.clientY - 20) + 'px;width:40px;height:40px;border-radius:50%;border:2px solid #14b8a6;opacity:.9;transform:scale(.4);transition:transform .45s cubic-bezier(.32,.72,0,1),opacity .45s';
    document.body.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = 'scale(1.5)'; r.style.opacity = '0'; });
    setTimeout(() => r.remove(), 500);
  }, true);
});`;

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await context.addInitScript(CURSOR);
const page = await context.newPage();
const frames = [];
const cdp = await context.newCDPSession(page);
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  const file = join(RAW, `${String(frames.length).padStart(6, '0')}.jpg`);
  writeFileSync(file, Buffer.from(data, 'base64'));
  frames.push({ file, t: metadata.timestamp * 1000 });
  await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
const t0 = Date.now();
const markers = [];
const mark = (name, extra = {}) => {
  const t = (Date.now() - t0) / 1000;
  markers.push({ name, t, ...extra });
  console.log(`${t.toFixed(2).padStart(7)}s  ${name}`);
};
const pause = (s) => page.waitForTimeout(s * 1000);
async function glideClick(locator, { hold = 0.3 } = {}) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 20 });
  await pause(hold);
  await locator.click();
}
async function smoothScroll(y, ms = 1000) {
  await page.evaluate(
    ([y, ms]) =>
      new Promise((done) => {
        const from = scrollY;
        const start = performance.now();
        const ease = (p) => 1 - Math.pow(1 - p, 3);
        const step = (now) => {
          const p = Math.min(1, (now - start) / ms);
          scrollTo(0, from + (y - from) * ease(p));
          p < 1 ? requestAnimationFrame(step) : done();
        };
        requestAnimationFrame(step);
      }),
    [y, ms],
  );
}
const scrollToEl = async (sel, offset = 120, ms = 1000) => {
  const y = await page.evaluate(([s, o]) => document.querySelector(s).getBoundingClientRect().top + scrollY - o, [sel, offset]);
  await smoothScroll(y, ms);
};

async function order({ lot, branch, label }) {
  mark(`${label}-product`);
  await page.goto(`${SHOP}/#/product/nitrile-exam-m`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await pause(1.6);
  await glideClick(page.getByRole('radio', { name: new RegExp(lot) }));
  await pause(0.8);
  mark(`${label}-buy`);
  await glideClick(page.getByRole('button', { name: 'Buy now' }));
  await page.getByRole('heading', { name: 'Cart' }).waitFor();
  await pause(1.8);
  mark(`${label}-cart`);
  await glideClick(page.getByRole('link', { name: 'Checkout' }));
  await page.getByRole('radiogroup', { name: 'Saved addresses' }).waitFor();
  await pause(0.8);
  await glideClick(page.getByRole('radio', { name: new RegExp(branch) }));
  await pause(0.6);
  await glideClick(page.getByRole('button', { name: 'Continue to review' }));
  await pause(1.2);
  mark(`${label}-place`);
  await glideClick(page.getByRole('button', { name: 'Place order' }));
  await page.locator('.chk').first().waitFor({ timeout: 30_000 });
  await scrollToEl('.chk', 260, 900);
  mark(`${label}-checks`);
  await page.getByText(/We stopped this order|Order confirmed/).waitFor({ timeout: 180_000 });
  mark(`${label}-decision`);
  await pause(0.4);
  await scrollToEl('.chk', 200, 900);
  await pause(4);
  const links = await page.locator('.chk a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  return links;
}

let certCall = null;
try {
  // ─── Home (establishing shot) ─────────────────────────────────────────────
  await page.goto(`${SHOP}/#/`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await pause(1);
  mark('home');
  await pause(3);
  await smoothScroll(620, 1600);
  await pause(2);

  // ─── Run 1: batch C to Accra → stopped ────────────────────────────────────
  const links1 = await order({ lot: 'NTR-2611-C', branch: 'Accra', label: 'stop' });
  certCall = links1.map((h) => h?.match(/0x[0-9a-f]{64}/i)?.[0]).filter(Boolean)[1] ?? null;
  mark('stop-done', { links: links1 });

  // ─── Run 2: batch A to Lagos → confirmed ─────────────────────────────────
  await page.goto(`${SHOP}/#/cart`);
  const rm = page.getByRole('button', { name: 'Remove' });
  while (await rm.count()) await rm.first().click();
  const links2 = await order({ lot: 'NTR-2611-A', branch: 'Lagos', label: 'ok' });
  mark('ok-done', { links: links2 });

  // ─── Receipt of the refunded certificate call ────────────────────────────
  if (certCall) {
    await page.goto(`${PH}/#/receipt/${certCall}`);
    await page.locator('.verdict h2').first().waitFor({ timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);
    await pause(0.8);
    mark('receipt', { callId: certCall });
    await pause(3.5);
    const grid = await page.locator('.bytes').first().count();
    if (grid) {
      await scrollToEl('.bytes', 260, 1400);
      mark('receipt-bytes');
      await pause(4);
    }

    // ─── Verify from the browser ─────────────────────────────────────────
    await page.goto(`${PH}/#/verify`);
    const box = page.locator('input.mono').first();
    await box.waitFor();
    await pause(1);
    mark('verify');
    await glideClick(box);
    await box.fill(certCall);
    await pause(0.6);
    await box.press('Enter');
    await page.getByRole('heading', { name: /On-chain state/ }).waitFor({ timeout: 120_000 });
    await page.waitForFunction(() => !document.body.innerText.includes('Reading'), null, { timeout: 90_000 }).catch(() => {});
    mark('verify-result');
    await pause(2);
    await smoothScroll(560, 1600);
    await pause(4);
  }
  mark('end');
} catch (e) {
  mark(`FAILED: ${e.message.split('\n')[0]}`);
  await page.screenshot({ path: join(OUT, 'record-failure.png') });
  process.exitCode = 1;
} finally {
  await cdp.send('Page.stopScreencast').catch(() => {});
  const tEnd = Date.now();
  await context.close();
  await browser.close();
  const start = frames[0].t;
  const list = frames
    .map((f, i) => `file '${f.file.replace(/\\/g, '/')}'\nduration ${(((frames[i + 1]?.t ?? tEnd) - f.t) / 1000).toFixed(4)}`)
    .join('\n');
  const listFile = join(RAW, 'frames.txt');
  writeFileSync(listFile, `${list}\nfile '${frames.at(-1).file.replace(/\\/g, '/')}'\n`);
  const out = join(OUT, 'raw.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-vf', `fps=30,scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', out]);
  const shift = (start - t0) / 1000;
  writeFileSync(join(OUT, 'markers.json'), JSON.stringify({ certCall, markers: markers.map((m) => ({ ...m, t: +(m.t - shift).toFixed(2) })) }, null, 2));
  console.log(`\n${frames.length} frames · ${out}`);
}
