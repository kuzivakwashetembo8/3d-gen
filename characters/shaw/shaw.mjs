import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {prune,dedup,resample,textureCompress,draco,sparse,weld,simplify} from '@gltf-transform/functions'
import sharp from 'sharp'
import codec from 'draco3dgltf'
import {MeshoptSimplifier} from 'meshoptimizer'
await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.encoder':await codec.createEncoderModule(),'draco3d.decoder':await codec.createDecoderModule()})
import {Quaternion} from 'three'
let d=await io.read('base.glb'),r=d.getRoot(),ref=(await io.read('Reese-motion-source.glb')).getRoot()
let nodes=r.listNodes(),bones=ref.listSkins()[0].listJoints()
if(!bones.every((b,i)=>b.getName()===r.listSkins()[0].listJoints()[i].getName()))throw Error('Rig mismatch')
let scale=nodes.find(n=>n.getName()==='Hips').getTranslation()[1]/bones.find(n=>n.getName()==='Hips').getTranslation()[1]
for(let a of r.listAnimations()){
 let source=ref.listAnimations().find(s=>s.getName()===a.getName())
 for(let c of a.listChannels()){
 let p=c.getTargetPath(),n=c.getTargetNode(),s=c.getSampler()
 let src=source.listChannels().find(k=>k.getTargetPath()===p&&(p==='weights'||k.getTargetNode().getName()===n.getName()))
 if(!src){c.dispose();s.dispose();continue}
 let t=src.getSampler(),o=src.getTargetNode(),data=t.getOutput().getArray().slice()
 if(p==='rotation'){
 let delta=new Quaternion().fromArray(n.getRotation()).multiply(new Quaternion().fromArray(o.getRotation()).invert())
 for(let i=0;i<data.length;i+=4)new Quaternion().fromArray(data,i).premultiply(delta).normalize().toArray(data,i)
 }else if(p==='translation')data=data.map((x,i)=>n.getTranslation()[i%3]+scale*(x-o.getTranslation()[i%3]))
 s.setInput(s.getInput().clone().setArray(t.getInput().getArray().slice()));s.setOutput(s.getOutput().clone().setArray(data))
 }}
const editable=process.argv.includes('--editable')
await d.transform(prune({keepLeaves:true}),dedup(),weld())
if(!editable) await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:.54,error:.001}))
let mesh=r.listMeshes()[0]
for(let p of mesh.listPrimitives()){
let m=p.getMaterial(),name=m.getName(),pos=p.getAttribute('POSITION').getArray()
if(name==='Skin'){
let colors=new Uint8Array(pos.length)
for(let i=0;i<pos.length;i+=3){
let x=Math.abs(pos[i]),y=pos[i+1],z=pos[i+2],leg=y<.72&&x<.27,glove=x>.26&&y<1.12
let k=.12+.06*Math.cos((y-.31)*10)
colors.set(leg?[255*k,234*k,253*k]:glove?[4,5,7]:[223,187,169],i)}
p.setAttribute('COLOR_0',d.createAccessor().setType('VEC3').setArray(colors).setNormalized(true).setBuffer(r.listBuffers()[0]))
}
if(name==='Outfit'){
m.setName('Midnight tuxedo').setNormalTexture(null).setMetallicFactor(0).setRoughnessFactor(.65)
let joints=p.getAttribute('JOINTS_0'),weights=p.getAttribute('WEIGHTS_0')
let indices=['LeftUpLeg','RightUpLeg','Hips','Spine'].map(b=>bones.findIndex(n=>n.getName()===b))
for(let i=0;i<pos.length/3;i++){
let [x,y,z]=pos.slice(i*3,i*3+3)
if(y>=.86)continue
let f=Math.max(0,Math.min(1,.5+x/.19)),k=Math.min(1,(.86-y)/.14)
f=f*f*(3-2*f)
joints.setElement(i,indices);weights.setElement(i,[k*f,k*(1-f),1-k,0])
}
let uv=p.getAttribute('TEXCOORD_0').getArray()
for(let i=0;i<pos.length/3;i++){
let [x,y,z]=pos.slice(3*i,3*i+3);uv[2*i]=.5+x;uv[2*i+1]=z>.055&&Math.abs(x)<.21?1.43-y:.93}
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="#20212a"/><path fill="#ede9e2" d="M454 125H546L500 252Z"/><g fill="#393945" stroke="#11121a" stroke-width="2">'
for(let sign of [1,-1])svg+='<path transform="translate(500 0) scale('+sign+' 1)" d="M52 44L105 103L78 111L99 125L0 277L48 90Z"/>'
for(let y of [287,342,397])svg+='<circle cx="500" cy="'+y+'" r="8" fill="#101018"/><circle cx="498" cy="'+(y-2)+'" r="2" fill="#8e8885" stroke="none"/>'
svg+='</g><path fill="#14141c" d="M465 124H535V134H465Z"/></svg>'
m.getBaseColorTexture().setImage(await sharp(Buffer.from(svg)).png().toBuffer()).setMimeType('image/png')
}
if(name.startsWith('Heel'))m.setNormalTexture(null).setBaseColorTexture(null).setBaseColorFactor([.009,.009,.013,1]).setRoughnessFactor(.29)
if(name==='Eyebrows')m.setAlphaCutoff(.12).setBaseColorFactor([.06,.035,.03,1])
if(name==='Hair')m.setBaseColorFactor([.16,.1,.09,1])
}
if(editable){
 await d.transform(prune({keepLeaves:true}),dedup(),sparse())
 await io.write('Shaw-editable.glb',d)
}else{
await d.transform(prune({keepLeaves:true}),textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:84}),dedup(),sparse(),draco({quantizePosition:15,quantizeNormal:10,quantizeTexcoord:13}))
await io.write('Shaw.glb',d)
}
