import { chromium, expect } from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome'});
const errors=[];
const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.goto('http://127.0.0.1:3000/');
await page.evaluate(()=>document.fonts.ready);
const canvas=page.locator('.scene-layer canvas');
await expect(canvas).toHaveAttribute('data-rendered','true');
const poses=[];
for(const [id,chapter] of [['introduction','reveal'],['object','silhouette'],['finishes','detail'],['engineering','engineering'],['atmosphere','illumination'],['context','lifestyle'],['your-aura','purchase']]){
 await page.locator('#'+id).evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
 await expect(canvas).toHaveAttribute('data-chapter',chapter);
 await page.screenshot({caret:'initial',path:'../.artifacts/refinement-after-'+id+'.png'});
 poses.push({chapter,camera:await canvas.getAttribute('data-camera'),explosion:await canvas.getAttribute('data-explosion'),desk:await canvas.getAttribute('data-desk')});
}
await page.locator('#purchase').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
await page.screenshot({caret:'initial',path:'../.artifacts/refinement-after-purchase.png'});
await page.getByRole('button',{name:'Inspect in 3D',exact:true}).click();
await expect(page.locator('.product-preview canvas')).toHaveAttribute('data-rendered','true');
await page.screenshot({caret:'initial',path:'../.artifacts/refinement-after-inspector.png'});
for(const [width,height] of [[768,900],[390,900],[360,640]]){
 await page.setViewportSize({width,height});
 await page.goto('http://127.0.0.1:3000/');
 await page.getByRole('button',{name:'Explore in 3D',exact:true}).waitFor();
 await page.screenshot({caret:'initial',path:'../.artifacts/refinement-after-'+width+'-fallback.png'});
 await page.getByRole('button',{name:'Explore in 3D',exact:true}).click();
 await expect(canvas).toHaveAttribute('data-rendered','true');
 await page.screenshot({caret:'initial',path:'../.artifacts/refinement-after-'+width+'.png'});
 await page.locator('#engineering').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
 await expect(canvas).toHaveAttribute('data-chapter','engineering');
 await page.screenshot({caret:'initial',path:'../.artifacts/refinement-after-'+width+'-engineering.png'});
}
await writeFile('../.artifacts/refinement-visual-report.json',JSON.stringify({browserErrors:errors,poses},null,2));
console.log(JSON.stringify({browserErrors:errors,poses},null,2));
await browser.close();
