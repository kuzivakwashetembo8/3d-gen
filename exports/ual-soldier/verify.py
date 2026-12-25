from look import *
import look
raw=open('soldier.glb','rb').read()
size=struct.unpack_from('<I',raw,12)[0]
d=json.loads(raw[20:20+size]);look.j=d;look.data=raw[28+size:]
assert look.data[:len(data)]==data and j['animations']==d['animations'][:53] and j['nodes']==d['nodes']
assert len(set(a['name'] for a in d['animations']))==102
for a in d['animations']:
 for c in a['channels']:
  s=a['samplers'][c['sampler']];t=arr(s['input']);v=arr(s['output'])
  assert len(t)==len(v) and np.isfinite(v).all() and np.all(np.diff(t.ravel())>0)
  if v.shape[1]==4:assert max(abs(np.linalg.norm(v,axis=1)-1))<.001
for p in d['meshes'][0]['primitives']:
 w=arr(p['attributes']['WEIGHTS_0']);assert arr(p['indices']).max()<len(w)
 print(len(w),abs(w.sum(1)-1).max())
print('verified',len(d['animations']),sum(len(arr(p['indices']))//3 for p in d['meshes'][0]['primitives']))
