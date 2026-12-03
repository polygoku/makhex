
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

type CadPart={
 id:string;label:string;color:string;source:string;sourceSha256:string;sourceTriangles:number;
 positions:number[];indices:number[];explode:number[];variant?:string;copies?:number[][];
};
type Source={version:number;project:string;parts:CadPart[]};
type Entry={spec:CadPart;group:THREE.Group};
const validIds=['shell','bezel','wideview','rear','power','buttons','keepers','feet','tray'];
const vec=(v:number[])=>new THREE.Vector3(v[0],v[1],v[2]);
const map=(x:number,y:number,z:number)=>new THREE.Vector3((y-30.9)/20,(52.4-x)/20,(z-18)/20);

export async function initializeFreenoveCad(
 section:HTMLElement,viewer:HTMLElement,url:string,
 selectBom:(slug:string,source:'initial'|'list'|'mesh')=>void
){
 const message=section.querySelector<HTMLElement>('[data-cad-status]');
 const fallback=viewer.querySelector<HTMLElement>('[data-assembly-fallback]');
 const explodeButton=section.querySelector<HTMLButtonElement>('[data-assembly-explode]');
 const variantSelect=section.querySelector<HTMLSelectElement>('[data-cad-variant]');
 const partSelect=section.querySelector<HTMLSelectElement>('[data-cad-part]');
 const fail=()=>{viewer.classList.remove('is-ready');delete viewer.dataset.cadReady;fallback?.removeAttribute('hidden');if(message)message.textContent='Interactive CAD is unavailable. The original exploded drawing is shown; print archives remain available.';};
 let renderer:THREE.WebGLRenderer|undefined;
 let controls:OrbitControls|undefined;
 let observer:ResizeObserver|undefined;
 const scene=new THREE.Scene();
 const dispose=()=>{observer?.disconnect();controls?.dispose();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});renderer?.dispose();renderer?.domElement.remove();};
 try{
  const res=await fetch(url,{signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('CAD preview fetch failed');
  const data:Source=await res.json();
  if(data.version!==1||data.project!=='freenove-ai-voice-companion'||data.parts.length!==validIds.length)throw Error('Unexpected CAD manifest');
  for(const id of validIds)if(data.parts.filter(p=>p.id===id).length!==1)throw Error('Missing CAD part '+id);
  scene.background=new THREE.Color(0x172b22);
  scene.add(new THREE.HemisphereLight(0xe7f2ff,0x56675b,2.4));
  const key=new THREE.DirectionalLight(0xffffff,3.1);key.position.set(-5,8,12);scene.add(key);
  const rim=new THREE.DirectionalLight(0xffe4c2,1.7);rim.position.set(8,-2,-7);scene.add(rim);
  const camera=new THREE.PerspectiveCamera(36,1,.03,160);
  const entries:Entry[]=[];
  const clickable:THREE.Mesh[]=[];
  let triangles=0;
  for(const spec of data.parts){
   if(!Array.isArray(spec.positions)||!Array.isArray(spec.indices)||spec.positions.length%3||spec.indices.length%3||spec.positions.length>150000||spec.indices.length>150000||spec.indices.some(i=>!Number.isInteger(i)||i<0||i>=spec.positions.length/3)||spec.positions.some(x=>!Number.isFinite(x)))throw Error('Invalid CAD mesh');
   const indexed=new THREE.BufferGeometry();
   indexed.setAttribute('position',new THREE.Float32BufferAttribute(spec.positions,3));
   indexed.setIndex(spec.indices);
   const geo=indexed.toNonIndexed();indexed.dispose();geo.computeVertexNormals();
   const group=new THREE.Group();
   group.name=spec.label;group.userData.part=spec.id;
   const material=new THREE.MeshStandardMaterial({color:spec.color,roughness:.72,metalness:.1,side:THREE.DoubleSide});
   for(const shift of [[0,0,0],...(spec.copies??[])]){
    const mesh=new THREE.Mesh(geo,material);
    mesh.position.copy(vec(shift));mesh.userData.part=spec.id;group.add(mesh);clickable.push(mesh);
    triangles+=spec.indices.length/3;
   }
   scene.add(group);entries.push({spec,group});
  }
  // The SCAD source uses these estimated hardware envelopes, not manufacturer CAD.
  const hardware=new THREE.Group();hardware.name='Illustrative FNK0104N PCB and LCD envelope';
  function envelope(x:number,y:number,z:number,l:number,w:number,h:number,color:number){
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(w/20,l/20,h/20),new THREE.MeshStandardMaterial({color,roughness:.65,metalness:.12}));
   mesh.position.copy(map(x+l/2,y+w/2,z+h/2));mesh.userData.hardware=true;hardware.add(mesh);clickable.push(mesh);
  }
  envelope(1.65,3.45,31.7,101.5,54.9,1.6,0x254b40);
  envelope(11.9,4.4,33.3,81,53,3.3,0x161f29);
  envelope(15.4,6.2,36.6,74,49.3,.1,0x286582);
  scene.add(hardware);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-label','Rotate and zoom the original V4.2 enclosure preview');
  renderer.domElement.tabIndex=0;
  viewer.append(renderer.domElement);
  const draw=renderer;
  controls=new OrbitControls(camera,draw.domElement);
  const orbit=controls;orbit.enablePan=false;orbit.enableDamping=false;
  orbit.addEventListener('change',()=>draw.render(scene,camera));
  let variant=variantSelect?.value==='wideview'?'wideview':'standard';
  let part='all',exploded=false,highlightHardware=false;
  const direction=new THREE.Vector3(.62,.38,1).normalize();
  const render=()=>draw.render(scene,camera);
  function visibleBounds(){
   const bounds=new THREE.Box3();
   for(const entry of entries)if(entry.group.visible)bounds.expandByObject(entry.group);
   if(hardware.visible)bounds.expandByObject(hardware);
   return bounds;
  }
  function fit(){
   const bounds=visibleBounds();const sphere=bounds.getBoundingSphere(new THREE.Sphere());
   if(!Number.isFinite(sphere.radius)||sphere.radius<=0)return;
   const halfV=THREE.MathUtils.degToRad(camera.fov/2);
   const halfH=Math.atan(Math.tan(halfV)*camera.aspect);
   const distance=sphere.radius/Math.sin(Math.min(halfV,halfH))*1.10;
   orbit.target.copy(sphere.center);
   orbit.minDistance=Math.max(.2,sphere.radius*.55);orbit.maxDistance=distance*3.5;
   camera.position.copy(sphere.center).addScaledVector(direction,distance);
   camera.near=Math.max(.015,distance/1500);camera.far=distance*12;camera.updateProjectionMatrix();
   orbit.update();render();
  }
  function apply(refit=true){
   let count=0;
   for(const {spec,group} of entries){
    const key=spec.id==='wideview'?'bezel':spec.id;
    group.visible=(!spec.variant||spec.variant===variant)&&(part==='all'||part===key);
    group.position.copy(exploded?vec(spec.explode):new THREE.Vector3());
    if(group.visible)count++;
   }
   hardware.visible=part==='all'||part==='hardware';
   for(const mesh of hardware.children)if(mesh instanceof THREE.Mesh&&mesh.material instanceof THREE.MeshStandardMaterial)mesh.material.emissive.setHex(highlightHardware?0x122c3e:0);
   viewer.dataset.cadVariant=variant;viewer.dataset.cadPart=part;viewer.dataset.cadMode=exploded?'exploded':'assembled';viewer.dataset.cadVisible=String(count);
   explodeButton?.setAttribute('aria-pressed',String(exploded));
   explodeButton?.classList.toggle('is-active',exploded);
   if(explodeButton)explodeButton.textContent=exploded?'Assembled view':'Explode view';
   const selection=entries.find(e=>e.group.visible&&(e.spec.id===part||(part==='bezel'&&e.spec.id==='wideview')));
   if(message)message.textContent=part==='hardware'?'Illustrative FNK0104N board and LCD envelope. Exact hardware is listed in the BOM.':part!=='all'?(selection?.spec.label??'Printed part')+' - original STL-derived preview.':(exploded?'Exploded enclosure':'Assembled enclosure')+' / '+(variant==='wideview'?'WideView bezel':'standard bezel')+' / '+count+' printed part groups. Drag to rotate; pinch or scroll to zoom.';
   if(refit)fit();else render();
  }
  function choose(value:string){
   part=value;highlightHardware=value==='hardware';
   if(partSelect)partSelect.value=value==='hardware'?'all':value;
   apply();
  }
  partSelect?.addEventListener('change',()=>choose(partSelect.value));
  variantSelect?.addEventListener('change',()=>{variant=variantSelect.value==='wideview'?'wideview':'standard';apply();});
  let down:{x:number;y:number}|null=null;
  draw.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});
  draw.domElement.addEventListener('pointerup',e=>{
   if(!down||Math.abs(e.clientX-down.x)+Math.abs(e.clientY-down.y)>8){down=null;return;}
   down=null;const rect=draw.domElement.getBoundingClientRect();
   const pos=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
   const ray=new THREE.Raycaster();ray.setFromCamera(pos,camera);
   const hit=ray.intersectObjects(clickable.filter(o=>o.parent?.visible),false)[0]?.object;
   if(hit?.userData.hardware){selectBom('freenove-fnk0104n','mesh');return;}
   if(hit?.userData.part)choose(hit.userData.part==='wideview'?'bezel':String(hit.userData.part));
  });
  const resize=()=>{const w=Math.max(1,viewer.clientWidth),h=Math.max(1,viewer.clientHeight);draw.setSize(w,h,false);camera.aspect=w/h;fit();};
  observer=new ResizeObserver(resize);observer.observe(viewer);
  draw.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();dispose();fail();});
  viewer.dataset.cadTriangles=String(triangles);
  viewer.dataset.cadReady='true';viewer.classList.add('is-ready');fallback?.setAttribute('hidden','');
  apply(false);resize();
  window.addEventListener('pagehide',dispose,{once:true});
  return {
   reset:()=>{part='all';exploded=false;highlightHardware=false;if(partSelect)partSelect.value='all';apply();},
   explode:()=>{part='all';highlightHardware=false;if(partSelect)partSelect.value='all';exploded=!exploded;apply();},
   selectHardware:()=>choose('hardware')
  };
 }catch(error){dispose();fail();throw error;}
}
