import { FACE_SHAPES } from '../../src/core/face';
import type { Vec3 } from '../../src/core/math';

const bell = (v: number, center: number, radius: number) => Math.exp(-(((v - center) / radius) ** 2));

export function faceOffsets([x, depth, vertical]: Vec3): Vec3[] {
  const front = Math.max(0, Math.min(1, (depth - 1.42) / 0.46));
  const eye = front * bell(Math.abs(x), 0.4, 0.39);
  const mouth = front * bell(x, 0, 0.52) * bell(vertical, -18.38, 0.37);
  return FACE_SHAPES.map(shape => {
    const offset: Vec3 = [0, 0, 0];
    for (const [unit, strength] of shape.units) {
      const side = unit.includes('-left-') ? 1 : unit.includes('-right-') ? -1 : 0;
      if (x * side < 0) continue;
      if (unit.startsWith('eye-')) {
        const amount = unit.endsWith('closure') ? 1 : unit.endsWith('slit') ? 0.45 : -0.4;
        offset[2] += (vertical + 19.31) * -amount * eye * bell(vertical, -19.31, 0.26) * strength;
      } else if (unit.startsWith('eyebrows-')) {
        const weight = eye * bell(vertical, -19.7, 0.29);
        offset[2] += (unit.endsWith('down') ? 0.14 : -0.14) * weight * strength;
      } else if (unit.startsWith('nose-')) {
        offset[2] -= 0.11 * front * bell(x, side * 0.23, 0.23) * bell(vertical, -18.98, 0.3) * strength;
      } else {
        const corner = Math.abs(x) / 0.48;
        const lowerLip = Math.max(0, Math.min(1, (vertical + 18.39) / 0.17));
        const open = unit === 'mouth-open' || unit === 'mouth-parling';
        const pucker = unit === 'mouth-pursing' || unit === 'mouth-protusion' || unit === 'mouth-eversion';
        const lift = unit === 'mouth-corner-puller' || unit === 'mouth-upward-retraction' || unit === 'mouth-part-later';
        if (open) offset[2] += lowerLip * 0.22 * mouth * strength;
        if (lift) offset[2] -= (unit === 'mouth-part-later' ? 1 - lowerLip : corner) * 0.17 * mouth * strength;
        if (pucker) {
          offset[0] -= x * 0.44 * mouth * strength;
          offset[1] += 0.17 * mouth * strength;
        }
        if (unit === 'mouth-retraction') offset[0] += x * 0.36 * mouth * strength;
        if (unit === 'mouth-depression') offset[2] += 0.14 * corner * mouth * strength;
        if (unit === 'mouth-compression') offset[2] -= lowerLip * 0.12 * mouth * strength;
      }
    }
    return offset;
  });
}
