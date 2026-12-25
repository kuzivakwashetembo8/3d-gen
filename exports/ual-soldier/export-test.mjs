import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {weapon} from './models.js'
import {armedClips} from './clips.js'
import fs from 'node:fs'
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const loader=new GLTFLoader(),{scene:model,animations}=await loader.parseAsync(fs.readFileSync('soldier.glb').buffer,'')
const mixer=new T.AnimationMixer(model),socket=new T.Group();socket.name='WeaponMount';model.add(socket)
for(const id of ['vesper','p19','mpx9','m4a1']){
 const clips=armedClips(model,animations,mixer,id==='p19')
 socket.clear();socket.add(weapon(id))
 const ab=await new GLTFExporter().parseAsync(model,{binary:true,animations:clips,trs:true})
 fs.writeFileSync('soldier-'+id+'.glb',Buffer.from(ab))
 const test=await loader.parseAsync(ab,'')
 const m=new T.AnimationMixer(test.scene)
 for(const clip of test.animations){
  m.stopAllAction();m.clipAction(clip).play()
  for(let i=0;i<18;i++){
   m.update(clip.duration/19);test.scene.updateMatrixWorld(true)
   const at=n=>test.scene.getObjectByName(n).getWorldPosition(new T.Vector3())
   const d=at('WeaponMount').distanceTo(at('hand_r'))
   if(!(d<.155&&d>.01))throw Error(id+clip.name+d)
  }
 }
 console.log(id,ab.byteLength,clips.length)
}
