import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {handleFreenoveDesignApi,freenoveFiles} from '../worker/freenove-design-downloads.mjs';
const prefix='/api/v1/community/projects/freenove-ai-voice-companion/';
const req=(suffix,method='GET')=>new Request('https://makhex.com'+prefix+suffix,{method});
const guest=async()=>null;
const signedIn=async()=>({id:'synthetic-maker'});
const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers});
const err=(status,msg,headers={})=>json({error:msg},status,headers);
const invoke=(suffix,env={},session=signedIn,method='GET')=>handleFreenoveDesignApi(req(suffix,method),env,session,json,err);

test('guest cannot list or download either archive and storage is not read',async()=>{
 const env={MICRODUCK_FILES:{get:async()=>{throw new Error('guest storage access')}}};
 for(const route of ['design-resources',...freenoveFiles.map(f=>'design-downloads/'+f.id)]){
  const res=await invoke(route,env,guest);
  assert.equal(res.status,401);
  assert.equal((await res.text()).includes('freenove/v4.2/'),false);
 }
});
test('maker catalog contains exactly two fixed-version owner ZIPs with integrity metadata',async()=>{
 const res=await invoke('design-resources');
 assert.equal(res.status,200);
 assert.match(res.headers.get('cache-control'),/no-store/);
 const data=await res.json();
 assert.equal(data.project,'freenove-ai-voice-companion');
 assert.equal(data.entries,2);
 assert.deepEqual(data.resources.map(f=>f.id),['v42-enclosure','v42-wideview']);
 for(const file of data.resources){
  assert.match(file.sha256,/^[a-f0-9]{64}$/);
  assert.equal(file.downloadUrl,prefix+'design-downloads/'+file.id);
  assert.equal(file.key,undefined);
 }
});
test('invalid requests, absent files, wrong size and even same-size corruption fail closed',async()=>{
 const id='design-downloads/v42-enclosure';
 assert.equal((await invoke(id,{},signedIn,'POST')).status,405);
 assert.equal((await invoke('design-downloads/wrong')).status,404);
 assert.equal((await invoke(id)).status,503);
 for(const data of [null,new ArrayBuffer(1),new ArrayBuffer(freenoveFiles[0].sizeBytes)]){
  const env={MICRODUCK_FILES:{get:async()=>data}};
  assert.equal((await invoke(id,env)).status,503);
 }
});
test('actual owner ZIPs return byte-exact private attachments',{skip:!process.env.FREENOVE_ARCHIVE_DIR},async()=>{
 for(const file of freenoveFiles){
  const bytes=readFileSync(join(process.env.FREENOVE_ARCHIVE_DIR,file.filename));
  const env={MICRODUCK_FILES:{get:async(key)=>{assert.equal(key,file.key);return Uint8Array.from(bytes).buffer}}};
  const res=await invoke('design-downloads/'+file.id,env);
  assert.equal(res.status,200);
  assert.equal(res.headers.get('content-type'),'application/zip');
  assert.match(res.headers.get('content-disposition'),/attachment/);
  assert.match(res.headers.get('cache-control'),/no-store/);
  assert.match(res.headers.get('x-robots-tag'),/noindex/);
  assert.equal(res.headers.get('x-makhex-file-sha256'),file.sha256);
  assert.deepEqual(Buffer.from(await res.arrayBuffer()),bytes);
 }
});
