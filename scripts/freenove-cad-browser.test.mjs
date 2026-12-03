
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import fs from 'node:fs';
const base=process.env.MAKHEX_PREVIEW_URL||'http://127.0.0.1:4398';
const chrome=process.env.CHROME_BIN||['C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome'].find(p=>fs.existsSync(p));
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
try{
 for(const width of [1440,375,320]){
  const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/projects/freenove-ai-voice-companion/',{waitUntil:'domcontentloaded'});
  const viewer=page.locator('[data-assembly-viewer]');
  await viewer.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('[data-assembly-viewer]')?.getAttribute('data-cad-ready')==='true',undefined,{timeout:25000});
  assert.equal(await viewer.locator('canvas').count(),1);
  assert(Number(await viewer.getAttribute('data-cad-triangles'))>8000);
  assert.equal(await viewer.getAttribute('data-cad-visible'),'8');
  assert.equal(await viewer.getAttribute('data-cad-mode'),'assembled');
  assert.equal(await viewer.locator('svg').count(),0,'Freenove must never render the schematic fallback');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'No horizontal overflow');
  await viewer.screenshot({path:'reports/freenove-real-cad-'+width+'-assembled.png'});
  await page.locator('[data-assembly-explode]').click();
  assert.equal(await viewer.getAttribute('data-cad-mode'),'exploded');
  await viewer.screenshot({path:'reports/freenove-real-cad-'+width+'-exploded.png'});
  await page.locator('select[data-cad-variant]').selectOption('wideview');
  assert.equal(await viewer.getAttribute('data-cad-variant'),'wideview');
  await page.locator('select[data-cad-part]').selectOption('rear');
  assert.equal(await viewer.getAttribute('data-cad-part'),'rear');
  assert.equal(await viewer.getAttribute('data-cad-visible'),'1');
  await page.locator('[data-assembly-reset]').click();
  assert.equal(await viewer.getAttribute('data-cad-mode'),'assembled');
  assert.equal(await viewer.getAttribute('data-cad-part'),'all');
  assert.equal(await viewer.getAttribute('data-cad-visible'),'8');
  await page.locator('[data-assembly-select="freenove-fnk0104n"]').click();
  assert.equal(await viewer.getAttribute('data-cad-part'),'hardware');
  assert.equal(await page.locator('[data-cart-add-all="freenove-ai-voice-companion"]').count(),1);
  assert.equal(errors.length,0,errors.join(';'));
  console.log('PASS original V4.2 viewer',width,'px',await viewer.getAttribute('data-cad-triangles'),'preview triangles, assembled/exploded/WideView/part selection/BOM');
  await context.close();
 }
 const p=await browser.newPage();
 await p.route('**/v42-viewer.json',route=>route.abort());
 await p.goto(base+'/projects/freenove-ai-voice-companion/',{waitUntil:'domcontentloaded'});
 await p.locator('[data-assembly-viewer]').scrollIntoViewIfNeeded();
 await p.waitForFunction(()=>document.querySelector('[data-cad-status]')?.textContent?.includes('unavailable'));
 assert(await p.locator('[data-assembly-fallback] img').isVisible());
 assert.equal(await p.locator('[data-assembly-viewer] svg').count(),0);
 console.log('PASS actual CAD image fallback on failed WebGL asset load');
 await p.close();
}finally{await browser.close()}
