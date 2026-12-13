# Cinematic refinement audit

## Existing implementation inspected

Next.js 16.4 App Router / React 19 / strict TypeScript frontend, custom token-based CSS with Tailwind 4, and a separate Django REST backend. Product/catalog, account, cart, checkout, policy routes and server-authoritative prices already work and will be preserved. The catalog comes from Django with one clearly labelled shared development fallback; presentation components do not own prices.

The product is procedural geometry, not a GLB/GLTF. No production model is present. `lamp-scene.tsx` owns the model, studio, six framing poses, lighting and render-error boundary. One demand-rendered R3F Canvas persists across six story sections. A GSAP tween maps story scroll to progress 0–5. One GSAP ticker drives Lenis, which forwards updates to ScrollTrigger; cleanup already removes both. Mobile defers 3D until requested; reduced motion snaps poses and disables smooth scrolling. The purchase preview/cart thumbnails use a separate CSS illustration.

Baseline browser inspection found no uncaught page errors and one story Canvas. Existing build/test results are recorded in TESTING.md; fresh lint/type checks are also being run. Rapid-scroll recordings alone are not treated as evidence of a scroll defect.

## Priority findings

1. **Camera storytelling is limited.** Camera X/Y and its target remain fixed; most changes are product translation/yaw and small distance changes. A dedicated surface-detail shot and clean purchase handoff are absent. Add seven distinct, continuous camera/target compositions without a second camera controller.
2. **Tablet framing needs explicit treatment.** The current 768px layout uses desktop model offsets and side-by-side text. Verify and correct the visible silhouette/framing rather than assuming it scales from desktop.
3. **The model is recognizable but too schematic up close.** The low number of profile samples produces abrupt curvature/highlights. The socket/neck and base transitions need more coherent radii. Retain its floating dome, slim stem and circular base.
4. **Studio reflections tint the metal strongly.** A bright amber fill competes with the actual bronze material. Use mostly neutral softbox reflections, a restrained warm rim and finish-specific roughness. No body emission is needed.
5. **The lifestyle scene lacks a desk.** Books/cup appear on the studio floor, independently of the moving lamp. Add a grounded desk plane and place accessories relative to the product composition; keep object count low.
6. **Purchase imagery differs from the model.** The CSS shade is tall and almost cylindrical, while the 3D shade is a shallow dome. Share a reusable lamp model with an optional purchase inspector and improve the lightweight illustration to match its proportions.
7. **Animation measurement is too dependent on equal sections.** The timeline assumes uniform progress spacing. Base chapter progress on measured section offsets, refresh after layout changes, and retain one scroll source and lifecycle cleanup.
8. **Typography is worth retaining.** The serif/sans pairing, charcoal/bronze palette, square controls and ivory purchase section already establish the identity. Adjust copy widths, tablet placement and reveal timing rather than replacing this system.

## Implementation sequence

- [x] Refine reusable lamp geometry/materials and studio lighting.
- [x] Add measured seven-chapter choreography: reveal, silhouette, detail, engineering, illumination, lifestyle, purchase handoff.
- [x] Ground the desk scene and unify purchase/lightweight previews.
- [x] Refine responsive typography and validate scroll/resize/reduced-motion behavior.
- [x] Run production build, lint/type checks, actual browser commerce/fallback tests and profiling; record limits.

The procedural asset remains a concept study. A final manufactured-product model, real product facts and gateway credentials remain external requirements; this visual refinement does not change those boundaries.

Completed results and current measurements: [CINEMATIC_REFINEMENT_RESULTS.md](CINEMATIC_REFINEMENT_RESULTS.md). The findings above describe the implementation before this refinement.
