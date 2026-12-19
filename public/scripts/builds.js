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
   form.onsubmit=async event=>{
     event.preventDefault();
     const state=byId('build-state'), button=form.querySelector('button');
     button.disabled=true;
     state.textContent='Submitting…';
     try{
       await request('',{method:'POST',headers:{'Content-Type':'application/json'},
         body:JSON.stringify({...Object.fromEntries(new FormData(form)),acceptRules:true})});
       form.reset();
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
