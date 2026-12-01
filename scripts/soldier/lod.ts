import type { Part } from './source';

interface Simplifier {
  ready: Promise<void>;
  simplify(
    indices: Uint32Array, positions: Float32Array, stride: number,
    target: number, error: number, flags: string[],
  ): [Uint32Array, number];
}

export async function previewParts(parts: Part[]): Promise<Part[]> {
  const name = 'three/examples/jsm/libs/meshopt_simplifier.module.js';
  const { MeshoptSimplifier: simplify }: { MeshoptSimplifier: Simplifier } = await import(name);
  await simplify.ready;
  return parts.map(part => {
    const preserveFace = part.name.startsWith('HEAD') || part.name.startsWith('EYE');
    const fraction = preserveFace ? 0.25 : 0.025;
    const target = Math.min(part.indices.length, Math.max(36, Math.ceil(part.indices.length / 3 * fraction) * 3));
    if (target >= part.indices.length) return part;
    const [indices] = simplify.simplify(part.indices, part.positions, 3, target, 0.035, ['Permissive', 'Regularize']);
    if (!indices.length) return part;
    const vertices = new Map<number, number>();
    const positions: number[] = [], normals: number[] = [], uvs: number[] = [];
    const compact = indices.map(index => {
      const previous = vertices.get(index);
      if (previous !== undefined) return previous;
      const next = vertices.size;
      vertices.set(index, next);
      positions.push(...part.positions.subarray(index * 3, index * 3 + 3));
      normals.push(...part.normals.subarray(index * 3, index * 3 + 3));
      uvs.push(...part.uvs.subarray(index * 2, index * 2 + 2));
      return next;
    });
    return { ...part, positions: Float32Array.from(positions), normals: Float32Array.from(normals),
      uvs: Float32Array.from(uvs), indices: compact };
  });
}
