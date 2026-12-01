import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import type { Vec3 } from '../../src/core/math';

interface Material {
  name: string;
  doubleSided?: boolean;
  pbrMetallicRoughness: { baseColorFactor: number[]; roughnessFactor: number; metallicFactor: number };
  emissiveFactor?: number[];
}

interface Primitive {
  material: number;
  attributes: Record<string, number>;
  extensions: { KHR_draco_mesh_compression: { bufferView: number; attributes: Record<string, number> } };
}

interface Source {
  materials: Material[];
  meshes: { primitives: Primitive[] }[];
  nodes: { name: string; mesh: number; rotation: number[] }[];
  accessors: { count: number }[];
  bufferViews: { byteOffset?: number; byteLength: number }[];
}

export function readGlb(path: string | URL) {
  const bytes = readFileSync(path);
  if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2 ||
      bytes.readUInt32LE(8) !== bytes.length || bytes.readUInt32LE(16) !== 0x4e4f534a)
    throw new Error('Expected a complete GLB 2.0 file');
  const jsonEnd = 20 + bytes.readUInt32LE(12);
  if (bytes.readUInt32LE(jsonEnd + 4) !== 0x004e4942 ||
      jsonEnd + 8 + bytes.readUInt32LE(jsonEnd) !== bytes.length)
    throw new Error('Expected one complete GLB binary chunk');
  return { bytes, json: bytes.toString('utf8', 20, jsonEnd), binary: bytes.subarray(jsonEnd + 8) };
}

interface DracoObject { ptr: number }
interface DracoMesh extends DracoObject { num_points(): number; num_faces(): number }
interface DracoArray extends DracoObject { GetValue(index: number): number }
interface DracoDecoder extends DracoObject {
  DecodeBufferToMesh(buffer: DracoObject, mesh: DracoMesh): DracoObject & { ok(): boolean; error_msg(): string };
  GetAttributeByUniqueId(mesh: DracoMesh, id: number): DracoObject;
  GetAttributeFloatForAllPoints(mesh: DracoMesh, attr: DracoObject, out: DracoArray): boolean;
  GetFaceFromMesh(mesh: DracoMesh, face: number, out: DracoArray): boolean;
}
interface Draco {
  Decoder: new () => DracoDecoder;
  DecoderBuffer: new () => DracoObject & { Init(bytes: Int8Array, length: number): void };
  Mesh: new () => DracoMesh;
  DracoFloat32Array: new () => DracoArray;
  DracoInt32Array: new () => DracoArray;
  destroy(obj: DracoObject): void;
}

async function decoderModule(): Promise<Draco> {
  const path = fileURLToPath(import.meta.resolve('three/examples/jsm/libs/draco/gltf/draco_decoder.js'));
  const compile = runInThisContext('(function(module,exports,require,__dirname){' + readFileSync(path, 'utf8') + '\n})');
  const module = { exports: {} };
  compile(module, module.exports, createRequire(path), dirname(path));
  return (module.exports as (options: object) => Promise<Draco>)({});
}

export interface Part {
  name: string;
  material: number;
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

export async function loadSource(path: string | URL) {
  const { json, binary } = readGlb(path);
  const source: Source = JSON.parse(json);
  const draco = await decoderModule();
  const decoder = new draco.Decoder();
  const parts: Part[] = [];
  try {
    for (const node of source.nodes) {
      const expectedRotation: Vec3 = [Math.SQRT1_2, 0, 0];
      if (node.rotation?.some((value, i) => Math.abs(value - (expectedRotation[i] ?? Math.SQRT1_2)) > 1e-5)
          || !node.rotation) throw new Error('Unexpected source axis transform: ' + node.name);
      for (const primitive of source.meshes[node.mesh].primitives) {
        const extension = primitive.extensions.KHR_draco_mesh_compression;
        const view = source.bufferViews[extension.bufferView];
        const start = view.byteOffset ?? 0;
        const bytes = binary.subarray(start, start + view.byteLength);
        const buffer = new draco.DecoderBuffer();
        const mesh = new draco.Mesh();
        const values = new draco.DracoFloat32Array();
        const face = new draco.DracoInt32Array();
        try {
          buffer.Init(new Int8Array(bytes.buffer, bytes.byteOffset, bytes.length), bytes.length);
          const status = decoder.DecodeBufferToMesh(buffer, mesh);
          if (!status.ok()) throw new Error(status.error_msg());
          const attribute = (semantic: string, width: number) => {
            const attr = decoder.GetAttributeByUniqueId(mesh, extension.attributes[semantic]);
            if (!attr.ptr || !decoder.GetAttributeFloatForAllPoints(mesh, attr, values))
              throw new Error(node.name + ': missing ' + semantic);
            const count = mesh.num_points();
            if (count !== source.accessors[primitive.attributes[semantic]].count)
              throw new Error(node.name + ': attribute count mismatch');
            const out = new Float32Array(count * width);
            for (let i = 0; i < out.length; i++) out[i] = values.GetValue(i);
            return out;
          };
          const indices = new Uint32Array(mesh.num_faces() * 3);
          for (let i = 0; i < mesh.num_faces(); i++) {
            if (!decoder.GetFaceFromMesh(mesh, i, face)) throw new Error(node.name + ': invalid triangle');
            for (let k = 0; k < 3; k++) indices[i * 3 + k] = face.GetValue(k);
          }
          parts.push({ name: node.name, material: primitive.material, positions: attribute('POSITION', 3),
            normals: attribute('NORMAL', 3), uvs: 'TEXCOORD_0' in primitive.attributes ? attribute('TEXCOORD_0', 2) : new Float32Array(mesh.num_points() * 2), indices });
        } finally {
          for (const item of [face, values, mesh, buffer]) draco.destroy(item);
        }
      }
    }
  } finally {
    draco.destroy(decoder);
  }
  return { parts, materials: source.materials };
}
