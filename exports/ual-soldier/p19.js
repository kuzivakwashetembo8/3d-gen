import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Decorative game prop traced in the supplied reference image's pixel space.
// Preserve the P-19 hand mount. All details are static exterior surfaces.
export function p19(add){
 const unit=.0004
 function shape(mat,outline,width,bevel=1,x=0,holes=[]){
  const points=a=>a.map(([u,v])=>new T.Vector2(u-340,186-v))
  const s=new T.Shape(points(outline))
  s.holes=holes.map(a=>new T.Path(points(a)))
  const g=new T.ExtrudeGeometry(s,{depth:width,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3})
  g.translate(0,0,-width/2).rotateY(-Math.PI/2).translate(x,0,0).scale(unit,unit,unit)
  add(mat,g)
 }
 function block(mat,x,u,v,w,h,d,r=1,tilt=0){
  const g=new RoundedBoxGeometry(w,h,d,1,r)
  g.rotateX(tilt).translate(x,186-v,u-340).scale(unit,unit,unit)
  add(mat,g)
 }
 block('steel_black',0,240,123,64,61,453,5)
 block('steel',0,14,126,42,32,10,4)
 shape('steel',[[23,94],[30,85],[39,85],[44,94]],10)
 shape('steel',[[423,94],[428,82],[439,82],[444,94]],46)
 shape('polymer',[[16,155],[464,155],[470,161],[470,166],[452,170],[439,181],[433,194],[435,216],[447,262],[458,289],[461,299],[462,315],[490,390],[373,400],[363,373],[350,350],[340,324],[336,307],[322,284],[303,234],[294,209],[277,197],[148,192],[21,188]],57,3)
 shape('polymer',[[157,188],[315,193],[334,263],[293,268],[158,266],[157,257],[164,233],[165,211]],29,1.5,0,[[[174,253],[183,256],[277,257],[296,250],[301,238],[295,212],[286,202],[266,197],[194,195],[182,201],[177,215]]])
 shape('steel',[[235,191],[258,193],[253,215],[244,232],[225,249],[217,247],[228,231],[235,215]],17,1.2)
 block('rubber',0,85,183,54,10,140,2)
 shape('rubber',[[354,401],[479,389],[486,406],[361,420]],65,2)
 for(const side of [-1,1]){
  for(let i=0;i<7;i++)block('steel',side*32,358+i*13,125,2,54,6,.8)
  shape('rubber',[[353,236],[397,234],[408,243],[458,371],[452,383],[393,388],[385,381],[340,254]],3,2,side*32)
  for(let row=0;row<19;row++)for(let col=0;col<7;col++){
   const u=353+col*7+row*2.5+row%2*2
   const v=246+row*7
   add('polymer',new T.PlaneGeometry(2,2).rotateY(side*Math.PI/2).translate(side*35,186-v,u-340).scale(unit,unit,unit))
  }
  for(let i=0;i<10;i++)block('rubber',side*30,439+i*3,303+i*8,3,3,10,.7,.12)
  block('steel',side*31,324,169,5,10,37,2)
  block('steel',side*31,205,171,4,18,7,1,.38)
  block('rubber',side*31,321,227,5,17,14,2,.3)
  for(const [u,v,r] of [[242,180,6],[256,164,4],[397,172,4]]){
   add('steel',new T.CylinderGeometry(r,r,4,16).rotateZ(Math.PI/2).translate(side*31,186-v,u-340).scale(unit,unit,unit))
  }
 }
}
