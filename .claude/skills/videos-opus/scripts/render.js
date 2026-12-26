#!/usr/bin/env node
/* Convierte una animación HTML en MP4, fotograma a fotograma.
 *
 *   node render.js video.html salida.mp4 [--size 1080x1920] [--fps 30]
 *        [--duration 9] [--audio musica.mp3] [--stills 0.5,3,8]
 *
 * El HTML debe definir window.seek(t) (t en segundos) y window.DURATION.
 * Si no hay seek(), se simula el reloj (requestAnimationFrame, timers y CSS).
 * --stills guarda solo capturas PNG (salida-0.5s.png...) para revisar antes.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

function die(msg) { console.error(msg); process.exit(1); }

let chromium;
try { ({ chromium } = require('playwright')); } catch {
  die('Falta Playwright: npm install playwright && npx playwright install chromium');
}

const pos = [], opt = { size: '1080x1920', fps: '30' };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith('--')) { pos.push(argv[i]); continue; }
  const k = argv[i].slice(2);
  if (!['size', 'fps', 'duration', 'audio', 'stills'].includes(k)) die(`Opción desconocida: --${k}`);
  if (argv[i + 1] === undefined) die(`Falta el valor de --${k}`);
  opt[k] = argv[++i];
}
const [input, output] = pos;
if (!input || !output) die('Uso: node render.js video.html salida.mp4 [opciones]');
if (!fs.existsSync(input)) die(`No existe: ${input}`);
const [width, height] = opt.size.split('x').map(Number);
const fps = Number(opt.fps);
if (!(width > 0 && height > 0 && width % 2 === 0 && height % 2 === 0)) die('--size debe ser ANCHOxALTO, con números pares');
if (!(fps > 0)) die('--fps no válido');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on('pageerror', e => console.error('[error en la página]', e.message));
    page.on('requestfailed', r => console.error('[no cargó]', r.url()));
    await page.clock.install({ time: 0 });
    await page.goto(pathToFileURL(path.resolve(input)).href, { waitUntil: 'load' });
    await page.clock.pauseAt(60000);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
    });
    const hasSeek = await page.evaluate(() => typeof window.seek === 'function');
    if (!hasSeek) {
      // Recarga con el reloj parado para empezar desde t=0.
      await page.reload({ waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready.then(() => {}));
    }
    const duration = Number(opt.duration ?? await page.evaluate(() => window.DURATION));
    if (!(duration > 0)) die('Indica --duration o define window.DURATION en el HTML');

    let clock = 0;
    const shot = async (t, o) => {
      if (hasSeek) await page.evaluate(async s => { await window.seek(s); }, t);
      else {
        const ms = Math.round(t * 1000);
        if (ms > clock) { await page.clock.runFor(ms - clock); clock = ms; }
        await page.evaluate(m => document.getAnimations().forEach(a => { a.pause(); a.currentTime = m; }), ms);
      }
      return page.screenshot(o);
    };

    if (opt.stills) {
      for (const t of opt.stills.split(',').map(Number).sort((a, b) => a - b)) {
        const f = output.replace(/\.\w+$/, '') + `-${t}s.png`;
        await shot(t, { path: f });
        console.log(f);
      }
      return;
    }

    const total = Math.round(duration * fps);
    const args = ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-'];
    if (opt.audio) args.push('-i', opt.audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-af', 'apad');
    args.push('-t', String(total / fps), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-movflags', '+faststart', output);
    const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
    let failed = null;
    const done = new Promise(res => {
      ff.on('error', e => { failed = e.message; res(); });
      ff.on('close', c => { if (c) failed = `ffmpeg terminó con código ${c}`; res(); });
    });
    ff.stdin.on('error', () => {});
    for (let i = 0; i < total && !failed; i++) {
      const buf = await shot(i / fps, { type: 'jpeg', quality: 95 });
      if (!ff.stdin.write(buf)) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), done]);
      if (i % (Math.ceil(fps) * 2) === 0) console.log(`${i}/${total} fotogramas`);
    }
    ff.stdin.end();
    await done;
    if (failed) throw new Error(failed);
    console.log(`Listo: ${output} (${total} fotogramas, ${width}x${height}, ${fps} fps)`);
  } finally { await browser.close(); }
})().catch(e => die(e.message));
