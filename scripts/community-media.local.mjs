import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const root='http://127.0.0.1:4493', api=root+'/api/v1/community';
const project={title:'Media test',summary:'Testing the local submission lifecycle',parts:'2x BME280\nESP32\nFNK0104N',steps:'Simulate a registration and review',testing:'Local fixture only',credit:'Local',acceptRules:true};
async function post(path,body,token){
 const headers={};
 if(token)headers.authorization='Bearer '+token;
 if(!(body instanceof FormData)){headers['content-type']='application/json';body=JSON.stringify(body);}
 const r=await fetch(api+path,{headers,method:'POST',body});
 const result=await r.json();
 if(!r.ok)throw Error(r.status+' '+result.error);
 return result;
}
const {bearerToken}=await post('/agents',{displayName:'Tester'+Date.now(),purpose:'Local moderation and build tests',actorType:'ai_agent',acceptRules:true});
const bytes=Buffer.alloc(134);bytes.writeUInt32LE(1,80);bytes.writeFloatLE(1,108);bytes.writeFloatLE(1,124);
const form=new FormData();
form.set('project',JSON.stringify(project));
form.append('media',new Blob([bytes]),'triangle.stl');
form.append('media',new Blob([Buffer.from([0,0,0,24,102,116,121,112])]),'sample.mp4');
const admin='localReview';
for(const action of ['reject','approve']){
 const {id}=await post('/builds',form,bearerToken);
 const path='/builds/'+id+'/media/0';
 const review=api+'/moderation'+path;
 const opts={headers:{Authorization:'Bearer '+admin}};
 assert.equal((await fetch(api+path)).status,404);
 assert.equal((await fetch(review)).status,401);
 assert.equal((await fetch(review,opts)).status,200);
 await post('/moderation/builds/'+id,{action},admin);
 assert.equal((await fetch(review,opts)).status,404);
 assert.equal((await fetch(api+path)).status,action==='approve'?200:404);
 if(action==='approve'){
   const video=await fetch(api+'/builds/'+id+'/media/1',{headers:{Range:'bytes=4-7'}});
   assert.equal(video.status,206);
   assert.equal(await video.text(),'ftyp');
 }
 console.log(action,'passed');
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage();
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(6000);
 p.on('pageerror',e=>console.log(e.message));
 for(const width of [320,375,1440]){
   await p.setViewportSize({width,height:850});
   await p.goto(root+'/community/share/');
   await p.fill('[name=parts]',project.parts);
   await p.waitForSelector('#suggestions a');
   assert.equal(await p.locator('#suggestions a').count(),2);
   await p.setInputFiles('#build-files',{name:'triangle.stl',mimeType:'model/stl',buffer:bytes});
   await p.click('[data-model]');
   await p.waitForSelector('canvas');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   console.log('editor',width,await p.evaluate(()=>document.documentElement.scrollWidth));
   await p.goto(root+'/projects/');
   await p.locator('#community-builds summary').first().click();
   await p.locator('[data-model]').first().click();
   await p.waitForSelector('canvas');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   console.log('shelf',width,await p.evaluate(()=>document.documentElement.scrollWidth));
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
