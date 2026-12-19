import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {builds} from '../worker/builds.mjs';

const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync('migrations/0005_builds.sql','utf8'));
const env={COMMUNITY_ADMIN_TOKEN:'review',COMMUNITY_DB:{
 prepare(query){
  const stmt=sql.prepare(query);
  const bind=(...args)=>({bind,run:()=>stmt.run(...args),first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})});
  return bind();
 }
}};
const helpers={
 json:(data,status=200)=>({data,status}),err:status=>({status}),
 constantEqual:(a,b)=>a===b,limit:async()=>true,bodyJSON:r=>r.json(),
 authAgent:r=>r.headers.get('authorization')==='Bearer robot'?{id:'1',display_name:'robot'}:null,
 getMakerSession:()=>({id:'1',display_name:'maker'})
};
function call(path,body,token,origin='https://makhex.com'){
 const headers={origin};
 if(token)headers.authorization='Bearer '+token;
 return builds(new Request('https://makhex.com'+path,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined}),env,path,helpers);
}
const sample={title:'Demo board',summary:'An example for testing the queue',parts:'ESP32',steps:'Connect and inspect the serial output',testing:'Untested',credit:'Maker',acceptRules:true,status:'approved',price:1};
const api='/builds',mod='/moderation/builds';
assert.equal((await call(api,sample,'bad')).status,401);
assert.equal((await call(api,sample,null,'https://example.org')).status,403);
assert.equal((await call(api,{})).status,422);
for(const token of ['robot',null])assert.equal((await call(api,sample,token)).status,202);
assert.equal((await call(api)).data.builds.length,0);
assert.equal((await call(api+'/mine')).data.builds.length,1);
assert.equal((await call(mod)).status,401);
const [a,b]=(await call(mod,null,'review')).data.builds;
for(const [row,action] of [[a,'approve'],[b,'reject']]){
 const path=mod+'/'+row.id;
 assert.equal((await call(path,{action},'review')).status,200);
 assert.equal((await call(path,{action},'review')).status,404);
}
const published=(await call(api)).data.builds;
assert.equal(published.length,1);
assert.equal(published[0].id,a.id);
assert.equal(published[0].price,undefined);
