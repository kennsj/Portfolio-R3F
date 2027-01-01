# Portfolio runtime audit

## Findings and changes

| Before | After | Why |
| --- | --- | --- |
| The first paint depended on a remote font stylesheet. The hidden header waited for scene readiness or 3.5 seconds, then all fonts. | The same Latin Hanken Grotesk variable face is preloaded locally with its OFL licence. Only that face gets a head start, bounded at 120 ms. The navigation mounts with the header. | WebGL, the KP API, project photos and unrelated font loads cannot gate the H1. The logo and links exist when the timeline captures them. |
| The two live H1 masks fed a 116% × 195% SVG filter with two blurs, turbulence, displacement, transfers and merges. | Native HTML ink and the 19 expanding spots remain. A temporary 40-samples-per-em light layer uses a glyph snapshot, precomputed gradient noise, three box passes per blur and a lookup for falloff. | The soft light no longer invalidates a Retina-sized filter graph every tick. The original 2.2 s timeline, random phases, light trails, focus and narrow-screen treatment remain. |
| Each featured photo mounted two SVG images and ran two two-octave turbulence and displacement pipelines, a changing blur and a repeated mask. React reconciled this tree on every frame. | The decoded responsive image supplies a sharp layer and a 320-pixel-wide refraction field. The gradient noise and fold offsets are built once. The same ten moving regions mask the sharp image over the refraction, then mask the group again. | Reveal D retains the 18% trigger, 1.4 s progress curve, organic folds and anisotropic blur. The temporary layer leaves on completion, exit, reduced motion, error or unmount. No React state changes per tick. |
| GSAP ScrollSmoother and ScrollTrigger, R3F and each active photograph scheduled independent updates. | GSAP drives the UI and active reveals at browser cadence. R3F advances on the same ticker at about 30 Hz with elapsed seconds. The background stops in hidden tabs. | No global FPS cap. Lenis is absent. Section detection still coalesces scroll and resize reads into a single pending animation frame. |
| The renderer used up to 1.5 DPR and full-size half-float composer targets. | The background alone uses at most 1 DPR and about 1.5 million pixels. MSAA remains off and the composer skips depth for its single surface. | At 1512 × 982 the drawing buffer and each full-size target fall from 2268 × 1473 to 1512 × 982, 56% fewer pixels. One RGBA16F surface falls from about 25.5 to 11.3 MiB before driver overhead. |
| Texture loading could upload both maps again on configuration or resize. KP changes rebuilt the composer's children. | Both maps load together. Only changes to wrap mode request an upload. Repeat and offset changes are uniform updates. The KP control updates the wave uniform locally. | The instrumented startup recorded four 1000 × 600 texture storage calls before and two after. The panel observed two draws and three resident Three textures on this path. |
| Metadata reads alternated with GSAP writes. A one-second clock update rerendered the whole header. Heading words and hidden previews requested permanent layer promotion. | Geometry is read before animation writes, the clock updates its own component, and permanent hints were removed. The canvas entrance ends without a persistent brightness filter. | Reduces opportunities for synchronous layout and idle compositing. No per-character H1 tweens were present. Other heading reveals split words, and the pinned About text retains its scroll-linked word blur. |

## What reproduced the Safari symptom

On the original production build in macOS Playwright WebKit, the H1 started at 1.27 s and the header visibility changed at 1.45 s. The H1 still had its temporary filter at 40 s. Consecutive frame intervals reached 1.29–1.38 s. The installed GSAP ticker treats a gap over 500 ms as 33 ms of animation time by default. Repeated expensive paints can therefore stretch a 2.2 s reveal over tens of seconds. No global lag smoothing settings were changed.

With WebGL unavailable the old H1 still averaged 546 ms per frame over a nine-second observation. Suppressing the masks alone left 517 ms. Suppressing the H1 filter with WebGL still running yielded 34 ms average and 36 ms p95. This isolates the filter graph as the main reproducible problem. These tests do not assign a precise share to individual filter primitives. Desktop WebKit returned false for the touch-callout feature test. The CSS mask workaround remains in [aurora-text-reveal.ts](../src/app/components/Layout/Header/aurora-text-reveal.ts#L259).

The optimised WebKit run started the H1 at 440 ms, made the header visible at 647 ms, created the GL context around 751 ms and submitted the first draw at 902 ms. The first observed compiler call was at 868 ms. That interval includes other setup and cannot establish GPU compile time. There was an 88 ms frame near first draw. With the background chunk held indefinitely the H1 still finished at 2.54 s from navigation. A separate dev run kept the font request pending and the intro still completed. The evidence favours removing startup dependencies over adding an extra shader warmup pass.

## Production measurements

Representative single runs of Vite builds from commit `872d416` and the working tree, served from local files to fresh automated browser pages at 1512 × 982 CSS pixels and DPR 2. The baseline used the same locally supplied Google Fonts face. External API and analytics requests were blocked. A page probe sampled requestAnimationFrame intervals during the temporary H1 and first project layers, observed DOM changes and timed decode and GL calls. The project was brought into view after the hero. Values are rounded milliseconds, including intervals crossing the start of a phase. They measure callback cadence, not guaranteed display presentation, network performance or physical Safari.

| Engine and phase | Original mean / p95 | Revised mean / p95 | Revised longest interval |
| --- | ---: | ---: | ---: |
| WebKit 26.5 H1 | Incomplete at 40 s | 34 / 45 | 109 |
| WebKit 26.5 project | 561 / 841 | 33 / 34 | 46 |
| Chromium with ANGLE Metal H1 | 51 / 292 | 9 / 9 | 175 |
| Chromium with ANGLE Metal project | 33 / 200 | 9 / 9 | 75 |

The WebKit project baseline used the H1 filter override so the project could run alone. It delivered just three frame samples, making its p95 the maximum. The image decode promise took 22 ms before and 26 ms after. Slow image formation persisted long after decoding in the original. Revised WebKit delivered 44 samples over the first image reveal. The revised H1 lasted 2.18 s and the first project layer 1.42 s.

The WebKit harness also ran around 30 Hz with all three effects off. It cannot verify the 16.7 ms target. Chromium reported an Apple M1 Pro Metal renderer. Separate software-rendered SwiftShader trials showed substantial contention from WebGL even with a reduced buffer. The measurements do not prove a particular MacBook's performance. Stable resolution limits avoid repeatedly reallocating composer targets or treating a browser cadence limit as GPU pressure.

The aurora still uses the 64 × 64 subdivided physical plane, vertex displacement and fragment normal sampling, ambient and directional lighting, two point lights and one combined noise, vignette and sine-wave UV pass. The fixed background is still visible behind sections, including the dimmed work section. Hiding it on scroll would lose the pointer, scroll and KP response. Remaining costs include first GL use, full-size photo compositing, CPU blur during simultaneous reveals, the About word blurs and mask updates. The new noise and blur approximate the original filters. Fine grain, light boundaries and refraction pixels can differ.

## Physical verification

1. Start `npm run dev` and press **P** on the home page. Leave it open and choose **Apply & reload** to capture the whole entrance. The three checkboxes are independent and persist for this tab. Re-enable all three after testing. No panel code or storage flags are included in the production bundle.
2. Compare all effects enabled with separate reloads disabling just Aurora, H1 or Images. Keep browser zoom, window size and power mode constant. Record H1 start, first GL draw, phase p95, >50 ms intervals and GL resolution. The panel samples the GSAP ticker, reports the last 120 intervals and keeps phase p95 while open. Hiding it stops sampling.
3. Scroll through both images at normal speed and rapidly reverse direction. Check the counter returns to zero, the photos resolve without a sharpness jump, and the shapes still refract. Check the two lines of the name during formation on iOS, including the stroked Ø. Test hover, KP changes, resizing, tab switching and reduced motion.
4. Confirm in a production preview with Safari Web Inspector closed for the first pass. Use the Timelines recorder in a separate pass to locate remaining long paints and startup tasks. Compare with Chrome on the same machine. The goal is consistent 16.7 ms UI frames or faster, with a separate 33.3 ms background cadence.

## Checks and verdict

Production build and whitespace checks passed. WebKit checks covered individual flags, navigation timing, GL and font delays, reduced motion, resize, offscreen disposal and a 390 × 844 viewport. A separate narrow WebKit run explicitly exercised the touch-callout branch and verified the changing CSS gradients and final unmasked ink. Real iOS and desktop Safari still need visual verification. The project's lint command lacks an ESLint configuration. TypeScript 5.9.3 with an ES2022 target reported the same four existing routing errors on the baseline and revised tree.

**Approve for physical validation.** The long WebKit stall was reproducible and resolved in this harness. Occasional startup and first-image gaps remain. Sustained 60 FPS in Safari on the target MacBook is unverified.
