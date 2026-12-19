(() => {
 const byId=id=>document.getElementById(id);
 const api='/api/v1/community/builds';
 async function request(path,options){
   const res=await fetch(api+path,options);
   const data=await res.json();
   if(!res.ok)throw new Error(data.error||'Please try again.');
   return data;
 }
 const form=byId('build-form');
 if(form){
   const mine=byId('my-builds');
   async function refresh(){
     try{
       const {builds}=await request('/mine');
       mine.replaceChildren();
       for(const build of builds){
         const p=document.createElement('p');
         p.textContent=build.title+' — '+build.status;
         mine.append(p);
       }
       if(!builds.length)mine.textContent='No submissions yet.';
     }catch(e){mine.textContent=e.message;}
   }
   byId('refresh-builds').onclick=refresh;
   const files=byId('build-files'), preview=byId('file-preview'), suggestions=byId('suggestions');
   let urls=[],timer,version=0;
   files.onchange=()=>{
     preview.replaceChildren();urls.forEach(url=>URL.revokeObjectURL(url));urls=[];
     const chosen=Array.from(files.files);
     if(chosen.some(f=>!/[.](png|jpe?g|stl|pdf|mp4)$/i.test(f.name)||f.size>(/[.]mp4$/i.test(f.name)?15:4)*1048576)||chosen.length>5||chosen.reduce((n,f)=>n+f.size,0)>=16*1048576){
       files.value='';preview.textContent='Check file types, individual sizes and the 16 MiB total limit.';return;
     }
     for(const f of chosen){
       const url=URL.createObjectURL(f);urls.push(url);
       window.buildFiles(preview,f.name.split('.').pop().toLowerCase(),url);
     }
   };
   const parts=form.elements.namedItem('parts');
   parts.oninput=()=>{
     const current=++version;
     clearTimeout(timer);suggestions.replaceChildren();
     if(!parts.value.trim())return;
     timer=setTimeout(async()=>{
       try{
         const result=await request('/match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({parts:parts.value})});
         if(current===version)window.buildBOM(suggestions,result.bom);
       }catch(e){if(current===version)suggestions.textContent=e.message;}
     },600);
   };
   form.onsubmit=async event=>{
     event.preventDefault();
     const state=byId('build-state'), button=form.querySelector('[type=submit]');
     button.disabled=true;
     state.textContent='Submitting…';
     try{
       const body=new FormData();
       body.set('project',JSON.stringify({...Object.fromEntries(new FormData(form)),acceptRules:true}));
       for(const file of files.files)body.append('media',file);
       await request('',{method:'POST',body});
       form.reset();files.onchange();parts.oninput();
       state.textContent='Submitted for review.';
       await refresh();
     }catch(e){state.textContent=e.message;}
     finally{button.disabled=false;}
   };
   refresh();
   return;
 }
 const list=byId('community-builds'), more=byId('more-builds');
 let page=1;
 async function load(){
   more.disabled=true;
   try{
     const data=await request('?page='+page);
     for(const b of data.builds){
       const card=document.createElement('details');
       card.style.cssText='padding:1rem 0;border-top:1px solid;overflow-wrap:anywhere';
       const title=document.createElement('summary');
       title.style.cursor='pointer';
       title.textContent=b.title+' — '+b.author+' ('+b.kind+')';
       card.append(title);
       for(const key of ['summary','parts','steps','testing','credit']){
         const p=document.createElement('p');
         p.style.whiteSpace='pre-wrap';
         p.textContent=key.toUpperCase()+' · '+b[key];
         card.append(p);
       }
       window.buildBOM(card,b.bom);
       (b.media||[]).forEach((ext,i)=>window.buildFiles(card,ext,api+'/'+b.id+'/media/'+i));
       list.append(card);
     }
     more.hidden=!data.more;
     more.textContent='Show more builds';
     page++;
   }catch{more.hidden=false;more.textContent='Retry loading community builds';}
   finally{more.disabled=false;}
 }
 more.onclick=load;
 load();
})();
