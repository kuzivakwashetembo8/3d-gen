/**
 * The web app: creates the services and mounts each part of the UI (see ./ui/). Parts talk
 * through the store's events, not each other's variables.
 */
import { AssetLibrary, fetchSource } from '../core/assets';
import { CLIPS, clipById } from '../core/anim/clips';
import { DEFAULT_PARAMS, PRESETS } from '../core/params';
import { Engine } from './engine';
import { decodeCharacter } from './share';
import { animationBar } from './ui/animation';
import type { Ctx } from './ui/context';
import { $ } from './ui/dom';
import { exportPanel } from './ui/export-panel';
import { generation } from './ui/generation';
import { header } from './ui/header';
import { shareDialog } from './ui/share-dialog';
import { sidebar } from './ui/sidebar';
import { Store } from './ui/store';
import { Viewer } from './viewer';

const hash = new URLSearchParams(location.hash.slice(1));
const soldier = hash.get('preset') === 'Soldier' && !hash.has('c');
const assetsUrl = new URL(`${import.meta.env.BASE_URL}assets/`, location.href).href;
const lib = await new AssetLibrary(fetchSource(assetsUrl)).initCatalog();
// Building and exporting run in a worker, so the UI and the 3D view never freeze.
const engine = new Engine(lib, assetsUrl);
const viewer = new Viewer($<HTMLCanvasElement>('#viewport'), (f) => lib.textureUrl(f), soldier);
const store = new Store();

const base = { lib, cat: lib.catalog, viewer, engine, store };
const gen = generation(base);
const ctx: Ctx = { ...base, whenIdle: gen.whenIdle, playClip: (id) => anim.playClip(id) };

if (!soldier) sidebar(ctx);
const anim = animationBar(ctx, soldier);
header(ctx, soldier);
const xp = soldier ? null : exportPanel(ctx);
if (!soldier) shareDialog(ctx);
viewer.rootMotion = store.exportSettings.rootMotion;
store.on('export', () => (viewer.rootMotion = store.exportSettings.rootMotion));

// URL options: #c=<shared character> | #preset=<name> | &clip=<id> &skeleton &export &face
const shared = hash.get('c');
const fromLink = shared ? decodeCharacter(shared, store.params.detail) : null;
const presetName = hash.get('preset');
if (fromLink) store.params = fromLink;
else if (presetName && PRESETS[presetName]) store.params = { ...DEFAULT_PARAMS, ...PRESETS[presetName], name: presetName, detail: presetName === 'Finch' || presetName === 'Reese' ? 'medium' : store.params.detail };
if (!fromLink && presetName === 'Reese') {
  // Owner's Reese export workspace: GLB with every supported clip embedded.
  store.setExport({ mode: 'animated', format: 'glb', packaging: 'embedded', clips: CLIPS.map((c) => c.id), rootMotion: false });
}
if (!fromLink && presetName === 'Finch') {
  // G.T.D export link opens an animated Finch.glb instead of the app's usual FBX default.
  store.setExport({ mode: 'animated', format: 'glb', packaging: 'embedded', clips: ['idle', 'talk', 'sit_idle'] });
}
store.emit('sync');
const clipName = hash.get('clip');
if (soldier) {
  $('#export').style.display = 'none';
  $('#randomize').hidden = true;
  $('#name').closest('.row')?.setAttribute('hidden', '');
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.addEventListener('change', () => viewer.showPreviewProp(toggle.checked));
  const label = document.createElement('label');
  label.append(toggle, ' Weapon');
  $('#view-tools').append(label);
  anim.playClip(clipName && clipById.has(clipName) ? clipName : 'idle');
  $('#loading-text').textContent = 'Loading soldier…';
  try {
    const base = new URL(`${import.meta.env.BASE_URL}soldier/`, location.href);
    await viewer.showSoldier(base, CLIPS);
    $('#loading').hidden = true;
    $('#stats').textContent = `Soldier · ${CLIPS.length} animations`;
  } catch (error) {
    $('#loading-text').textContent = `Could not load the soldier: ${(error as Error).message}`;
  }
} else {
  if (clipName && clipById.has(clipName)) anim.setActive(clipName);
  gen.regenerate();
}
if (hash.has('skeleton')) {
  $<HTMLInputElement>('#skeleton').checked = true;
  viewer.setSkeleton(true);
}
if (hash.has('export')) xp?.open();
// Scripted recordings (demo videos) drive the viewer and clips directly.
if (hash.has('demo')) Object.assign(window, { ara: { viewer, store, play: (id: string) => anim.playClip(id) } });
if (hash.has('face')) {
  $<HTMLInputElement>('#face').checked = true;
  viewer.focusFace(true);
}
