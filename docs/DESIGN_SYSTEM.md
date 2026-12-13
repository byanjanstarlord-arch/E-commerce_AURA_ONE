# Design system

## Direction

Cinematic luxury: warm illumination against an almost black architectural studio, a large quiet serif voice, and restrained utility typography. The brief explicitly calls for warm ivory/amber and editorial luxury, so those choices take precedence over generic skill defaults. Design dials: variance 7, motion 7, density 3.

## Tokens

Central tokens live in `frontend/src/app/globals.css`: obsidian `#12120f`, charcoal `#1b1a16`, ivory `#f2efe7`, muted `#a8a59c`, amber `#d8b285`, translucent ivory dividers. A single deliberate switch to ivory makes the purchase section easier to inspect; the story and footer remain dark. Warm surfaces describe light rather than adding decorative glows.

Cormorant Garamond 400/italic carries the editorial display voice. Manrope Variable carries navigation, body, controls and numbers. Fontsource supplies both local font assets, loaded through next/font/local with preloads, swap display and adjusted fallbacks. Display sizing is fluid; italic line heights allow descenders. Buttons and surfaces are square; circular shapes are reserved for finish swatches, light toggles and directional controls. Lucide is the single icon family.

Desktop gutters scale from 24 to 80px. The hero splits copy and model without a boxed card. Story poses alternate the model/copy placement. Mobile moves text above a smaller lamp, drops peripheral captions and uses a single content column. The purchase page has a large material study beside the commerce interface, collapsing vertically on mobile.

Layers: content in the default stacking context, header 20, native dialog/top layer 40, skip link 60. Modal backdrop uses a restrained blur with a solid dark tint. Product facts are available as disclosures, not animation-only callouts.

Focus outlines, native radios, range input, labelled forms, visible error/status feedback and native modal focus containment are required. Motion preferences remove entrances, smooth scrolling and pointer motion, and snap scene framing rather than interpolating. No hover-only functionality is required.

## Content integrity

The hero presents an art-directed concept, while purchase, checkout and policy pages make development status explicit. Bronze/silver/obsidian are prototype configurations, not verified manufacturing finishes. No testimonials, star ratings, certification badges or fabricated shipping promises are used. Final dimensions and materials remain unconfirmed in the application data.

## Cinematic refinement

Portrait tablets below 1024px use the same stacked composition as phones. Measured copy height reserves the product region, including at 360 x 640. The detail close-up is reserved for wider screens; compact views retain a whole-product composition. Fixed navigation keeps purchase and the bag accessible. The ivory purchase preview begins with lightweight matched SVG artwork; Inspect in 3D activates the shared procedural model on demand. The title hierarchy, existing fonts and palette remain intact.
