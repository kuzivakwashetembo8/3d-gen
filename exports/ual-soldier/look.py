import numpy as np,json,struct
from scipy.spatial.transform import Rotation as R
b=open("ual.glb","rb").read();l=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+l]);data=b[28+l:]
def arr(i):
 a=j["accessors"][i];v=j['bufferViews'][a['bufferView']]
 return np.frombuffer(data,{5126:'f',5123:'H',5121:'B',5125:'I'}[a['componentType']],a['count']*dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)[a['type']],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
N=j['nodes'];J=j['skins'][0]['joints'];P={c:i for i,n in enumerate(N) for c in n.get('children',[])}
def mat(i):
 n=N[i];m=np.eye(4);m[:3,:3]=R.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()*n.get('scale',[1]*3);m[:3,3]=n.get('translation',[0]*3)
 return mat(P[i])@m if i in P else m
if __name__=='__main__':
 for i,n in enumerate(N):
  if i not in J or J.index(i)<11 or 'foot' in n['name']:print(i,n['name'],mat(i)[:3,3].round(3),n.get('scale'),P.get(i))
 for i in [0,7]:print(arr(i).min(0),arr(i).max(0))
def game(n):
 names=dict(pelvis='Hips',spine_01='Spine',spine_02='Spine1',spine_03='Spine2',neck_01='Neck',Head='Head')
 if n in names:return names[n]
 k,s=n.rsplit('_',1);prefix='Left' if s=='l' else 'Right'
 part=dict(upperarm='Arm',lowerarm='ForeArm',clavicle='Shoulder',hand='Hand',thigh='UpLeg',calf='Leg',foot='Foot',ball='ToeBase')
 if k in part:return prefix+part[k]
 if 'leaf' in k:return n
 return prefix+'Hand'+k.split('_')[0].title()+k[-1]
def rig():
 bones=[]
 for i in J[1:]:
  n=N[i];p=mat(i)[:3,3];name=game(n['name'])
  children=n.get('children',[])
  if name.endswith('Hand'):children=[k for k in children if 'middle' in N[k]['name']]
  t=mat(children[0])[:3,3] if children else p+[0,.01,0]
  if name=='Head':t=p+[0,.25,0]
  if name=='Spine2':t=mat(1)[:3,3]
  bones.append(dict(name=name,parent=J.index(P[i])-1,head=p.tolist(),tail=t.tolist(),q=R.from_matrix(mat(i)[:3,:3]).as_quat().tolist()))
 json.dump(bones,open('rig.json','w'))
if __name__=='__main__':rig()
