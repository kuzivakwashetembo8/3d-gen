import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {buildSmg} from './source/models/smg.js'
import {buildRifle} from './source/models/rifle.js'
import {p19} from './p19.js'
const finishes={
 steel_black:[0x282829,.50,.56],
 steel:[0x19191a,.58,.42],
 steel_bright:[0x161617,.57,.48],
 polymer:[0x202020,.82,.04],
 rubber:[0x121212,.91,0],
 cavity:[0x050505,.95,0]
}
const colors={alu:0x727D88,alu_fine:0xAAB4BE,steel:0x343D47,steel_bright:0xCBD1D6,steel_black:0x202832,steel_soot:0x171D23,polymer:0x252A30,rubber:0x101316,cavity:0x080B0E,brass:0xB78A48,copper:0xA85E3E,glass:0x182D3C,lens:0x29495A,optic:0x303B45,red:0xA92E2E,white:0xD8DDE0,black:0x111418,shell:0xe7ebef,amber:0xff9228}
export function weapon(id){
 const root=new T.Group(),parts={}
 root.name=id
 function add(key,geo){
  const g=geo.index?geo.toNonIndexed():geo
  for(const a of Object.keys(g.attributes))if(!['position','normal'].includes(a))g.deleteAttribute(a)
  ;(parts[key]??=[]).push(g)
 }
 if(id==='p19')p19(add)
 else if(id==='vesper')vesper(add)
 else{
  const model=({m4a1:buildRifle,mpx9:buildSmg})[id]()
  const map={magazine:'magSeat',charging:'chargeRest',bolt:'boltRest',trigger:'triggerPivot',selector:'selectorPivot',slide:'slideRest'}
  for(const [name,assembly] of Object.entries({body:model.body,...model.moving})){
   const {pos=[0,0,0],rot=[0,0,0]}=model.nodes[map[name]]||{}
   for(const [key,g] of assembly.build())add(key,g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot))).translate(...pos))
  }
 }
 for(const [key,geos] of Object.entries(parts)){
  const material=new T.MeshStandardMaterial({color:colors[key]??0x59636D,roughness:key==='shell'?.28:.45,metalness:/steel|alu/.test(key)?.48:.09,emissive:key==='amber'?0xff6200:0,emissiveIntensity:2})
  if(id==='p19'){
   const [color,roughness,metalness]=finishes[key]??finishes.steel
   material.color.setHex(color)
   material.roughness=roughness
   material.metalness=metalness
   material.envMapIntensity=.44
  }
  material.name=key
  root.add(new T.Mesh(mergeGeometries(geos),material))
 }
 return root
}
// Vesper. Split ceramic shroud, recessed light bars and an open stock.
function vesper(add){
 const box=(key,x,y,z,w,h,d,r=.005,angle=0)=>add(key,new RoundedBoxGeometry(w,h,d,2,r).rotateX(angle).translate(x,y,z))
 const band=(key,z,r,d)=>add(key,new T.CylinderGeometry(r,r,d,12).rotateX(Math.PI/2).translate(0,.076,z))
 box('rubber',0,-.017,.034,.037,.131,.052,.008,-.28)
 box('steel',0,.018,-.033,.019,.009,.078)
 box('black',0,.036,-.07,.035,.053,.015)
 box('black',0,.072,-.106,.061,.089,.4,.014)
 box('shell',0,.091,-.091,.073,.084,.289,.02)
 box('black',0,.132,-.081,.045,.014,.241)
 box('steel_black',0,.096,.167,.039,.042,.214,.009)
 box('shell',0,.114,.173,.055,.041,.209,.013)
 box('rubber',0,.066,.275,.057,.142,.042,.013,-.09)
 box('steel_black',0,.034,.206,.032,.023,.128,.006,-.42)
 box('black',0,.022,-.124,.043,.119,.071,.009,.17)
 box('shell',0,-.026,-.133,.05,.045,.077,.008,.17)
 box('rubber',0,.047,-.274,.049,.063,.139,.012)
 box('steel',0,.077,-.364,.045,.045,.25)
 for(const z of [-.27,-.37,-.485])band('steel_black',z,.042,.033)
 band('amber',-.472,.038,.01)
 band('black',-.508,.031,.03)
 band('amber',-.524,.021,.003)
 band('cavity',-.527,.016,.004)
 for(const side of [-1,1]){
  box('shell',side*.037,.096,-.362,.022,.063,.245,.01)
  box('black',side*.048,.099,-.375,.004,.022,.183)
  box('amber',side*.050,.099,-.371,.003,.007,.155)
  box('black',side*.036,.084,-.093,.006,.04,.184,.003)
  for(let i=0;i<5;i++)box('amber',side*.04,.084,-.042-i*.025,.004,.022,.009,.002,.35)
  box('steel_black',side*.024,.158,-.048,.009,.054,.037,.004,-.27)
  box('steel',side*.032,.112,.005,.011,.013,.013)
 }
 box('shell',0,.182,-.055,.056,.012,.041)
 box('amber',0,.151,-.048,.006,.013,.006)
}
