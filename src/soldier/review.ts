import {
  ACESFilmicToneMapping, AnimationAction, AnimationMixer, Clock, Color, DirectionalLight, GridHelper,
  HemisphereLight, LoopOnce, LoopRepeat, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const view = document.querySelector<HTMLElement>('#view')!;
const select = document.querySelector<HTMLSelectElement>('#clip')!;
const play = document.querySelector<HTMLButtonElement>('#play')!;
const time = document.querySelector<HTMLInputElement>('#time')!;
const weaponToggle = document.querySelector<HTMLInputElement>('#weapon')!;
const status = document.querySelector<HTMLOutputElement>('#status')!;

async function review() {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  view.append(renderer.domElement);
  const scene = new Scene();
  scene.background = new Color('#303844');
  const camera = new PerspectiveCamera(35, 1, 0.01, 100);
  camera.position.set(2.6, 1.55, 3.7);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.92, 0);
  controls.enableDamping = true;
  const floor = new GridHelper(10, 20, '#657284', '#414c5b');
  floor.position.y = -0.006;
  scene.add(floor, new HemisphereLight('#fcf1db', '#75869a', 2.3));
  const key = new DirectionalLight('#fff3dc', 2.5);
  key.position.set(-2, 4, 3);
  const rim = new DirectionalLight('#b8d6ff', 1.7);
  rim.position.set(3, 2, -4);
  scene.add(key, rim);
  new ResizeObserver(() => {
    const { width, height } = view.getBoundingClientRect();
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }).observe(view);

  const loader = new GLTFLoader();
  const [soldier, prop, catalog] = await Promise.all([
    loader.loadAsync('./SOLDIER_Ivory_Amber_Animated.glb'),
    loader.loadAsync('./SOLDIER_Weapon.glb'),
    fetch('./clips.json').then(async response => {
      if (!response.ok) throw new Error('Clip catalog unavailable');
      return await response.json() as { id: string; name: string; loop: boolean }[];
    }),
  ]);
  if (catalog.length !== soldier.animations.length ||
      soldier.animations.some((clip, i) => catalog[i].name !== clip.name))
    throw new Error('Clip catalog does not match the animated asset');
  scene.add(soldier.scene);
  const socket = soldier.scene.getObjectByName('WeaponR');
  if (!socket) throw new Error('Weapon socket is missing');
  socket.add(prop.scene);
  weaponToggle.onchange = () => { prop.scene.visible = weaponToggle.checked; };
  prop.scene.visible = weaponToggle.checked;
  select.replaceChildren(...soldier.animations.map((clip, i) => new Option(clip.name, String(i))));
  const mixer = new AnimationMixer(soldier.scene);
  let action: AnimationAction | undefined;
  function selectClip() {
    action?.stop();
    const index = Number(select.value);
    const clip = soldier.animations[index];
    const loop = catalog[index].loop;
    action = mixer.clipAction(clip).reset().setLoop(loop ? LoopRepeat : LoopOnce, loop ? Infinity : 1);
    action.clampWhenFinished = true;
    action.play();
    time.max = String(clip.duration);
    time.value = '0';
    play.textContent = 'Pause';
  }
  select.onchange = selectClip;
  play.onclick = () => {
    if (!action) return;
    if (action.time >= action.getClip().duration) action.reset().play();
    else action.paused = !action.paused;
    play.textContent = action.paused ? 'Play' : 'Pause';
  };
  time.oninput = () => {
    if (!action) return;
    action.time = Number(time.value);
    action.paused = true;
    mixer.update(0);
    play.textContent = 'Play';
  };
  selectClip();
  select.disabled = play.disabled = time.disabled = weaponToggle.disabled = false;
  status.value = `${soldier.animations.length} clips`;
  mixer.addEventListener('finished', () => { play.textContent = 'Replay'; });
  const clock = new Clock();
  renderer.setAnimationLoop(() => {
    mixer.update(Math.min(clock.getDelta(), 0.05));
    if (action) time.value = String(action.time);
    controls.update();
    renderer.render(scene, camera);
  });
}

review().catch(error => { status.value = 'Could not load the review: ' + error.message; });
