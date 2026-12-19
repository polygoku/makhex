import {checkoutCatalog} from './checkout-catalog.mjs';

const normalize = s => s.toLowerCase().replace(/[ _-]/g,'');
const parts = Object.entries(checkoutCatalog.parts).map(([slug,{title}])=>({slug,title}));
const aliases = {
 'bme280':'bme280-sensor','sgp40':'sgp40-voc','fs90mg':'feetech-fs90mg',
 'fnk0104n':'freenove-fnk0104n','hd1910':'feetech-hd1910','vl53l5cx':'vl53l5cx-v2'
};
export function matchParts(text){
 return text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>{
   const [prefix='',count='1']=line.match(/^(\d{1,3})\s*[x×]\s+/i)||[];
   const key=normalize(line.slice(prefix.length));
   const hits=parts.filter(p=>normalize(p.slug)===key||normalize(p.title)===key||aliases[key]===p.slug);
   return {line,quantity:Number(count),part:hits.length===1&&Number(count)>0?hits[0]:null};
 });
}

const MiB=1024*1024;
const types={jpg:'image/jpeg',png:'image/png',mp4:'video/mp4',stl:'model/stl',pdf:'application/pdf'};
const magic=(bytes,s,offset=0)=>[...s].every((c,i)=>bytes[offset+i]===c.charCodeAt(0));
function valid(ext,bytes){
 if(ext==='jpg')return magic(bytes,'\xff\xd8\xff');
 if(ext==='png')return magic(bytes,'\x89PNG\r\n\x1a\n');
 if(ext==='mp4')return magic(bytes,'ftyp',4);
 if(ext==='pdf')return magic(bytes,'%PDF-');
 if(ext!=='stl'||bytes.length<134)return false;
 const view=new DataView(bytes.buffer);
 if(84+50*view.getUint32(80,true)!==bytes.length)return false;
 for(let i=84;i<bytes.length;i+=50)for(let j=0;j<48;j+=4)
   if(!(Math.abs(view.getFloat32(i+j,true))<1e7))return false;
 return true;
}
export async function multipart(req){
 const length=Number(req.headers.get('content-length'));
 if(!(length>0&&length<=16*MiB))throw Error('Upload must be under 16 MiB including form data.');
 const form=await req.formData();
 const raw=form.get('project');
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>8500)throw Error('Invalid project JSON.');
 const files=form.getAll('media');
 if(files.length>5)throw Error('Select up to five files.');
 const uploads=[];
 for(const file of files){
   if(typeof file.name!=='string'||!file.name.includes('.'))throw Error('File extension required.');
   const ext=file.name.split('.').pop().toLowerCase().replace(/^jpeg$/,'jpg');
   if(!Object.hasOwn(types,ext)||!file.size||file.size>(ext==='mp4'?15:4)*MiB)
     throw Error('Choose JPEG, PNG, binary STL or PDF up to 4 MiB, or MP4 up to 15 MiB.');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(!valid(ext,bytes))throw Error('File format does not match its extension. STL must be binary.');
   uploads.push({ext,bytes});
 }
 return {data:JSON.parse(raw),uploads};
}
const key=(id,index)=>'community-builds/v1/'+id+'/'+index;
export async function saveMedia(env,id,uploads){
 for(const [i,file] of uploads.entries())await env.MICRODUCK_FILES.put(key(id,i),file.bytes);
 return uploads.map(({ext})=>ext);
}
export async function removeMedia(env,id,files){
 await Promise.all(files.map((_,i)=>env.MICRODUCK_FILES.delete(key(id,i))));
}
export async function readMedia(env,id,index,admin,err,req){
 const row=await env.COMMUNITY_DB.prepare('SELECT status,payload FROM builds WHERE id=?').bind(id).first();
 if(!row||row.status!==(admin?'pending':'approved'))return err(404,'File unavailable');
 const ext=JSON.parse(row.payload).media?.[index];
 if(!Object.hasOwn(types,ext))return err(404,'File unavailable');
 const bytes=await env.MICRODUCK_FILES.get(key(id,index),'arrayBuffer');
 if(!bytes)return err(404,'File unavailable');
 let start=0,end=bytes.byteLength-1;
 const range=req.headers.get('range');
 const headers={
   'content-type':types[ext],'content-disposition':(ext==='pdf'||ext==='stl'?'attachment':'inline')+'; filename="build-'+index+'.'+ext+'"',
   'x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox",
   'cache-control':admin?'private, no-store':'public, max-age=300'
 };
 if(ext!=='mp4')return new Response(bytes,{headers});
 headers['accept-ranges']='bytes';
 if(!range)return new Response(bytes,{headers});
 const match=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(match){
   start=match[1]?Number(match[1]):Math.max(0,bytes.byteLength-Number(match[2]));
   if(match[1]&&match[2])end=Math.min(end,Number(match[2]));
 }
 if(!match||start>end)return new Response(null,{status:416,headers:{'content-range':'bytes */'+bytes.byteLength}});
 headers['content-range']='bytes '+start+'-'+end+'/'+bytes.byteLength;
 return new Response(bytes.slice(start,end+1),{status:206,headers});
}
