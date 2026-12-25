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
function fit(head=false){
 controls.target.set(0,head?1.55:.92,0)
 const d=head?1.24:Math.max(3.95,2.45/camera.aspect)
 camera.position.set(.34*d,controls.target.y+.055*d,.94*d);controls.update()
}
onresize=()=>{let {clientWidth:w,clientHeight:h}=$('main');renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();fit()}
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
const mixer=new T.AnimationMixer(model),select=$('select')
for(const [label,clips] of [['3D-gen',animations.slice(53)],['UAL',animations.slice(0,53)]]){
 const group=document.createElement('optgroup');group.label=label
 for(const c of clips)group.append(new Option(c.name.replaceAll('_',' '),c.name))
 select.append(group)
}
let action,playing=true
function play(name){
 const clip=animations.find(c=>c.name===name)||animations[17]
 mixer.stopAllAction();action=mixer.clipAction(clip).reset().play();select.value=clip.name;mixer.update(0)
 $('#status').textContent=(animations.indexOf(clip)<53?'UAL':'3D-GEN')+'   /   '+clip.duration.toFixed(2)+' S'
}
select.onchange=()=>play(select.value)
for(const el of document.querySelectorAll('[data-clip]'))el.onclick=()=>play(el.dataset.clip)
$('#pause').onclick=e=>{playing=!playing;e.target.textContent=playing?'Pause':'Play'}
$('#zoom').onclick=e=>{const head=e.target.textContent==='Head';fit(head);e.target.textContent=head?'Full body':'Head'}
play(location.hash.slice(1)||'Idle_Loop')
let last=performance.now()
renderer.setAnimationLoop(t=>{if(playing)mixer.update(Math.min(.08,(t-last)/1000));last=t;renderer.render(scene,camera)})
