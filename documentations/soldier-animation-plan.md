# Soldier animation in 3d-gen

Implement and verify the soldier within this repository on the `soldier-animation` branch. Use the recolored soldier GLB as source geometry and the repository's game rig and canonical animation catalog as the source of motion. Generate the animated asset inside 3d-gen for verification. Export to Age of Abundance requires separate authorization after verification.

## Implementation

| Path | Change |
| --- | --- |
| `scripts/soldier/landmarks.json` | Record the source-to-game transform, anatomical joint coordinates, bone axes, rigid part assignments, and weapon grip anchors. |
| `scripts/soldier/bind.py` | Prepare the fitted mesh in Blender. Preserve the UVs and materials, weight deforming surfaces and cables, bind rigid armor pieces, and prepare face targets for the existing facial tracks. |
| `scripts/soldier/export.ts` | Add a repository-local export entry point. Fit the existing game rig to the landmarks, bake every entry in `CLIPS` through the shared evaluator, and write the animated GLB. Keep the weapon attachable through `WeaponR`. |
| `scripts/soldier/check.ts` | Validate the generated GLB using the all-clips Reese check as a model. |
| `package.json` | Add explicit commands to run the soldier pipeline and its checks inside 3d-gen. |

Measure the floor, scale, and facing first. Locate hips, spine, head, shoulders, elbows, wrists, fingers, knees, ankles, toes, jaw, and eyes. Verify pivots under flexion before baking all clips. Use measured limb lengths and grips for grounding and hand IK. Keep any adaptation scoped to the soldier and reuse `src/core/rig/rig.ts`, `src/core/anim/evaluate.ts`, `src/core/anim/clips/index.ts`, and `src/export/glb.ts`.

## Verification in 3d-gen

- Confirm every catalog clip is embedded with valid animation channels, normalized weights, and valid joint indices. Reimport the GLB and compare its rest pose and materials against the static asset.
- Play through the catalog. Inspect foot contact, armor clearance, fingers and weapon grip, seated and vehicle poses, prone transitions, and facial tracks. Record any fit limitations and the generated asset's size.
- Present the verification results for review. Keep delivery to Age of Abundance and any Vercel preview behind their separate authorization steps.
