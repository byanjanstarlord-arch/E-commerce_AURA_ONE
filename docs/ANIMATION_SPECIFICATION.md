# Animation specification

## Shared progress and lifecycle

`Storefront` keeps the existing persistent story Canvas, finish state, illumination control and rotation control. `use-story-motion.ts` owns one scroll controller (`aura-story`). One GSAP master timeline scrubs a normalized travel value; measured DOM chapter offsets map that value to progress 0–6. Minimum-height sections and short viewports therefore do not rely on an assumption of equal viewport heights.

The typography timeline is paused and explicitly follows that same chapter progress. It never controls the camera or product. Reveals move the copy by only 10–18px, and all essential content is visible without animation. No pinned scenes or scroll snapping were introduced.

Desktop Lenis retains `autoRaf: false`. One GSAP ticker callback calls `lenis.raf(time * 1000)`; Lenis scroll events notify ScrollTrigger. Compact layouts and reduced motion use native scrolling. GSAP context cleanup reverts both timelines, removes the ticker callback and destroys Lenis. A ResizeObserver watches the story and its sections; font readiness and layout changes schedule a guarded, debounced refresh. Resize initialization restores the timeline’s current scroll position before rendering.

## Camera direction

`choreography.ts` defines seven camera/target compositions. The frame callback in `lamp-scene.tsx` is the only owner of camera position, camera target and product transforms. Smooth interpolation is bounded between adjacent shots, so it cannot overshoot through the model. Small pointer offsets are applied to the camera and yaw, never to the base’s pitch.

| Chapter | Composition | Purpose |
| --- | --- | --- |
| Reveal / introduction | Full product, right, elevated studio view | Immediate recognizable silhouette and space for the hero |
| Silhouette / object | Lower complementary angle, product left | Show underside, slender stem and proportions |
| Detail / finishes | Camera approaches and raises its target toward the shade | Intentional surface close-up; the base leaves the frame rather than being partially cut at the edge |
| Engineering | Wider camera, model left | Actual shade and diffuser separate vertically; the base remains planted |
| Illumination / atmosphere | Assembled model, lower angle, darker key/fill/ambient lighting | The real spotlight and a restrained supplemental falloff illuminate the same floor region |
| Lifestyle / context | Wider elevated view of the desk | Reading book and cup are placed on a desk around the product |
| Purchase / your-aura | Clean full-product frame | Desk fades away; selected finish and authoritative catalog price lead to purchase |

Engineering separation is completely restored by the illumination shot. The lamp remains one mounted scene throughout the story, including when an already activated desktop scene is resized to tablet or mobile. Native navigation can reach purchase immediately. The fixed navigation preserves the existing anchor offset and bag access throughout the sequence.

## Compact framing and reduced motion

Phones and portrait tablets below 1024px use text above the object. The renderer reserves the measured copy region and frames the whole lamp in the remaining vertical space. Short screens use smaller headings and grouped engineering labels. Camera distance and fog range adapt together, preventing distant compact views from disappearing into fixed-distance studio fog.

Initial compact views retain a lightweight SVG illustration and only load Three.js on request. Finish and light changes update that view too. The SVG follows the same shallow dome, tapered stem and circular base proportions. Requesting rotation also activates the interactive scene. `?no3d=1` intentionally keeps the lightweight alternative.

Reduced motion disables Lenis and copy animation, removes pointer motion and switches between static chapter poses. User-operated finish, rotation, illumination and optional purchase-inspector controls remain usable.

## Model, studio and inspection

`lamp-model.tsx` is the shared asset adapter. Bezier-sampled lathe profiles smooth the shade and base, with a rounded rim, restrained collars, a ring diffuser and a grounded prototype power lead. Materials use actual metal response, finish-dependent roughness and controlled studio reflections. The body has no emissive material; only the diffuser emits.

`studio.tsx` provides procedural softbox reflections and the desk. One low-intensity 512px directional shadow map provides desktop grounding; a compact contact approximation remains available without real-time compact shadows. The spotlight does not add a second story shadow pass. There is no bloom, volumetric light or external HDR dependency. The lighting presentation is artistic, not photometric data.

The ivory purchase section retains its existing information, selectors, quantity control, disclosures and cart action. `ProductPreview` adds an optional demand-rendered inspector using the exact same `LampModel` and selected material. It mounts only on request, supports drag and keyboard rotation buttons, and disposes its Canvas when closed. The story Canvas stays intact. Still previews and cart thumbnails use the matched SVG and inherited finish color.

## Resource ownership and failure behavior

React Three Fiber owns its renderer, geometry and controls lifecycle. The shared model explicitly disposes its materials; the story disposes its 64px floor-falloff texture. Each viewer owns its own instances. Environment capture is one-shot at 128px. DPR remains capped (story 1.5, inspector 1.25), and demand invalidation stops after progress/pointer settling. No animation frame writes React state.

Both viewers retain initialization error boundaries. The story also handles WebGL context loss by showing its lightweight fallback. Product facts and commerce remain ordinary DOM content and never depend on a successful WebGL renderer.

## Production GLB replacement

No GLB was supplied, and the procedural model remains a concept study with arbitrary world units. Replace `LampModel` with an actual licensed GLB adapter once one is available. Preserve its imperative handle (`root`, `shade`, `diffuser`, `base`, `metal`, `emission`) and the chapter transforms. Normalize the source asset’s scale/origin and preserve the named separable parts. The `LAMP` constants describe animation coordinates, not verified manufactured dimensions. Both story and purchase inspector will then use the new asset without separate models or presentation-specific copies.

A production asset also needs approved dimensions and proportions, a reviewed bronze/silver/black material reference, correct normals and UVs, optimized PBR maps, a documented origin/scale, separable engineering components and licensed provenance. Validate the GLB in both studio backgrounds and compact framing. The current lighting cannot certify real output, color temperature or beam distribution.
