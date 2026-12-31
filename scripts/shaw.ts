import { nodeLibrary } from './node-assets';
import { DEFAULT_PARAMS, PRESETS } from '../src/core/params';
import { CLIPS } from '../src/core/anim/clips';
import { buildHuman } from '../src/core/human';
import { DEFAULT_EXPORT, planExport, runExport } from '../src/export';
import { writeFile } from 'node:fs/promises';

const lib = await nodeLibrary();
const shaw = await buildHuman(lib, { ...DEFAULT_PARAMS, ...PRESETS.Shaw, name: 'Shaw' });
const plan = planExport(shaw, {
  ...DEFAULT_EXPORT, mode: 'animated', format: 'glb', packaging: 'embedded',
  clips: CLIPS.map((clip) => clip.id),
});
const file = await runExport(lib, shaw, plan);
await writeFile(new URL('../characters/shaw/base.glb', import.meta.url), file.data);
