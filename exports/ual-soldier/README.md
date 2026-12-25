# UAL soldier

The source is the AOB staging input from interlinkglobal/three-player-controller at ca82bbc76a3b9b0afa80c73b60167adf6123b9b6, example/public/glb/ual.glb (Quaternius Universal Animation Library). The derived soldier keeps the original skeleton and 53 motions. See catalog.json for the 21 equivalent actions and 49 new clips from Ara 3D Gen, including CMU motion capture. The face has no expression targets. Equipment and vehicle poses are body motion only.

From this folder with repository dependencies, Python 3, NumPy and SciPy installed, run

```sh
python look.py
npx tsx bake.ts
python pack.py
python verify.py
```

The exporter builds an Ara game rig at UAL joint positions. It converts animated world rotations to bind-relative deltas, applies them in UAL space and converts back to local transforms. It splits triangles at the collar for the material boundary. The preview uses Three.js (MIT). Bundle viewer.js as browser ESM into bundle.js with Rolldown and serve soldier.html and soldier.glb alongside it. The Cybertruck link points to the preview host root.
