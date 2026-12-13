import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', args: [] });
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
await page.goto('http://127.0.0.1:3000/');
await page.locator('canvas[data-rendered="true"]').waitFor();
const metrics = await page.evaluate(async () => {
  const canvas = document.querySelector('canvas');
  const initialFrames = Number(canvas.getAttribute('data-frame-count'));
  const start = performance.now();
  const samples = [];
  let last = start;
  await new Promise(resolve => {
    function tick(now) {
      samples.push(now - last); last = now;
      const progress = Math.min(1, (now - start) / 4000);
      window.scrollTo(0, progress * (document.querySelector('#purchase').offsetTop - innerHeight));
      if (progress < 1) requestAnimationFrame(tick); else resolve();
    }
    requestAnimationFrame(tick);
  });
  const elapsed = performance.now() - start;
  const frames = Number(canvas.getAttribute('data-frame-count')) - initialFrames;
  const resources = performance.getEntriesByType('resource').filter(entry => entry.initiatorType === 'script');
  samples.sort((a, b) => a - b);
  return {
    environment: 'Windows Chrome headless, default renderer, 1366 x 900, local production build',
    renderer: (() => { const context = canvas.getContext('webgl2'); const debug = context?.getExtension('WEBGL_debug_renderer_info'); return debug ? context.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'Unavailable'; })(),
    scene_first_frame_ms: Number(canvas.getAttribute('data-ready-ms')),
    sample_duration_ms: Math.round(elapsed), rendered_frames: frames,
    rendered_frames_per_second: Number((frames * 1000 / elapsed).toFixed(1)),
    browser_frame_interval_p95_ms: Number(samples[Math.floor(samples.length * .95)].toFixed(1)),
    javascript_transferred_bytes: resources.reduce((sum, entry) => sum + entry.transferSize, 0),
    javascript_decoded_bytes: resources.reduce((sum, entry) => sum + entry.decodedBodySize, 0),
    script_count: resources.length,
  };
});
await writeFile('../.artifacts/scene-profile.json', JSON.stringify(metrics, null, 2));
console.log(JSON.stringify(metrics, null, 2));
await browser.close();
