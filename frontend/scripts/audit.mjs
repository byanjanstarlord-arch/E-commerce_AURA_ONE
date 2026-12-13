import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', args: ['--remote-debugging-port=9222'] });
try {
  for (const mode of ['mobile', 'desktop']) {
    const options = { port:9222, logLevel:'error', onlyCategories:['performance','accessibility','best-practices','seo'] };
    const result = await lighthouse('http://127.0.0.1:3000/', options, mode === 'desktop' ? desktopConfig : undefined);
    await writeFile('../.artifacts/lighthouse-' + mode + '.json', JSON.stringify(result.lhr));
    const metrics = { mode, scores:Object.fromEntries(Object.entries(result.lhr.categories).map(([key,value])=>[key,Math.round(value.score*100)])), metrics:Object.fromEntries(['largest-contentful-paint','cumulative-layout-shift','total-blocking-time','first-contentful-paint'].map(key=>[key,result.lhr.audits[key].displayValue])) };
    console.log(JSON.stringify(metrics,null,2));
  }
} finally { await browser.close(); }
