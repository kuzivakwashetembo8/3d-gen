import type { Vec3 } from '../../src/core/math';
import { mulMV, placeBones, transpose, type Mat3, type Rig } from '../../src/core/rig/rig';
import { gameSkeleton } from '../../src/core/rig/skeletons';
import { socketBone } from '../../src/core/rig/socket';
import landmarks from './landmarks.json';

const scale = landmarks.heightMetres / (landmarks.sourceFloor - landmarks.sourceCrown);
export const position = (p: number[]): Vec3 => [p[0] * scale, (landmarks.sourceFloor - p[2]) * scale, p[1] * scale];
export const direction = (p: number[]): Vec3 => [p[0], -p[2], p[1]];
const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => a.map(v => v / Math.hypot(...a)) as Vec3;
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const fingers = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];

const points = new Map(Object.entries(landmarks.center));
for (const [side, sign] of [['Left', 1], ['Right', -1]] as const) {
  const add = (name: string, p: number[]) => points.set(side + name, [sign * p[0], p[1], p[2]]);
  for (const [name, p] of Object.entries(landmarks.left)) {
    if (typeof p[0] === 'number') add(name, p as number[]);
    else (p as number[][]).forEach((v, i) => add(name + (i + 1), v));
  }
}
function joint(name: string): Vec3 {
  const p = points.get(name);
  if (!p) throw new Error('Missing soldier landmark: ' + name);
  return position(p);
}

export function buildRig(): Rig {
  const defs = gameSkeleton({ all: [] }, { fingers: true, face: true }).map(d => ({
    ...d, head: d.name, tail: d.tail ? d.name + 'Tail' : undefined,
  }));
  const bones = placeBones(defs, joint);
  bones.push(socketBone({
    wrist: joint('RightHand'), index: joint('RightHandIndex1'), middle: joint('RightHandMiddle1'),
    pinky: joint('RightHandPinky1'), thumbTip: joint('RightHandThumb4'),
  }, bones.findIndex(b => b.name === 'RightHand'), landmarks.heightMetres / 1.8));
  return { type: 'game', restPose: 'A', bones };
}

// Mirrored rigid segments identified from their mesh centers, independent of misleading OBJ suffixes.
const fingerParts: Record<number, [string, number]> = {
  24: ['Ring', 3], 25: ['Ring', 2], 26: ['Ring', 1],
  27: ['Middle', 3], 28: ['Middle', 2], 29: ['Middle', 1],
  30: ['Index', 3], 31: ['Index', 2], 32: ['Index', 1],
  33: ['Thumb', 3], 34: ['Thumb', 2], 35: ['Thumb', 1],
  36: ['Ring', 3], 37: ['Ring', 2], 38: ['Ring', 1],
  39: ['Middle', 3], 40: ['Middle', 2], 41: ['Middle', 1],
  42: ['Thumb', 3], 43: ['Thumb', 2], 44: ['Thumb', 1],
  45: ['Index', 3], 46: ['Index', 2], 47: ['Index', 1],
};
const rigid: Record<string, string> = {
  CHEST: 'Spine2', GLASS: 'Head', HELMET: 'Head', HIP: 'Hips', WAIST: 'Spine1',
  SPINE: 'Spine1', NECK: 'Neck', TEETH_DOWN: 'Jaw', TEETH_UP: 'Head',
};

export function rigidBone(name: string, center: Vec3): string | undefined {
  const side = center[0] < 0 ? 'Right' : 'Left';
  const finger = /^FINGER\.(\d+)/.exec(name);
  if (finger) {
    const [digit, segment] = fingerParts[Number(finger[1])];
    return side + 'Hand' + digit + segment;
  }
  if (name.startsWith('ARMOR')) return side + (center[1] > 1.42 ? 'Shoulder' : 'Arm');
  for (const [prefix, bone] of [
    ['FOREARM', 'ForeArm'], ['HAND_ARMOR', 'Hand'], ['KNEE', 'Leg'], ['LTURBIN', 'Leg'],
    ['SHIN', 'Leg'], ['THIGH', 'UpLeg'], ['R_FOOT', 'Foot'], ['EYE', 'Eye'],
  ]) {
    if (name.startsWith(prefix)) return side + bone;
  }
  return rigid[name.split(/[._]Cube|[._]Roundcube|[._]man|\./)[0]];
}

export function skinning(rig: Rig) {
  const segments = rig.bones.map((b, index) => ({ ...b, index, axis: subtract(b.tail, b.head) }));
  const ids = new Map(segments.map(b => [b.name, b.index]));
  const index = (name: string) => {
    const id = ids.get(name);
    if (id === undefined) throw new Error('Unknown soldier bone: ' + name);
    return id;
  };
  const bodyBones = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', ...['Left', 'Right'].flatMap(side => [
    ...['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map(n => side + n),
    ...fingers.flatMap(f => [1, 2, 3].map(n => side + 'Hand' + f + n)),
  ])];
  return {
    index,
    weights(p: Vec3, part: string) {
      const names = part.startsWith('WIRES') ? ['Head', 'Neck']
        : part.startsWith('HEAD') ? ['Head', 'Jaw'] : bodyBones;
      const nearest = names.map(name => {
        const b = segments[index(name)];
        const relative = subtract(p, b.head);
        const t = Math.min(0.9, Math.max(0.1, dot(relative, b.axis) / dot(b.axis, b.axis)));
        const delta = relative.map((v, i) => v - t * b.axis[i]);
        const distance = Math.hypot(...delta);
        return { id: b.index, distance };
      }).sort((a, b) => a.distance - b.distance).slice(0, 4);
      const fingerBlend = Math.min(1, Math.max(0, (Math.abs(p[0]) - 0.44) / 0.1));
      const falloff = 0.04 - fingerBlend * 0.031;
      const weights = nearest.map(b => Math.exp(-(b.distance - nearest[0].distance) / falloff));
      const sum = weights.reduce((a, b) => a + b);
      return { ids: nearest.map(b => b.id), weights: weights.map(w => w / sum) };
    },
  };
}

export function weaponFrame() {
  const grip = position(landmarks.weapon.grip);
  const y = unit(subtract(position(landmarks.weapon.gripTop), grip));
  const barrel = direction(landmarks.weapon.barrelDirection);
  const x = unit(cross(y, barrel));
  const z = cross(x, y);
  const inverse = transpose([...x, ...y, ...z] as Mat3);
  return {
    position: (p: number[]) => mulMV(inverse, subtract(position(p), grip)),
    normal: (p: number[]) => mulMV(inverse, direction(p)),
  };
}

