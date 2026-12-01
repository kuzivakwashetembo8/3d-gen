# Soldier animation verification

The soldier uses the optimized GLB committed under `public/`. The source geometry has Draco compression and contains positions and normals. Its materials are solid PBR colors and it has no source UV channel. The exporter decodes it with 3d-gen's Three.js dependency, preserves the triangle count and finishes, and applies skinning in metres at a fitted height of 1.8 m. The source file is retained.

## Build and review

- Run `npm run soldier:export` and `npm run soldier:check` to generate and inspect the GLBs under `out/soldier/`.
- Run `npm run build` to generate the regular site and the shared `/app/#preset=Soldier` review route. The review page plays the catalog, honors each clip's loop behavior, uses the shared clip controls, and lets the reviewer toggle the separate weapon on the right-hand socket.
- The check reloads both assets through Three.js, compares the exact clip catalog and source triangle count, verifies skin indices and normalized weights, checks the bind pose, and samples each clip for finite deformation.

## Asset choices

The binding runs in TypeScript so the existing Node build can produce the review assets without a Blender dependency. Blender is used to inspect the resulting deformation. Nearly all rigid armor moves as isolated pieces. Body and cables deform with blended weights. The repository's game rig evaluator uses the soldier's joint positions and the measured rifle handguard. This export uses in-place locomotion.

The animated GLB includes 70 clips, 69 joints including end joints and the weapon socket, and 34 facial targets. Facial targets are fitted to the soldier's geometry and visibility is limited by the visor. Vehicle and seated clips contain character animation. In-scene chairs and vehicles need their own alignment. The animated GLB is about 28 MB and the separately attachable weapon is about 0.8 MB. The animation export uses uncompressed geometry so it can be loaded without a Draco decoder.

All export and review work is scoped to 3d-gen. Delivery to Age of Abundance is a separate handoff.

## Lightweight review

The Soldier preset loads a dedicated review LOD with 18,541 triangles including the optional weapon, compared with 334,385 in the full asset. The build checks a 20,000-triangle budget and reimports and samples all 70 clips on both assets. The shared viewer uses 1× pixel density, caps rendering at 30 fps, and disables shadows and multisample antialiasing for Soldier review. The preview still carries the original animation catalog and facial targets. The full model is not the default render asset.

For Meridian crowd rendering, this preview LOD is an intermediate step. A separate crowd path still needs measured frame budgets, aggressive distance LODs, no distant facial targets, shared materials with instanced animation, and animation update rates based on visibility and distance.
