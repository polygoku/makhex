
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import json,re,struct,sys,math
# Reproducible display mesh generation. The originals remain private.
src=Path(sys.argv[1])
dst=Path(sys.argv[2])
main=src/'FNK0104N_V4_2_accessible_controls_print_package.zip'
wide=src/'FNK0104N_V4_2_WideView_Bezel.zip'
expected={main:'bff1a01be6803cf1c2d3964af31acb43005adc330542ebeb1fc8d87e8e7567ce',wide:'a0f7047fec34189ac86c5d6f4c5d53bf3a89c3ee5249ef57416dbbb557d46f71'}
for p,h in expected.items():assert sha256(p.read_bytes()).hexdigest()==h,p
# Convert SCAD assembly coordinates to an upright portrait view (Y-high side is right).
# All public positions are normalized and snapped to a 0.5-mm grid, not fabrication data.
def project(x,y,z):return ((y-30.9)/20,(52.4-x)/20,(z-18)/20)
def direction(x,y,z):return (round(y/20,5),round(-x/20,5),round(z/20,5))
def triangles(b):
 if len(b)>=84 and len(b)==84+50*struct.unpack_from('<I',b,80)[0]:
  return [struct.unpack_from('<3f',b,84+50*i+12+j*12) for i in range(struct.unpack_from('<I',b,80)[0]) for j in range(3)]
 return [tuple(map(float,t)) for t in re.findall(rb'vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)',b)]
parts=[]
with ZipFile(main) as a,ZipFile(wide) as b:
 def mesh(id,label,file,color,transform,offset,archive=a,mirror=False,variant=None,copyOffsets=None):
  pref='FNK0104N_V4_2/' if archive is a else 'FNK0104N_V4_2_WideView/'
  raw=archive.read(pref+file)
  vv=triangles(raw);assert len(vv)%3==0 and vv,file
  verts=[];faces=[];index={};seen=set()
  for i in range(0,len(vv),3):
   tri=[]
   for v in vv[i:i+3]:
    p=transform(*v)
    # Cluster nearby vertices; coarsen tiny features for a viewing-only mesh.
    q=tuple(round(x*2)/2 for x in p)
    if q not in index:
     index[q]=len(verts)//3;verts.extend(round(c,5) for c in project(*q))
    tri.append(index[q])
   if len(set(tri))<3:continue
   if mirror:tri[1],tri[2]=tri[2],tri[1]
   key=tuple(sorted(tri))
   if key in seen:continue
   seen.add(key);faces.extend(tri)
  assert len(faces)>=18,file
  item=dict(id=id,label=label,color=color,source=file,sourceSha256=sha256(raw).hexdigest(),sourceTriangles=len(vv)//3,positions=verts,indices=faces,explode=direction(*offset))
  if variant:item['variant']=variant
  if copyOffsets:item['copies']=[direction(*v) for v in copyOffsets]
  parts.append(item)
  print(id, 'source triangles',len(vv)//3,'preview triangles',len(faces)//3)
 mesh('shell','V4.2 tapered shell','fnk0104n_shell_v4_2.stl','#526976',lambda x,y,z:(x,y,z),(0,0,0))
 mesh('bezel','Original front bezel','fnk0104n_bezel_v3_UNCHANGED.stl','#26313c',lambda x,y,z:(x-1.85,y-1.85,39.85-z),(0,0,28),mirror=True,variant='standard')
 mesh('wideview','Optional WideView front bezel','fnk0104n_bezel_wideview_v4_2.stl','#26313c',lambda x,y,z:(x-1.85,y-1.85,39.85-z),(0,0,28),archive=b,mirror=True,variant='wideview')
 mesh('rear','Rear service cover','fnk0104n_rear_cover_v4_2.stl','#a9b7bf',lambda x,y,z:(x,y,z-2.8),(0,0,-28))
 mesh('power','Rocker-switch mounting plate','fnk0104n_power_side_rocker_v4_2.stl','#d87a37',lambda x,y,z:(x+25,67.8-z,15+y),(0,22,0))
 mesh('buttons','BOOT / RESET pushrods','fnk0104n_button_rod_mid_v4_2.stl','#49b8ab',lambda x,y,z:(x+10.4,y+17.7,z-5.65),(0,0,-28),copyOffsets=[(0,29.7,0)])
 mesh('keepers','Captive button keepers','fnk0104n_button_keeper_v4_2.stl','#e2bd59',lambda x,y,z:(x+10.4,y+17.7,z+14.2),(0,0,-28),copyOffsets=[(0,29.7,0)])
 mesh('feet','Four rear feet','fnk0104n_rear_foot_v4_2.stl','#34404b',lambda x,y,z:(x+20,y+1.5,z-7),(0,0,-32),copyOffsets=[(0,58.7,0),(71,0,0),(71,58.7,0)])
 mesh('tray','V3 speaker tray','fnk0104n_speaker_tray_v3_UNCHANGED.stl','#7c8b94',lambda x,y,z:(x+57,y+17,z),(0,0,-11))
data=dict(version=1,project='freenove-ai-voice-companion',source='FNK0104N V4.2 owner archives',purpose='Display-only, normalized and reduced mesh; original printable files require member access.',quantizationMm=0.5,archiveSha256=[expected[main],expected[wide]],parts=parts)
dst.parent.mkdir(parents=True,exist_ok=True);dst.write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
print('Generated',dst,'bytes',dst.stat().st_size,'sha256',sha256(dst.read_bytes()).hexdigest())
