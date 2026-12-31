import fs from 'node:fs'
import assert from 'node:assert/strict'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import codec from 'draco3dgltf'
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await codec.createDecoderModule()})
let [ref,m]=await Promise.all(['Reese-motion-source.glb',process.argv[2] || 'Shaw.glb'].map(async f=>(await io.read(f)).getRoot()))
let catalog=r=>r.listAnimations().map(a=>[a.getName(),Math.max(...a.listSamplers().map(s=>s.getInput().getArray().at(-1))),a.getName()==='Walk'?null:a.listChannels().length])
assert.deepEqual(catalog(ref),catalog(m))
for(let a of m.listAccessors())assert(a.getArray().every(Number.isFinite))
let ps=m.listMeshes()[0].listPrimitives()
assert(ps.every(p=>p.listTargets().length===34))
console.log({triangles:ps.reduce((s,p)=>s+p.getIndices().getCount()/3,0),vertices:ps.reduce((s,p)=>s+p.getAttribute('POSITION').getCount(),0),joints:m.listSkins()[0].listJoints().length,clips:catalog(m).length,primitives:ps.length,materials:m.listMaterials().length,bytes:fs.statSync(process.argv[2] || 'Shaw.glb').size})
