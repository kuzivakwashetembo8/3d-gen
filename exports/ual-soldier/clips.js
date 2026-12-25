import * as T from 'three'
import {mount} from './mount.js'
// Bake the world-space accessory into the same scene as the character.
// The wrist adjustment only affects the armed copy of each motion.
export function armedClips(model,animations,mixer,pistol){
 const solve=mount(model,animations,mixer)
 const prop=new T.Group(),hand=model.getObjectByName('hand_r')
 prop.name=pistol?'p19':'rifle'
 const clips=animations.filter(c=>c.name.startsWith(pistol?'Pistol_':'rifle_')).map(c=>{
  mixer.stopAllAction()
  const action=mixer.clipAction(c).setLoop(T.LoopOnce,1).play()
  action.clampWhenFinished=true
  const steps=Math.ceil(c.duration*30),times=[],positions=[],rotations=[],wrist=[]
  for(let i=0;i<=steps;i++){
   action.time=c.duration*i/steps
   times.push(action.time)
   mixer.update(0)
   const saved=hand.quaternion.clone()
   solve(prop,c.name)
   positions.push(...prop.position.toArray())
   rotations.push(...prop.quaternion.toArray())
   wrist.push(...hand.quaternion.toArray())
   hand.quaternion.copy(saved)
  }
  const tracks=c.tracks.filter(t=>t.name!=='hand_r.quaternion')
  tracks.push(new T.QuaternionKeyframeTrack('hand_r.quaternion',times,wrist),
    new T.VectorKeyframeTrack('WeaponMount.position',times,positions),
    new T.QuaternionKeyframeTrack('WeaponMount.quaternion',times,rotations))
  return new T.AnimationClip(c.name,c.duration,tracks)
 })
 mixer.stopAllAction()
 return clips
}
