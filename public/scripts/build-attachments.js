window.buildFiles=(parent,ext,url)=>{
 const add=(tag,label)=>{
   const el=document.createElement(tag);
   el.className='build-attachment';
   el.textContent=label||'';
   parent.append(el);
   return el;
 };
 if(ext==='mp4'){
   const movie=add('video');
   movie.controls=true;movie.playsInline=true;movie.preload='none';movie.src=url;
 }else if(['jpg','png','jpeg'].includes(ext)){
   const image=add('img');
   image.alt='Submitted build photo';image.loading='lazy';image.src=url;
 }else if(ext==='stl'){
   const button=add('button','View in 3D');
   button.type='button';button.dataset.model=url;
 }
 const link=add('a','Download '+ext.toUpperCase());
 link.href=url;link.download='build.'+ext;
};
window.buildBOM=(parent,rows)=>{
 const box=document.createElement('div');
 box.className='build-bom';
 box.textContent='Suggested MAKHEX parts · Check the exact revision before ordering.';
 const list=document.createElement('ul');
 for(const {line,part} of rows){
   const item=document.createElement('li');
   item.textContent=line+' — ';
   if(part){
     const link=document.createElement('a');
     link.href='/shop/'+part.slug+'/';link.textContent=part.title;
     link.target='_blank';link.rel='noopener';item.append(link);
   }else item.append('No exact match');
   list.append(item);
 }
 box.append(list);parent.append(box);
};
