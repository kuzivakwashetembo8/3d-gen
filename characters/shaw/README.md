# Agent Shaw

Open `/app/#preset=Shaw&clip=walk` or choose **Shaw** from Presets to adjust the base character. The editor shows the stock female elegant suit. The finishing script applies the tuxedo, gloves, sheer nylon shading and retargeted animation tracks. The editor handles skirt weights and bakes Shaw’s own Walk clip, which the finishing script preserves.

- **Shaw-editable.glb** is the full-detail, dressed mesh with embedded PNG/JPEG textures and no Draco compression. Import this file into a GLB editor for direct mesh edits. Preserve vertex colors and morph targets.
- **Shaw.glb** is the optimized game copy with Draco and WebP.
- **Reese-motion-source.glb** supplies the original 70 clips for retargeting.

## Rebuild from parameters

After the repository's normal dependency and asset setup, run these commands from this directory.

```sh
npm ci
npm run base
npm run editable
npm run finish
```

The base command uses PRESETS.Shaw in src/core/params.ts. Alternatively, save your editor export here as base.glb and skip that command. Use the game rig, A pose, facial and speech shapes, and all animations in one embedded GLB.

Both finishing commands read base.glb and overwrite their respective outputs independently. Save manual mesh edits separately before rebuilding. Adjust the garment projection, glove and stocking boundaries in shaw.mjs and the skirt weights in src/core/human.ts if body proportions change substantially. Both commands run audit.mjs to check motion data and face shapes.
