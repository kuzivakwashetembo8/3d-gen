import {CLIPS} from '../../src/core/anim/clips'
import {Animator} from '../../src/core/anim/evaluate'
import {boneFrame,quatOf} from '../../src/core/rig/rig'
import {qconj,qmul,qrot} from '../../src/core/anim/quat'
import fs from 'node:fs'
const original={
 idle:'Idle_Loop',crouch:'Crouch_Idle_Loop',walk:'Walk_Loop',run:'Sprint_Loop',
 jump:'Jump_Start + Jump_Loop + Jump_Land',jump_start:'Jump_Start',jump_air:'Jump_Loop',jump_land:'Jump_Land',
 punch:'Punch_Cross',hit:'Hit_Chest',death_backward:'Death01',talk:'Idle_Talking_Loop',
 sit_down:'Sitting_Enter',sit_idle:'Sitting_Idle_Loop',stand_up:'Sitting_Exit',
 pistol_idle:'Pistol_Idle_Loop',pistol_aim:'Pistol_Aim_Neutral',pistol_fire:'Pistol_Shoot',
 sword_idle:'Sword_Idle',sword_slash:'Sword_Attack',drive_car:'Driving_Loop'
}
const bones=JSON.parse(fs.readFileSync('rig.json','utf8'))
for(const b of bones)b.rot=boneFrame(b.tail.map((x,i)=>x-b.head[i]))
const animator=new Animator({type:'game',bones} as any)
const parentInv=qconj([-Math.SQRT1_2,0,0,Math.SQRT1_2])
const clips=CLIPS.filter(c=>!(c.id in original)).map(c=>{
 const {times,frames}=animator.bake(c,30)
 const poses=frames.map(f=>{
  const world=[],target=[]
  const rot=bones.map((b,i)=>{
   world[i]=i?qmul(world[b.parent],f.rot[i]):f.rot[i]
   target[i]=qmul(qmul(world[i],qconj(quatOf(b.rot))),b.q)
   return qmul(i?qconj(target[b.parent]):parentInv,target[i])
  })
  return {rot,pos:qrot(parentInv,f.rootPos.get(0)!)}
 })
 return {name:c.id,loop:c.loop,times,poses}
})
console.log(clips.length,CLIPS.length)
fs.writeFileSync('motions.json',JSON.stringify({original,clips}))
