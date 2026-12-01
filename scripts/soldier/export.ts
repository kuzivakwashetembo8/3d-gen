import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Animator } from '../../src/core/anim/evaluate';
import { qrot } from '../../src/core/anim/quat';
import { CLIPS } from '../../src/core/anim/clips';
import { FACE_SHAPE_NAMES } from '../../src/core/face';
import type { Vec3 } from '../../src/core/math';
import type { Material, MeshData } from '../../src/core/mesh';
import { exportGLB } from '../../src/export/glb';
import { buildRig, direction, position, rigidBone, skinning, weaponFrame } from './bind';
import { faceOffsets } from './face';
import { loadSource, type Part } from './source';
import { previewParts } from './lod';
import landmarks from './landmarks.json';

const source = new URL('../../public/SOLDIER_Ivory_Amber%20(optimized).glb', import.meta.url);
const output = process.argv[2] ?? 'out/soldier';
const { parts, materials: original } = await loadSource(source);
const toHex = (rgb: number[]) => '#' + rgb.slice(0, 3).map(v => {
  const srgb = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.round(srgb * 255).toString(16).padStart(2, '0');
}).join('');
const materials: Material[] = original.map(m => ({
  name: m.name, color: toHex(m.pbrMetallicRoughness.baseColorFactor),
  roughness: m.pbrMetallicRoughness.roughnessFactor, metalness: m.pbrMetallicRoughness.metallicFactor,
  alpha: 'opaque', doubleSided: !!m.doubleSided,
  emissive: m.emissiveFactor ? toHex(m.emissiveFactor) : undefined,
}));
const rig = buildRig();
const skin = skinning(rig);
const grip = weaponFrame();
const scale = position([1, 0, 0])[0];
const animator = new Animator(rig, { names: FACE_SHAPE_NAMES, defaults: FACE_SHAPE_NAMES.map(() => 0) }, landmarks.weapon.support);
const weaponToSocket = animator.fitFor('rifle').rot;

function makeMesh(parts: Part[], weapon: boolean): MeshData {
  const count = parts.reduce((total, part) => total + part.positions.length / 3, 0);
  const mesh: MeshData = {
    positions: new Float32Array(count * 3), normals: new Float32Array(count * 3),
    uvs: new Float32Array(count * 2), materials, groups: [],
  };
  if (!weapon) {
    mesh.joints = new Uint16Array(count * 4);
    mesh.weights = new Float32Array(count * 4);
    mesh.morphs = {
      names: FACE_SHAPE_NAMES, defaults: FACE_SHAPE_NAMES.map(() => 0),
      deltas: FACE_SHAPE_NAMES.map(() => new Float32Array(count * 3)),
    };
  }
  const groups = new Map<number, number[]>();
  const centers = new Map<string, { total: Vec3; count: number }>();
  for (const part of parts) {
    const center = centers.get(part.name) ?? { total: [0, 0, 0], count: 0 };
    for (let i = 0; i < part.positions.length; i += 3)
      for (let k = 0; k < 3; k++) center.total[k] += part.positions[i + k];
    center.count += part.positions.length / 3;
    centers.set(part.name, center);
  }
  let offset = 0;
  for (const part of parts) {
    const n = part.positions.length / 3;
    const center = centers.get(part.name)!;
    const bone = weapon ? undefined : rigidBone(part.name, position(center.total.map(v => v / center.count)));
    for (let i = 0; i < n; i++) {
      const p = Array.from(part.positions.subarray(i * 3, i * 3 + 3)) as Vec3;
      const normal = Array.from(part.normals.subarray(i * 3, i * 3 + 3));
      const at = offset + i;
      const point = weapon ? qrot(weaponToSocket, grip.position(p)) : position(p);
      mesh.positions.set(point, at * 3);
      mesh.normals.set(weapon ? qrot(weaponToSocket, grip.normal(normal)) : direction(normal), at * 3);
      mesh.uvs.set([part.uvs[i * 2], 1 - part.uvs[i * 2 + 1]], at * 2);
      if (mesh.joints && mesh.weights) {
        const blend = bone ? { ids: [skin.index(bone)], weights: [1] } : skin.weights(point, part.name);
        mesh.joints.set(blend.ids, at * 4);
        mesh.weights.set(blend.weights, at * 4);
      }
      if (mesh.morphs && part.name.startsWith('HEAD')) {
        faceOffsets(p).forEach((delta, j) =>
          mesh.morphs!.deltas[j].set(direction(delta).map(v => v * scale), at * 3));
      }
    }
    const group = groups.get(part.material) ?? [];
    for (const index of part.indices) group.push(index + offset);
    groups.set(part.material, group);
    offset += n;
  }
  mesh.groups = Array.from(groups, ([material, indices]) => ({
    material, indices: Uint32Array.from(indices), polySizes: new Uint8Array(0), polyIndices: new Uint32Array(0),
  }));
  return mesh;
}

const isWeapon = (p: Part) => p.name.startsWith('WEAPON');
const character = makeMesh(parts.filter(p => !isWeapon(p)), false);
const prop = makeMesh(parts.filter(isWeapon), true);
const preview = await previewParts(parts);
const previewCharacter = makeMesh(preview.filter(p => !isWeapon(p)), false);
const previewProp = makeMesh(preview.filter(isWeapon), true);
const clips = CLIPS.map(clip => ({ name: clip.name, loop: clip.loop, ...animator.bake(clip) }));
for (const [filename, data] of [
  ['SOLDIER_Ivory_Amber_Animated.glb', exportGLB(character, 'Soldier', new Map(), rig, clips)],
  ['SOLDIER_Weapon.glb', exportGLB(prop, 'Soldier weapon', new Map())],
  ['SOLDIER_Preview.glb', exportGLB(previewCharacter, 'Soldier preview', new Map(), rig, clips)],
  ['SOLDIER_Weapon_Preview.glb', exportGLB(previewProp, 'Soldier weapon preview', new Map())],
] as const) {
  const path = join(output, filename);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
  console.log(path, data.length, 'bytes');
}

writeFileSync(join(output, 'clips.json'), JSON.stringify(CLIPS.map(({ id, name, loop }) => ({ id, name, loop }))));
