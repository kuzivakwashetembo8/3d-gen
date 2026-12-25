import * as T from 'three'
const V=T.Vector3,Q=T.Quaternion
export function mount(model,animations,mixer){
 const bone=n=>model.getObjectByName(n)
 const hand=bone('hand_r'),pos=n=>bone(n).getWorldPosition(new V())
 const sample=name=>{
  mixer.stopAllAction();mixer.clipAction(animations.find(c=>c.name===name)).play()
  mixer.update(0);model.updateMatrixWorld(true)
  return hand.getWorldQuaternion(new Q()).invert()
 }
 const pistolRotation=sample('Pistol_Aim_Neutral').multiply(new Q().setFromAxisAngle(new V(0,1,0),Math.PI))
 const pistolGrip=hand.worldToLocal(pos('middle_01_r').lerp(pos('middle_03_r'),.45).add(new V(0,.015,-.01)))
 const rifleRotation=sample('rifle_aim').multiply(new Q().setFromAxisAngle(new V(0,1,0),Math.PI))
 const axis=new V(1,0,0).applyQuaternion(hand.getWorldQuaternion(new Q()).invert())
 const lift=new Q().setFromAxisAngle(axis,-.69)
 const grip=hand.worldToLocal(pos('middle_01_r').lerp(pos('middle_03_r'),.48).add(new V(0,.006,-.012)))
 mixer.stopAllAction()
 return function solve(gun,clip){
  model.updateMatrixWorld(true)
  const pistol=gun.name==='p19'
  if(!pistol){
   hand.quaternion.multiply(lift)
   hand.updateWorldMatrix(true,true)
  }
  gun.position.copy(hand.localToWorld((pistol?pistolGrip:grip).clone()))
  const q=hand.getWorldQuaternion(new Q()).multiply(pistol?pistolRotation:lift.clone().invert().multiply(rifleRotation))
  if(!pistol && clip!=='rifle_reload'){
   const target=pos('middle_01_l').lerp(pos('middle_03_l'),.55)
   const dir=target.sub(gun.position)
   dir.y-=.077
   dir.x-=.021
   const z=dir.normalize().negate()
   const x=new V(0,1,0).cross(z).normalize()
   q.setFromRotationMatrix(new T.Matrix4().makeBasis(x,new V().crossVectors(z,x),z))
  }
  gun.quaternion.copy(q)
  gun.position.sub(new V(0,-.012,pistol?.02:.034).applyQuaternion(q))
 }
}
