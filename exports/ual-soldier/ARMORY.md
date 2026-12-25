# Soldier armory

Open soldier.html with a local HTTP server after bundling viewer.js as ES modules. Select Vesper, M4A1, MPX-9, P-19 or Unarmed. The GLB download follows the selection. Each armed GLB contains just the compatible motion set (13 rifle or 6 pistol animations). The original soldier.glb retains all 102 motions. These are preview models with detailed weapon meshes. For crowds, share geometry and evaluate lower detail levels before mobile integration.

Vesper is an original ceramic and graphite design. For the M4A1 and MPX-9, copy src/game/weapons/source from kuzivakwashetembo8/AOB at 5bdf1202ee3178af1c12dda80be2df6195b1ea41 into this directory as source. The AOB procedural weapon geometry stays in that project. Use Three.js and Rolldown with Node 24.

    npx rolldown viewer.js -f esm -o bundle.js --minify
    node export-test.mjs

The export script regenerates all four soldier-*.glb files and samples the weapon mount after reloading each file. The mount is animated at 30 samples per second in character space. The weapon follows the firing hand while the support hand moves during reload. Magazines and slides stay fixed. The armory contains no gameplay logic.

The P-19 uses a custom static black exterior in p19.js with low-profile sights, based on the supplied side-view reference. The rifle and SMG builders remain unchanged. Use soldier.html#p19 to open the pistol preview directly.
