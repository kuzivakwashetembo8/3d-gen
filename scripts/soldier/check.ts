import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AnimationMixer, BufferGeometry, LoopOnce, SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CLIPS } from '../../src/core/anim/clips';
import { FACE_SHAPE_NAMES } from '../../src/core/face';
import { readGlb } from './source';
import { buildRig } from './bind';

const dir = process.argv[2] ?? 'out/soldier';
const loader = new GLTFLoader();
async function load(filename: string) {
  const { bytes } = readGlb(join(dir, filename));
  return loader.parseAsync(Uint8Array.from(bytes).buffer, '');
}
const soldier = await load('SOLDIER_Ivory_Amber_Animated.glb');
const weapon = await load('SOLDIER_Weapon.glb');
const skinned: SkinnedMesh[] = [];
soldier.scene.traverse(node => { if (node instanceof SkinnedMesh) skinned.push(node); });
assert.ok(skinned.length > 0);
assert.ok(soldier.scene.getObjectByName('WeaponR'));
assert.ok(!weapon.animations.length);
assert.deepEqual(soldier.animations.map(clip => clip.name), CLIPS.map(clip => clip.name));
assert.deepEqual(JSON.parse(readFileSync(join(dir, 'clips.json'), 'utf8')),
  CLIPS.map(({ id, name, loop }) => ({ id, name, loop })));
const source = readGlb(new URL('../../public/SOLDIER_Ivory_Amber%20(optimized).glb', import.meta.url));
const sourceJson = JSON.parse(source.json);
const triangleCount = (asset: typeof soldier) => {
  let triangles = 0;
  asset.scene.traverse(node => {
    if ('geometry' in node && node.geometry instanceof BufferGeometry)
      triangles += (node.geometry.index?.count ?? node.geometry.getAttribute('position').count) / 3;
  });
  return triangles;
};
const originalTriangles = sourceJson.meshes.flatMap((m: { primitives: { indices: number }[] }) => m.primitives)
  .reduce((sum: number, primitive: { indices: number }) => sum + sourceJson.accessors[primitive.indices].count / 3, 0);
assert.equal(triangleCount(soldier) + triangleCount(weapon), originalTriangles);
const point = new Vector3();
for (const mesh of skinned) {
  assert.deepEqual(mesh.skeleton.bones.map(bone => bone.name), buildRig().bones.map(bone => bone.name));
  assert.deepEqual(Object.keys(mesh.morphTargetDictionary ?? {}), FACE_SHAPE_NAMES);
  const geometry = mesh.geometry;
  const weights = geometry.getAttribute('skinWeight');
  const indices = geometry.getAttribute('skinIndex');
  for (let i = 0; i < weights.count; i++) {
    let sum = 0;
    for (let j = 0; j < 4; j++) {
      const weight = weights.getComponent(i, j);
      assert.ok(weight >= 0 && weight <= 1);
      assert.ok(indices.getComponent(i, j) < mesh.skeleton.bones.length);
      sum += weight;
    }
    assert.ok(Math.abs(sum - 1) < 1e-5);
  }
  for (const target of geometry.morphAttributes.position ?? [])
    assert.ok(target.array.some(value => value !== 0), 'Empty facial shape');
  soldier.scene.updateMatrixWorld(true);
  const rest = geometry.getAttribute('position');
  for (let i = 0; i < rest.count; i += Math.max(1, Math.floor(rest.count / 128))) {
    mesh.getVertexPosition(i, point);
    assert.ok(point.distanceTo(new Vector3().fromBufferAttribute(rest, i)) < 1e-5, 'Bind pose deforms mesh');
  }
}
const mixer = new AnimationMixer(soldier.scene);
const hips = soldier.scene.getObjectByName('Hips')!;
const start = hips.matrixWorld.clone();
let movingClips = 0;
for (const [i, clip] of soldier.animations.entries()) {
  assert.ok(clip.validate(), clip.name + ': invalid tracks');
  assert.ok(Math.abs(clip.duration - CLIPS[i].duration) <= 1 / 30, clip.name + ': duration mismatch');
  assert.ok(clip.tracks.some(track => track.name.endsWith('.morphTargetInfluences')));
  const action = mixer.clipAction(clip).setLoop(LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  const initial = hips.matrixWorld.clone();
  let moves = false;
  for (const fraction of [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1]) {
    mixer.setTime(clip.duration * fraction);
    soldier.scene.updateMatrixWorld(true);
    if (!hips.matrixWorld.equals(initial)) moves = true;
    for (const mesh of skinned) {
      const count = mesh.geometry.getAttribute('position').count;
      for (let v = 0; v < count; v += Math.max(1, Math.floor(count / 48))) {
        mesh.getVertexPosition(v, point);
        assert.ok(Number.isFinite(point.lengthSq()) && point.lengthSq() < 100, clip.name + ': invalid deformation');
      }
    }
  }
  if (moves) movingClips++;
  mixer.stopAllAction();
  soldier.scene.updateMatrixWorld(true);
  assert.ok(hips.matrixWorld.equals(start), clip.name + ': failed to restore bind pose');
}
assert.equal(movingClips, CLIPS.length);
console.log(`Soldier GLB PASS: ${soldier.animations.length} clips, ${skinned[0].skeleton.bones.length} joints, ${FACE_SHAPE_NAMES.length} facial targets`);
