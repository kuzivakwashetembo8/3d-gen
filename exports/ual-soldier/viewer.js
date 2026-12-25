import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const $=s=>document.querySelector(s), scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,50)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
$('main').append(renderer.domElement)
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.toneMapping=T.ACESFilmicToneMapping
const controls=new OrbitControls(camera,renderer.domElement)
onresize=()=>{let {clientWidth:w,clientHeight:h}=$('main');renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();if(typeof viewReady!=="undefined"&&viewReady)frame()}
onresize()
scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture
scene.environmentIntensity=.65
for(const [x,y,z,p] of [[4,6,4,2],[-3,3,-4,3],[-3,1,2,.6]]){
 const l=new T.DirectionalLight(0xffffff,p);l.position.set(x,y,z);scene.add(l)
}
const plane=new T.Mesh(new T.CircleGeometry(1.06,96),new T.MeshStandardMaterial({color:0x12161c,roughness:1,envMapIntensity:.06}))
plane.rotation.x=-Math.PI/2;plane.position.y=-.014;scene.add(plane)
const ring=new T.Mesh(new T.RingGeometry(1.04,1.045,96),new T.MeshBasicMaterial({color:0x63717b}))
ring.rotation.x=-Math.PI/2;ring.position.y=-.01;scene.add(ring)
const {scene:model,animations}=await new GLTFLoader().loadAsync('soldier.glb',e=>$('#status').textContent=Math.round(e.loaded/1e4)/100+' MB')
scene.add(model)
var viewReady=true
import {weapon} from './models.js'
import {armedClips} from './clips.js'
const mixer=new T.AnimationMixer(model),select=$('#motions'),families={rifle:armedClips(model,animations,mixer,false),p19:armedClips(model,animations,mixer,true)}
const socket=new T.Group();socket.name='WeaponMount';model.add(socket)
const cache={}, cameraPresets=['Full body','Grip','Head']
let list,gun,action,playing=true,view=1
function frame(){
 const h=view===2,close=view===1
 controls.target.set(0,h?1.54:close?1.27:.92,h?0:close?.28:0)
 const d=h?1.26:close?Math.max(2.13,2.27/camera.aspect):Math.max(3.99,2.5/camera.aspect)
 camera.position.set((close?-.91:-.58)*d,controls.target.y+.09*d,controls.target.z+(close?.415:.815)*d)
 controls.update()
 $('#zoom').textContent=cameraPresets[(view+1)%3]
}
function play(name){
 const clip=list.find(c=>c.name===name)||animations[17]
 mixer.stopAllAction();action=mixer.clipAction(clip).reset().setLoop(T.LoopRepeat,Infinity).play();select.value=clip.name;mixer.update(0)

 $('#status').textContent=(animations.findIndex(c=>c.name===clip.name)<53?'UAL':'3D-GEN')+' / '+clip.duration.toFixed(2)+' S'
 if(view===1){const y=name.includes('crouch')?.98:1.27;camera.position.y+=y-controls.target.y;controls.target.y=y;controls.update()}
}
function equip(id){
 if(gun)socket.remove(gun)
 gun=id==='none'?null:cache[id]??=weapon(id)
 if(gun)socket.add(gun)
 $('#save').href=gun?'soldier-'+id+'.glb':'soldier.glb'
 for(const el of document.querySelectorAll('[data-gun]'))el.setAttribute('aria-pressed',String(el.dataset.gun===id))
 select.replaceChildren()
 list=!gun?animations:families[id==='p19'?'p19':'rifle']
 for(const c of list)select.append(new Option(c.name.replace(/^(rifle_|Pistol_)/,'').replaceAll('_',' '),c.name))
 const quick=id==='none'?{Idle:'Idle_Loop',Walk:'Walk_Loop',Hover:'flyIdle',Fly:'fly'}:id==='p19'?{Ready:'Pistol_Idle_Loop',Aim:'Pistol_Aim_Neutral',Fire:'Pistol_Shoot',Reload:'Pistol_Reload'}:{Ready:'rifle_idle',Aim:'rifle_aim',Fire:'rifle_fire_auto',Walk:'rifle_walk'}
 $('#quick').replaceChildren()
 for(const [title,clip] of Object.entries(quick)){
  const button=document.createElement('button')
  button.textContent=title;button.onclick=()=>play(clip);$('#quick').append(button)
 }
 view=gun?1:0;frame();play(quick.Walk&&gun?quick.Walk:quick.Ready||quick.Idle)
}
select.onchange=()=>play(select.value)
for(const el of document.querySelectorAll('[data-gun]'))el.onclick=()=>equip(el.dataset.gun)
$('#pause').onclick=e=>{playing=!playing;e.target.textContent=playing?'Pause':'Play'}
$('#zoom').onclick=()=>{view=(view+1)%3;frame()}
const hash=location.hash.slice(1)
equip(['m4a1','mpx9','p19','vesper','none'].includes(hash)?hash:hash?'none':'vesper')
if(animations.some(c=>c.name===hash))play(hash)
let last=performance.now()
renderer.setAnimationLoop(t=>{
 if(playing)mixer.update(Math.min(.09,(t-last)/1000))

 last=t;renderer.render(scene,camera)
})
