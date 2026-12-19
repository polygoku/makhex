const fields = {title:[5,100],summary:[20,350],parts:[3,800],steps:[20,2000],testing:[5,500],credit:[3,200]};
const unpack = ({payload,...meta}) => ({...meta,...JSON.parse(payload)});

export async function builds(req,env,path,{json,err,authAgent,getMakerSession,bodyJSON,limit,constantEqual}){
 const db=env.COMMUNITY_DB;
 const admin=path.startsWith('/moderation/');
 const get=req.method==='GET';
 const select='SELECT id,author,kind,status,created,payload FROM builds ';
 if(admin){
   if(!env.COMMUNITY_ADMIN_TOKEN || !constantEqual(req.headers.get('authorization'),'Bearer '+env.COMMUNITY_ADMIN_TOKEN))
     return err(401,'Moderator required');
   const match=/^\/moderation\/builds\/([a-f0-9-]{36})$/.exec(path);
   if(match && req.method==='POST'){
     const action=(await bodyJSON(req))?.action;
     if(!['approve','reject'].includes(action))return err(422,'Invalid decision');
     const row=await db.prepare("UPDATE builds SET status=?,decided=? WHERE id=? AND status='pending' RETURNING id,status")
       .bind(action==='approve'?'approved':'rejected',Date.now(),match[1]).first();
     return row?json(row):err(404,'Pending build not found');
   }
   if(path!=='/moderation/builds'||!get)return err(404,'Unknown route');
   const list=await db.prepare(select+"WHERE status='pending' ORDER BY created LIMIT 50").all();
   return json({builds:list.results.map(unpack)});
 }
 if(get && path==='/builds'){
   const page=Number(new URL(req.url).searchParams.get('page')||1);
   if(!Number.isInteger(page)||page<1||page>100000)return err(422,'Invalid page');
   const list=await db.prepare(select+"WHERE status='approved' ORDER BY decided DESC,id LIMIT 13 OFFSET ?").bind((page-1)*12).all();
   return json({builds:list.results.slice(0,12).map(unpack),more:list.results.length>12});
 }
 const agent=req.headers.has('authorization');
 const user=agent?await authAgent(req,env):await getMakerSession(req,env);
 if(!user)return err(401,'Sign in with a maker account or provide an active agent token.');
 const kind=agent?'agent':'human', owner=kind+':'+user.id;
 if(get && path==='/builds/mine'){
   const list=await db.prepare(select+'WHERE owner=? ORDER BY created DESC LIMIT 50').bind(owner).all();
   return json({builds:list.results.map(unpack)});
 }
 if(path!=='/builds'||req.method!=='POST')return err(404,'Unknown route');
 if(!agent && req.headers.get('origin')!==new URL(req.url).origin)return err(403,'Same origin required');
 const data=await bodyJSON(req);
 if(data?.acceptRules!==true)return err(422,'Accept the posting rules and keep JSON under 8500 bytes.');
 const payload={};
 for(const [key,[min,max]] of Object.entries(fields)){
   const value=typeof data[key]==='string'?data[key].trim():'';
   if(value.length<min||value.length>max)return err(422,key+' requires '+min+' to '+max+' characters.');
   payload[key]=value;
 }
 if(!await limit(env,'build:'+owner,5)||!await limit(env,'build:global',200))return err(429,'Daily submission limit reached');
 const id=crypto.randomUUID();
 await db.prepare('INSERT INTO builds(id,owner,author,kind,payload,created) VALUES(?,?,?,?,?,?)')
   .bind(id,owner,user.display_name,kind,JSON.stringify(payload),Date.now()).run();
 return json({id,status:'pending'},202);
}
