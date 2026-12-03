// Owner-supplied design archives. The existing private KV is shared with Microduck;
// isolated, versioned Freenove keys avoid altering any of its existing files.
export const freenoveFiles=[
  {
    "id": "v42-enclosure",
    "title": "V4.2 complete enclosure print package",
    "group": "Main enclosure",
    "description": "13 STL models, two editable OpenSCAD sources, assembly and slicing instructions, CAD validation and reference renders. Print the fit gauge first.",
    "filename": "FNK0104N_V4_2_accessible_controls_print_package.zip",
    "sizeBytes": 672912,
    "sha256": "bff1a01be6803cf1c2d3964af31acb43005adc330542ebeb1fc8d87e8e7567ce",
    "key": "freenove/v4.2/enclosure-bff1a01b.zip"
  },
  {
    "id": "v42-wideview",
    "title": "V4.2 optional WideView bezel",
    "group": "Optional upgrade",
    "description": "Alternative front bezel only: 79 x 52 mm near-display opening, editable SCAD sources and printing instructions. Not physically fit-tested.",
    "filename": "FNK0104N_V4_2_WideView_Bezel.zip",
    "sizeBytes": 70982,
    "sha256": "a0f7047fec34189ac86c5d6f4c5d53bf3a89c3ee5249ef57416dbbb557d46f71",
    "key": "freenove/v4.2/wideview-a0f7047f.zip"
  }
];
const PREFIX='/api/v1/community/projects/freenove-ai-voice-companion/';
const noStore={
 'cache-control':'private, no-store, max-age=0',
 'x-content-type-options':'nosniff',
 'x-robots-tag':'noindex, nofollow',
 'referrer-policy':'no-referrer',
 'content-security-policy':"default-src 'none'; sandbox"
};
export async function handleFreenoveDesignApi(req,env,sessionFn,json,err){
 const path=new URL(req.url).pathname;
 if(!path.startsWith(PREFIX))return null;
 if(req.method!=='GET')return err(405,'Only GET is allowed',{'allow':'GET'});
 if(!await sessionFn(req,env))return err(401,'Sign in to a MAKHEX maker account to download these designs');
 const relative=path.slice(PREFIX.length).replace(/\/$/,'');
 if(relative==='design-resources'){
  return json({project:'freenove-ai-voice-companion',access:'authenticated-maker-session',
   creator:'MAKHEX',note:'Original owner-supplied V4.2 mechanical prototype. Print the fit gauge first; assembly and WideView fit remain unverified. No separate redistribution or commercial manufacturing license is stated in the original archives.',
   entries:freenoveFiles.length,resources:freenoveFiles.map(({id,title,group,description,filename,sizeBytes,sha256})=>({id,title,group,description,filename,bytes:sizeBytes,sha256,downloadUrl:PREFIX+'design-downloads/'+id}))},200,noStore);
 }
 if(!relative.startsWith('design-downloads/'))return err(404,'Unknown member design resource');
 const id=relative.slice('design-downloads/'.length);
 const file=freenoveFiles.find(f=>f.id===id);
 if(!file)return err(404,'Unknown download');
 if(!env.MICRODUCK_FILES)return err(503,'Protected design storage is unavailable');
 const data=await env.MICRODUCK_FILES.get(file.key,{type:'arrayBuffer'});
 if(!(data instanceof ArrayBuffer)||data.byteLength!==file.sizeBytes)return err(503,'Design file temporarily unavailable');
 const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
 if(actual!==file.sha256)return err(503,'Design file failed integrity validation');
 return new Response(data,{headers:{...noStore,
  'content-type':'application/zip',
  'content-disposition':'attachment; filename="'+file.filename+'"',
  'x-makhex-file-sha256':file.sha256}});
}
