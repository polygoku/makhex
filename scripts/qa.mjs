import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {originalHardwareMedia,originalProjectMedia} from '../src/data/original-media.ts';
import {projects} from '../src/data/projects.ts';
import {products} from '../src/data/products.ts';
const out=path.resolve('dist');
const failures=[];
const expect=(ok,msg)=>{if(!ok)failures.push(msg)};
const get=(u)=>{const url=u.split(/[?#]/)[0];if(!url)return null;const pathname=decodeURIComponent(url);if(pathname==='/')return path.join(out,'index.html');return path.join(out,pathname,pathname.endsWith('/')?'index.html':'');};
const walk=(dir)=>fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]):[];
const pages=walk(out).filter(p=>p.endsWith('.html'));
expect(pages.length>=31,'Expected at least 31 generated HTML pages, found '+pages.length);
expect(pages.filter(p=>p.includes(path.sep+'projects'+path.sep)&&p.endsWith('index.html')).length >=12,'Expected 11 project detail pages');
expect(pages.filter(p=>p.includes(path.sep+'shop'+path.sep)&&p.endsWith('index.html')).length >=17,'Expected 16 catalog detail pages');
expect(fs.existsSync(path.join(out,'sitemap-index.xml')),'Sitemap not generated');
expect(fs.existsSync(path.join(out,'robots.txt')),'robots.txt missing');
let links=0;
for(const file of pages){
 const html=fs.readFileSync(file,'utf8');
 const title=html.match(/<title>([^<]+)<\/title>/)?.[1]||'';
 expect(Boolean(title),'Missing title in '+file);
 expect(html.includes('rel="canonical"'),'Missing canonical in '+file);

 for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  const attrs=match[1],body=match[2].trim();
  if(/\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs))continue;
  const src=attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
  expect(Boolean(src)||body.length===0,'CSP BLOCK: inline executable JavaScript on '+path.relative(out,file));
  if(src?.startsWith('/'))expect(fs.existsSync(path.join(out,src.split(/[?#]/)[0].slice(1))),'CSP BLOCK: local script asset missing '+src+' on '+path.relative(out,file));
 }
 for(const match of html.matchAll(/href="(\/[^"]*)"/g)){
   const href=match[1];if(href.startsWith('//'))continue;
   const dest=get(href);if(!dest)continue;
   const found=fs.existsSync(dest)||fs.existsSync(dest+path.sep+'index.html');
   expect(found,'Broken internal href '+href+' on '+path.relative(out,file));
   links++;
 }
}
// Newest build numbers appear first in the project gallery, homepage cards and hero.
const newestFirst=[...projects].sort((a,b)=>Number(b.number)-Number(a.number));
const expectedBuildNumbers=newestFirst.map(p=>Number(p.number));
const projectGalleryHtml=fs.readFileSync(path.join(out,'projects','index.html'),'utf8');
const renderedNumbers=html=>[...html.matchAll(/class="project-number">BUILD ([0-9]{2})/g)].map(m=>Number(m[1]));
expect(new Set(expectedBuildNumbers).size===expectedBuildNumbers.length&&expectedBuildNumbers[0]===Math.max(...expectedBuildNumbers),'Build numbers must be unique and newest-first');
expect(JSON.stringify(renderedNumbers(projectGalleryHtml))===JSON.stringify(expectedBuildNumbers),'Project gallery must show all builds in descending number order');
const homeHtml=fs.readFileSync(path.join(out,'index.html'),'utf8');
expect(JSON.stringify(renderedNumbers(homeHtml))===JSON.stringify(expectedBuildNumbers.slice(0,3)),'Homepage project cards must show the newest three builds in order');
const latest=newestFirst[0];
expect(homeHtml.includes('BUILD '+latest.number+' / '+String(projects.length).padStart(2,'0')),'Homepage hero still features an outdated build');
expect(homeHtml.includes('id="featured-build-name">'+latest.title.replaceAll('&','&amp;')+'</h2>'),'Homepage hero title does not match newest build');
const leadHref='/shop/'+latest.materials[0].slug+'/';
const linkedTag=new RegExp('<a\\b[^>]*class="[^"]*\\bpin-one\\b[^"]*"[^>]*href="'+leadHref.replaceAll('/','\\/')+'"','i');
expect(linkedTag.test(homeHtml),'Homepage featured part label must link to '+leadHref);
expect(!homeHtml.includes('A little screen. A couple of sensors.'),'Old weather-station hero copy still shown for newer build');

const aliSlugSet=new Set(['feetech-hd1910','imx219-160-camera','vl53l5cx-v2','npf550-power-kit','bearing-6700','bearing-et2216','bearing-623zz','microduck-speaker-3525']);
const cartSlugs=new Set(products.map(p=>p.slug));
const candidates=pages.filter(f=>/[/\\]shop[/\\][^/\\]+[/\\]index.html$/.test(f));
for(const f of candidates){
 const html=fs.readFileSync(f,'utf8');
 const slug=f.replaceAll('\\','/').split('/shop/')[1]?.split('/')[0];
 expect(cartSlugs.has(slug)&&html.includes('REVIEW MAKHEX CART')&&html.includes('data-cart-add'),'Every physical component must support a MAKHEX order request: '+slug);
 if(!aliSlugSet.has(slug))expect(html.includes('Price on request')&&!html.includes('clean-product-price">$'),'Quote-required part cannot display a fabricated price: '+slug);
 expect(html.includes('supplier-last-resort')&&html.includes('SOURCE MATCHES'),'Supplier references must exist: '+f);
 expect(!html.includes('VIEW PRODUCT ON SQUARESPACE')&&!html.includes('CHECK OUT AT SQUARESPACE'),'Unverified Squarespace purchase link on '+f);
}

// Supplier-reference image stage and local cart UI must be present for every BOM.
const cart=path.join(out,'cart','index.html');
expect(fs.existsSync(cart),'Parts-cart route missing');
if(fs.existsSync(cart)){
 const cartHtml=fs.readFileSync(cart,'utf8');
 expect(cartHtml.includes('data-cart-lines')&&cartHtml.includes('data-cart-copy')&&cartHtml.includes('data-cart-clear'),'Cart controls missing');
 expect(cartHtml.includes('SUBMIT MAKHEX ORDER REQUEST')&&cartHtml.includes('href="/checkout/"'),'Cart missing first-party MAKHEX checkout CTA');
 expect(!cartHtml.includes('BROWSE ALL COMPONENT SELLERS'),'External retailers must not be the main checkout option');
 const checkoutHtml=fs.readFileSync(path.join(out,'checkout','index.html'),'utf8');
 expect(checkoutHtml.includes('does not charge my card yet')&&checkoutHtml.includes('makhex-order-request-form'),'Checkout must disclose payment-after-review');
}
expect(fs.existsSync(path.join(out,'scripts','maker-cart.js')),'Maker cart JS missing');
expect(homeHtml.includes('href="/cart/"'),'Header must link to internal parts cart');
for(const p of products){
 const img=path.join(out,'product-media',p.slug+'.jpg');
 expect(fs.existsSync(img),'Missing locally staged reference image '+p.slug);
 if(fs.existsSync(img)){
  const data=fs.readFileSync(img);
  expect(data[0]===0xff&&data[1]===0xd8&&data.length>2500,'Invalid supplier JPEG '+p.slug);
 }
 const page=path.join(out,'shop',p.slug,'index.html');
 if(fs.existsSync(page)){
  const html=fs.readFileSync(page,'utf8');
  expect(html.includes('/product-media/'+p.slug+'.jpg'),'Product image not shown '+p.slug);
  expect(html.includes('data-cart-add')&&html.includes('REVIEW MAKHEX CART'),'Every catalog component must support first-party unpaid requests '+p.slug);
  if(!aliSlugSet.has(p.slug))expect(html.includes('Price on request'),'Unqualified component cannot display a fixed checkout price '+p.slug);
 }
}
const build11Html=fs.readFileSync(path.join(out,'projects','mosaico-learning-assistant','index.html'),'utf8');
expect(build11Html.includes('/demo/build11-english-lifestyle-wide.jpg'),'Build 11 approved English hero missing');
for(const name of ['build11-english-lifestyle.jpg','build11-english-lifestyle-wide.jpg','build11-english-capture.jpg','build11-english-explanation.jpg','build11-english-followup.jpg']){
 const file=path.join(out,'demo',name);
 expect(fs.existsSync(file),'Missing Build 11 approved image: '+name);
 if(fs.existsSync(file)){const b=fs.readFileSync(file);expect(b.length>30000&&b[0]===0xff&&b[1]===0xd8,'Invalid Build 11 optimized JPEG: '+name);}
 expect(build11Html.includes('/demo/'+name),'Approved photo is not on Build 11 page: '+name);
}
expect(projectGalleryHtml.includes('/demo/microduck/microduck-hero.jpg'),'Project gallery must retain credited real Microduck footage still');
expect(build11Html.includes('<video')&&build11Html.includes('/demo/build11-en-concept.mp4'),'Build 11 must have a locally served HTML5 video, not an X link');
expect(build11Html.includes('ILLUSTRATIVE')||build11Html.includes('concept walkthrough'),'Build 11 video must be clearly marked as a simulation');
expect(build11Html.includes('data-cart-add-all="mosaico-learning-assistant"'),'Build 11 combo and cable must be requestable within MAKHEX');
for(const name of ['build11-en-poster.jpg','build11-en-concept.mp4','build11-en.vtt','build11-scene-01.jpg','build11-scene-02.jpg','build11-scene-03.jpg']){
 const file=path.join(out,'demo',name);
 expect(fs.existsSync(file),'Self-hosted Build 11 asset missing: '+name);
}
const originalVid=path.join(out,'demo','build11-en-concept.mp4');
if(fs.existsSync(originalVid)){const bytes=fs.readFileSync(originalVid);expect(bytes.toString('ascii',4,8)==='ftyp'&&bytes.length>5000,'Invalid MP4 asset');}
for(const p of projects){
 const html=fs.readFileSync(path.join(out,'projects',p.slug,'index.html'),'utf8');
 expect(html.includes('data-cart-add-all="'+p.slug+'"'),'Complete BOM must be available for first-party request '+p.slug);
 if(p.slug!=='mosaico-learning-assistant'){
  const rows=(html.match(/data-bom-mode=/g)||[]).length;
  expect(rows===p.materials.length,'Every BOM line must have direct/MAKHEX source mode '+p.slug);
 }
 for(const m of p.materials)expect(html.includes('/product-media/'+m.slug+'.jpg'),'BOM part photo missing '+p.slug+'/'+m.slug);
}

// Native MAKHEX project discussions replace external GitHub discussions.
let mapped=0;
for(const project of projects){
 const slug=project.slug, f=path.join(out,'projects',slug,'index.html');
 expect(fs.existsSync(f),'Project forum missing: '+slug);
 if(fs.existsSync(f)){
  const html=fs.readFileSync(f,'utf8');
  expect(html.includes('data-discussion-project="'+slug+'"'),'Embedded native forum missing: '+slug);
  expect(html.includes('href="#discussion"'),'Jump to forum missing: '+slug);
  expect(html.includes('src="/scripts/community-discussion.js"'),'Forum script missing: '+slug);
  for(const label of ['Repository license:','Build stage:','OPEN ORIGINAL BUILD + FIRMWARE','Photo source &amp;','Photo optimized for this reference gallery'])
   expect(!html.includes(label),'Verbose photo attribution leaked: '+slug+' '+label);
  mapped++;
 }
 const bom=path.join(out,'projects',slug+'.csv');
 expect(fs.existsSync(bom),'Missing BOM CSV: '+slug);
 if(fs.existsSync(bom))expect(fs.readFileSync(bom,'utf8').includes('Unit price USD'),'BOM pricing missing: '+slug);
}
// Original Mosaico developer attribution stays in GitHub README, not the customer-facing site.
const mosaicoPage=path.join(out,'projects','mosaico-learning-assistant','index.html');
if(fs.existsSync(mosaicoPage)){
 const html=fs.readFileSync(mosaicoPage,'utf8');
 const readable=html.replace(/<[^>]*>/g,' ');
 expect(!/samyeei/i.test(readable),'Mosaico creator credited in visible MAKHEX copy');
 expect(html.includes('/demo/build11-en-concept.mp4'),'Mosaico playable on-site English video not presented');
 expect(html.includes('PolyForm Noncommercial'),'Mosaico licensing caution missing');
}
// Build 12: the credited real-robot videos, CAD plate screenshots and exact-source
// procurement links must be deployed as originals, without falsely enabling checkout.
const microduckHtml=fs.readFileSync(path.join(out,'projects','microduck-robot','index.html'),'utf8');
expect(!microduckHtml.includes('/shop/microduck-printed-parts/'),'STL/3MF must not be a purchasable part');
expect(microduckHtml.includes('/members/microduck-designs/'),'Authorized free print models remain in build resources');
for(const marker of ['Microduck','kissqy','/demo/microduck/microduck-hero.jpg','id="microduck-demo"','id="microduck-cad"','/shop/feetech-hd1910/','/shop/radxa-zero-3w/','/shop/bearing-623zz/','/members/microduck-designs/','AMP2.0','TPU','Parts planning subtotal','does not redistribute']){
 expect(microduckHtml.includes(marker),'Build 12 missing real-robot/sourcing/CAD requirement: '+marker);
}
const freenoveHtml=fs.readFileSync(path.join(out,'projects','freenove-ai-voice-companion','index.html'),'utf8');
const freenoveMember=fs.readFileSync(path.join(out,'members','freenove-designs','index.html'),'utf8');
expect(freenoveHtml.includes('data-cad-source="/demo/freenove/v42-viewer.json"'),'Freenove explorer must use the original CAD-derived preview');
expect(freenoveHtml.includes('ORIGINAL STL-DERIVED DISPLAY MESH'),'Original CAD preview provenance required');
expect(freenoveHtml.includes('data-cad-variant')&&freenoveHtml.includes('data-cad-part'),'Freenove CAD controls missing');
const cadPreview=JSON.parse(fs.readFileSync(path.join(out,'demo','freenove','v42-viewer.json'),'utf8'));
expect(cadPreview.project==='freenove-ai-voice-companion'&&cadPreview.version===1,'Wrong CAD preview manifest');
expect(cadPreview.parts.length===9&&cadPreview.parts.every(p=>p.indices.length>0&&p.positions.length>0&&/^[a-f0-9]{64}$/.test(p.sourceSha256)),'Original enclosure mesh set incomplete');
expect(cadPreview.parts.some(p=>p.id==='shell'&&p.sourceTriangles===5906)&&cadPreview.parts.some(p=>p.id==='rear'&&p.sourceTriangles===7888)&&cadPreview.parts.some(p=>p.id==='wideview'&&p.sourceTriangles===1600),'Original V4.2 source meshes must remain represented');

for(const marker of ['/members/freenove-designs/','front fit gauge</strong>, not the full enclosure','href="#assembly-explorer"','have not been physically fit-tested','Freenove FNK0104N Voice Companion &amp; Print Files | MAKHEX','13 printable STL models','WideView','/demo/freenove/v42-exploded.png','/demo/freenove/v42-wideview.png','/demo/freenove/freenove-demo-short.mp4']){
 expect(freenoveHtml.includes(marker),'Freenove missing enclosure requirement: '+marker);
}
expect(freenoveMember.includes('noindex,follow')&&freenoveMember.includes('data-design-project="freenove-ai-voice-companion"'),'Freenove member design page and noindex required');
expect(!freenoveMember.includes('.zip')&&!freenoveHtml.includes('FNK0104N_V4_2_accessible_controls_print_package.zip'),'Protected archive URLs must not appear in public HTML');
expect(!walk(out).some(f=>f.includes('FNK0104N_V4_2')&&f.toLowerCase().endsWith('.zip')),'Protected Freenove ZIP leaked to public assets');
const memberPage=fs.readFileSync(path.join(out,'members','microduck-designs','index.html'),'utf8');
expect(memberPage.includes('MAKHEX')&&memberPage.includes('maker sign-in'),'Private CAD member page must be published');
expect(!memberPage.includes('Microduck-Print-FrankenDuck-20261015.rar'),'CAD download URL leaked to public page');
expect(!fs.existsSync(path.join(out,'microduck-files')),'Protected CAD binaries must never appear as public assets');
const sourceMedia=JSON.parse(fs.readFileSync(path.join(out,'demo','microduck','media-manifest.json'),'utf8'));
expect(sourceMedia.videos.length===7,'Build 12 should retain all 7 source robot MP4s');
for(let i=1;i<=7;i++){
 const basename='microduck-demo-'+String(i).padStart(2,'0');
 const video=path.join(out,'demo','microduck',basename+'.mp4');
 const poster=path.join(out,'demo','microduck',basename+'.jpg');
 expect(fs.existsSync(video)&&fs.existsSync(poster),'Build 12 video/poster missing: '+basename);
 if(fs.existsSync(video)){
  const bytes=fs.readFileSync(video);
  expect(bytes.length>100_000&&bytes.toString('ascii',4,8)==='ftyp','Build 12 source video corrupted: '+basename);
 }
 expect(microduckHtml.includes('/demo/microduck/'+basename+'.mp4'),'Build 12 original video not visible in gallery: '+basename);
}
for(let i=1;i<=5;i++) {
 const pathName='plate-'+i+'.png';
 const plate=path.join(out,'demo','microduck',pathName);
 expect(fs.existsSync(plate)&&fs.statSync(plate).size>5000,'Original printed-part plate missing: '+pathName);
 expect(microduckHtml.includes('/demo/microduck/'+pathName),'Print plate not rendered: '+pathName);
}
const sourceReference=fs.readFileSync(path.resolve('builds/microduck-robot/README.md'),'utf8');
const cadReview=fs.readFileSync(path.resolve('docs/microduck-cad-review-20261025.md'),'utf8');
for(const key of ['HD-1910-C001','Radxa ZERO 3W','VL53L5CX','AMP2.0','623ZZ']){
 expect(sourceReference.includes(key),'Exact source part absent from build agent instructions: '+key);
}
for(const key of ['36/36','SHA-256','EasyEDA','millimeter','EH2.5','TPU']){
 expect(cadReview.includes(key),'CAD review absent engineering validation: '+key);
}
expect(!microduckHtml.includes('Photo optimized for this reference gallery'),'Build 12 creator media wrapped in unwanted license panel');

const communityHTML=fs.readFileSync(path.join(out,'community','index.html'),'utf8');
for(const project of projects)expect(communityHTML.includes('/projects/'+project.slug+'/#discussion'),'Directory missing local forum: '+project.slug);
const discussionOrder=[...communityHTML.matchAll(/href="\/projects\/([a-z0-9-]+)\/#discussion"/g)].map(m=>m[1]);
expect(JSON.stringify(discussionOrder)===JSON.stringify(newestFirst.map(p=>p.slug)),'Community project list must show newest discussions first');
expect(!communityHTML.includes('OPEN GITHUB DISCUSSIONS'),'Legacy GitHub forum CTA still visible');
for(const f of ['agents/index.html','openapi.json','.well-known/makhex-community.json','llms.txt'])expect(fs.existsSync(path.join(out,f)),'Missing agent resource '+f);
const workerSource=fs.readFileSync(path.resolve('worker/community.mjs'),'utf8');
for(const project of projects)expect(workerSource.includes('"'+project.slug+'"'),'Worker missing native project slug '+project.slug);
const sitemaps=walk(out).filter(f=>/sitemap-[0-9]+[.]xml$/.test(f));
for(const f of sitemaps)expect(!fs.readFileSync(f,'utf8').includes('/community/moderate/'),'Private moderator route appears in sitemap');
for(const project of projects){
  const file=path.join(out,'projects',project.slug,'index.html');
  if(!fs.existsSync(file))continue;
  const html=fs.readFileSync(file,'utf8');
  expect(html.includes('data-build-checklist'),'Workbench checklist missing: '+project.slug);
  expect(html.includes('data-checklist-progress')&&html.includes('aria-live="polite"'),'Accessible checklist progress missing: '+project.slug);
  expect(html.includes('data-checklist-reset'),'Checklist reset missing: '+project.slug);
  const listed=[...html.matchAll(/data-part-slug="([^"]+)"/g)].map(m=>m[1]).sort();
  const expected=project.materials.map(m=>m.slug).sort();
  expect(JSON.stringify(listed)===JSON.stringify(expected),'Workbench checklist parts do not match BOM: '+project.slug);
}
// MAKHEX editorial: every navigation entry and the first attributed long-form page must be built.
const blogIndexFile=path.join(out,'blog','index.html');
const articleFile=path.join(out,'blog','robotics-engineer-six-month-roadmap','index.html');
expect(fs.existsSync(blogIndexFile),'MAKHEX blog index was not generated');
expect(fs.existsSync(articleFile),'MAKHEX robotics guide was not generated');
if(fs.existsSync(blogIndexFile)){
 const html=fs.readFileSync(blogIndexFile,'utf8');
 expect(html.includes('href="/blog/robotics-engineer-six-month-roadmap/"'),'Blog index missing first article');
}
if(fs.existsSync(articleFile)){
 const html=fs.readFileSync(articleFile,'utf8');
 for(const label of ['Ronin (@DeRonin_)','2026-10-23','application/ld+json','BlogPosting','/projects/espnow-remote/','/shop/','/community/']){
  expect(html.includes(label),'MAKHEX robotics article missing editorial requirement: '+label);
 }
 expect(html.includes('not independently bench-verified kits')||html.includes('not independently bench-verified'),'Unqualified MAKHEX kits misrepresented');
 expect(html.includes('Engineers, All Other'),'O*NET wage category qualification missing');
}
expect(homeHtml.includes('href="/blog/"')&&homeHtml.includes('href="/blog/robotics-engineer-six-month-roadmap/"'),'Homepage or header missing blog entry');
for(const f of sitemaps){
 const xml=fs.readFileSync(f,'utf8');
 if(xml.includes('/blog/')){expect(xml.includes('/blog/robotics-engineer-six-month-roadmap/'),'Blog sitemap missing first post');break;}
}
expect(fs.existsSync(path.join(out,'_headers')),'Cloudflare security headers file not present');
// Originals must use the reviewed source-matched assets, not schematic placeholders.
const reviewedAssets={"/product-media/freenove-fnk0104n.jpg":"26ec680efaf51db5f6af6b44d92ce51f76fc9a81300bce7a079b8c5d01828e00","/product-media/waveshare-esp32-s3-amoled-206.jpg":"c6ab38e6a8da201500a9b2dc71941e666ff00911f6210a03aa1c7792fdfee384","/product-media/lenovo-thinksmart-view-kit.jpg":"7e305a14dbad80566f6ffc2445fb9f62975d250abf529483cfc976794c38b8a2","/demo/zuzu/learning.png":"ecd45189fae5c3a3888da3255e951db9b35edccb07ef8749fca69ac19c05eae7"};
for(const [url,sha] of Object.entries(reviewedAssets)){
 const f=path.join(out,url.slice(1));
 expect(fs.existsSync(f),'Missing reviewed original media '+url);
 if(fs.existsSync(f))expect(createHash('sha256').update(fs.readFileSync(f)).digest('hex')===sha,'Original media changed without provenance re-review '+url);
}
for(const [slug,media] of Object.entries(originalHardwareMedia)){
 const html=fs.readFileSync(path.join(out,'shop',slug,'index.html'),'utf8');
 expect(html.includes(media.caption),'Missing exact hardware image qualification '+slug);
 expect(html.includes(media.credit),'Missing original hardware image credit '+slug);
 expect(!html.includes('MAKHEX schematic illustration'),'Schematic substituted for original hardware '+slug);
}
for(const [slug,media] of Object.entries(originalProjectMedia)){
 const html=fs.readFileSync(path.join(out,'projects',slug,'index.html'),'utf8');
 expect(html.includes(media.image)&&html.includes(media.caption),'Missing project media or provenance '+slug);
 if(media.video){
  expect(media.video.startsWith('/demo/')&&fs.existsSync(path.join(out,media.video.slice(1))),'Missing published real-demo video '+slug);
  expect(media.image.startsWith('/')&&fs.existsSync(path.join(out,media.image.slice(1))),'Missing real-demo poster '+slug);
  expect(html.includes('data-original-demo')&&html.includes(media.video)&&html.includes('WATCH REAL PROTOTYPE'),'Real demo must be primary hero '+slug);
  expect(projectGalleryHtml.includes(media.image)&&projectGalleryHtml.includes('MAKHEX prototype demo'),'Gallery must use the original demo still '+slug);
 }
 if(media.enclosure){
  expect(media.enclosure.url.startsWith('/members/')&&fs.existsSync(get(media.enclosure.url)),'Missing member-only enclosure library '+slug);
  expect(html.includes(media.enclosure.url)&&html.includes('printable-enclosure'),'Enclosure download not rendered '+slug);
 }
}
console.log('MAKHEX QA: '+pages.length+' HTML pages, '+links+' internal links, '+candidates.length+' gated catalog pages, '+mapped+' native maker discussions, '+projects.length+' BOM CSV files');
if(failures.length){console.error(failures.join('\n'));process.exit(1)}
console.log('PASS: generated routes, links, metadata and checkout truth gate');
