from look import *
buf=bytearray(data)
def add(a,typ):
 a=np.ascontiguousarray(a)
 assert np.isfinite(a).all()
 buf.extend(bytes(-len(buf)%4))
 v=dict(buffer=0,byteLength=a.nbytes,byteOffset=len(buf))
 j['bufferViews'].append(v);buf.extend(a.tobytes())
 ac=dict(bufferView=len(j['bufferViews'])-1,componentType=5126 if a.dtype==np.float32 else 5123,count=len(a),type=typ)
 if typ=='SCALAR' and a.dtype==np.float32:ac.update(min=[float(a.min())],max=[float(a.max())])
 j['accessors'].append(ac)
 return len(j['accessors'])-1
m=json.load(open('motions.json'))
manifest=dict(existing=m['original'],added=[])
for clip in m['clips']:
 name=clip['name'];manifest['added'].append(name)
 a=dict(name=name,channels=[],samplers=[],extras=dict(loop=clip['loop']))
 times=np.array(clip['times'],'f');assert (np.diff(times)>0).all()
 ti=add(times,'SCALAR')
 def track(node,path,x):
  if np.ptp(x,axis=0).max()<1e-6:
   if np.max(abs(x[0]-N[node].get(path,[0,0,0,1])))<1e-5:return
   inp=add(times[:1],'SCALAR');x=x[:1]
  else:inp=ti
  out=add(x,'VEC4' if path=='rotation' else 'VEC3')
  a['channels'].append(dict(sampler=len(a['samplers']),target=dict(node=node,path=path)))
  a['samplers'].append(dict(input=inp,output=out))
 track(63,'translation',np.array([f['pos'] for f in clip['poses']],'f'))
 q=np.array([f['rot'] for f in clip['poses']],'f')
 q/=np.linalg.norm(q,axis=2,keepdims=True)
 for k in range(1,len(q)):q[k,(q[k]*q[k-1]).sum(1)<0]*=-1
 for i,node in enumerate(J[1:]):track(node,'rotation',q[:,i])
 j['animations'].append(a)
json.dump(manifest,open('catalog.json','w'),indent=2)
j['materials']=[dict(name=n,pbrMetallicRoughness=dict(baseColorFactor=[c,c,c,1],roughnessFactor=r,metallicFactor=t),doubleSided=True) for n,c,r,t in [('Ceramic',.84,.32,.08),('Graphite',.012,.54,.19),('Obsidian',.004,.14,.42)]]
pr=[]
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def collar(p,ix):
 attrs=p['attributes']
 src={k:arr(v) for k,v in attrs.items()}
 pos=src['POSITION']
 _,ids=np.unique(pos.round(5),axis=0,return_inverse=True)
 ids=ids.ravel();edges=ids[ix]
 _,labels=connected_components(coo_matrix((np.ones(ix.size),(edges.ravel(),np.roll(edges,1,1).ravel())),shape=(ids.max()+1,)*2),directed=False)
 body=labels[ids]==labels[ids[pos[:,1].argmax()]]
 gap=pos[:,1]-1.454
 gap[~body]=-1
 out={k:list(v) for k,v in src.items()};cache={};tri=[[],[],[]]
 def edge(u,v):
  u,v=sorted([u,v])
  if (u,v) in cache:return cache[u,v]
  t=gap[u]/(gap[u]-gap[v]);w={}
  for i,f in [(u,1-t),(v,t)]:
   for joint,val in zip(src['JOINTS_0'][i],src['WEIGHTS_0'][i]):w[joint]=w.get(joint,0)+val*f
  joints=sorted(w,key=w.get,reverse=True)[:4];weights=np.array([w[k] for k in joints])
  for k,a in src.items():
   x=a[u]*(1-t)+a[v]*t
   if k=='NORMAL':x=x/np.linalg.norm(x)
   if k=='JOINTS_0':x=np.pad(joints,(0,4-len(joints)))
   if k=='WEIGHTS_0':x=np.pad(weights/weights.sum(),(0,4-len(weights)))
   out[k].append(x)
  cache[u,v]=len(out['POSITION'])-1
  return cache[u,v]
 for face in ix:
  if max(gap[face])<0:tri[0].extend(face);continue
  if min(gap[face])>=0:
   tri[2 if pos[face,1].mean()>1.57 else 1].extend(face);continue
  for side in [0,1]:
   poly=[]
   for u,v in zip(face,np.roll(face,-1)):
    if (gap[u]>=0)==side:poly.append(u)
    if (gap[u]>=0)!=(gap[v]>=0):poly.append(edge(u,v))
   for i in range(2,len(poly)):tri[side].extend([poly[0],poly[i-1],poly[i]])
 new={k:add(np.array(v,'H' if k=='JOINTS_0' else 'f'),j['accessors'][attrs[k]]['type']) for k,v in out.items()}
 for field in ['min','max']:j['accessors'][new['POSITION']][field]=j['accessors'][attrs['POSITION']][field]
 for k,indices in enumerate(tri):pr.append(dict(p,attributes=new,indices=add(np.array(indices,'H'),'SCALAR'),material=k))
for p in j['meshes'][0]['primitives']:
 if p['material']==0:collar(p,arr(p['indices']).reshape(-1,3))
 else:pr.append(p)
j['meshes'][0]['primitives']=pr
buf.extend(bytes(-len(buf)%4));j['buffers'][0]['byteLength']=len(buf)
s=json.dumps(j,separators=(',',':')).encode();s+=b' '*(-len(s)%4)
open('soldier.glb','wb').write(struct.pack('<4s4I',b'glTF',2,28+len(s)+len(buf),len(s),0x4E4F534A)+s+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
