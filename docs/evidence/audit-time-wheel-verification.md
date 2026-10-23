# Audit 3D time wheel verification

> Historical implementation record. The reference-based package integration below
> supersedes the custom engine described in this first section.

Date: 2026-10-23. Scope: time-selection interaction inside the existing shared
DateTimePicker, retaining its compact right-hand time panel and mobile tabs.

## Design and implementation

Applied design-taste-frontend's preservation / transform-only motion guidance and
ui-ux-pro-max's keyboard alternatives, touch interaction and reduced-motion
guidance. This admin control uses BHMS tokens, typography and radii; marketing-page
and theme-replacement guidance is outside this scoped redesign. Design variance 3,
motion intensity 5 for the drums, visual density 6. No dependency was added.

- Added TimeWheel, a leaf component with 220px drums and 44px center snap points.
  Face geometry uses rotateX and sine/cosine Y/Z coordinates under perspective,
  with depth attenuation and a fixed selection band. This is actual cylindrical
  projection, not fading a flat list. No visible time-column scrollbar remains.
- Native scrolling owns mouse/trackpad/touch inertia and mandatory CSS snapping.
  The browser determines its kinetic easing; no duplicate JavaScript physics loop
  competes with native input. Programmatic selection uses native smooth scrolling.
  [MDN scroll snapping](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/scroll-snap-type)
  and [3D transform behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-style)
  informed the implementation.
- Nearby faces receive batched transform/opacity writes via requestAnimationFrame
  and refs. Continuous motion does not update React state. Will-change is limited
  to visible faces; timers, frames and native listeners are cleaned up on unmount.
- Spinbuttons expose current/min/max values. Arrow keys, PageUp/PageDown, Home/End,
  two-digit entry and tapping a curved value provide alternatives to swiping.
  Selection clamps at 00/23 and 00/59 without changing the date.
- Reduced motion switches to flat geometry and instant programmatic selection.
  Existing direct date/time typing, Today/Now, UTC+07:00 conversion, validation,
  explicit Apply, cursor/authorization boundaries and API values are preserved.
- Closing/blur flushes the current drum position; unfinished programmatic motion
  retains its intended target. Hidden mobile panels retain their selected values.
- Added controlled and disabled TimeWheel Storybook examples.

## Verification

- Focused Vitest: 61 tests passed across picker, Audit filters and workflows.
  Includes bounds, numeric keyboard selection, unchanged timezone/request behavior,
  Strict Mode cleanup/reopening, mid-spin closing and disabled empty-date controls.
- Application/tooling type checks and changed-source ESLint passed.
- Targeted Chromium: four responsive calendar cases passed at
  375/768/1024/1440px, including desktop/right-hand geometry and mobile tabs.
- Two new Chromium checks passed: mouse wheel, curved-value tapping, native touch
  swipes through CDP, exact snapping/bounds, no page scroll/history request before
  Apply, a computed matrix3d in normal mode and flat/instant reduced-motion mode.
  Mid-spin closing retained the selected target. Inspected the 3D screenshot.

An initial new scrollend-listener cleanup path failed under Strict Mode and opened
BHMS's render-error boundary. Fixed the listener registration/cleanup and added a
Strict Mode regression case; the subsequent focused and gesture runs passed.

Mock browser evidence is separate from authenticated backend acceptance. No claim
of measured 60 FPS on physical devices, Safari/iOS touch certification, manual
screen-reader acceptance, full WCAG, hosted CI or deployment is made. Native
kinetic easing can differ across browsers. The implementation avoids per-frame
React renders and layout animation, but hardware/device profiling remains needed
for a sustained frame-rate claim. Existing staged work is preserved; this change
was not staged or committed.

Final affected Chromium suite: all 21 journeys passed on the final application source, including 375/768/1024/1440px. Inspected the normal 3D drum screenshot; normal mode uses cylindrical projection, while reduced-motion mode is intentionally flat.

Final quality gates passed: TypeScript/Vite production build, Storybook manager and
preview build (including the new TimeWheel examples), 38 architecture-boundary
checks, 40 production-artifact files and git diff --check. Existing Browserslist,
Vite CJS, Storybook asset/telejson and chunk-size advisories remain. Inspected the
final 375px time-tab and reduced-motion screenshots as well as normal 3D mode.

## Reference package integration (2026-10-23)

> Historical bounded-clock integration. The Infinite 3D update below supersedes
> its bounded selection and keyboard/reset implementation details.

This section supersedes the custom wheel engine above. The user explicitly
approved adding one dependency and a shared BHMS wrapper after reviewing the
[Chanh Dai reference examples](https://chanhdai.com/components/react-wheel-picker#examples).
Installed exact-pinned `@ncdai/react-wheel-picker@1.2.3`, MIT, with React 18 peer
support and no runtime dependencies. Package/lock changes add this package only.
Reference implementation and API:
[official repository](https://github.com/ncdai/react-wheel-picker),
[getting started](https://react-wheel-picker.chanhdai.com/docs/getting-started).

Applied design-taste-frontend's audit-first preservation and ui-ux-pro-max's
keyboard, touch and reduced-motion guidance. Registry Tailwind 4/Zinc styles were
adapted to existing BHMS/Tailwind 3 semantic tokens, radii and typography.

### Implementation

- Shared `components/ui/wheel-picker` encapsulates primitive imports, CSS and
  controlled string/number options. The package owns 3D cylinder transforms,
  requestAnimationFrame easing, inertia, wheel/mouse drag and native touch input.
  Removed the previous custom TimeWheel physics and CSS; its remaining adapter
  constructs bounded clock values and uses the shared component.
- Keep the existing compact calendar/time split and mobile tabs. Drums are 223px
  high with 44px selection rows and no scrollbars. Generic consumers may use
  infinite mode; Audit remains bounded to 00–23/00–59 without date carry.
- The wrapper supplies labelled listboxes, one semantic option per value, active
  descendant and selection state, error descriptions, disabled options, typeahead,
  Home/End, Page keys and grouped Left/Right navigation. ArrowDown selects next,
  ArrowUp previous. Selection values stay separate from business labels.
- The primitive exposes no arbitrary ARIA/ref/disabled/reduced-motion props.
  Documented data-rwp hooks are isolated in the exact-pinned adapter to label its
  actual focus target, hide duplicate visual labels and read pending positions.
  Upgrades must retest these assumptions. Guard callbacks after teardown and end
  interrupted drags. Closing/blur retains the nearest visible value; immediate
  keyboard selection retains its intended value when closed or reopened.
- Reduced motion uses a flat, static alternative with immediate keyboard, wheel
  and touch selection; it does not start the package's kinetic animation. Selection
  is controlled and no continuous frame loop updates React state.
- Added bounded/looping/disabled/error shared stories and retained time examples.
  Existing timezone, Today/Now, month/year selection, validation, API payloads and
  Audit's explicit Apply workflow remain in their current layers.

### Verification on final source

- Focused Vitest: **66 passed** across shared wheel (5), date/time picker (8),
  Audit filters (10) and workflows (43). Includes disabled-option skipping in both
  directions, numeric values, looping, group focus, typeahead, reduced motion,
  Strict Mode, drafts, unchanged URL resets and request serialization.
- Affected Chromium suite: **22 passed**, one worker. Covers 375/768/1024/1440px,
  keyboard-only controls, 200% reflow geometry, route/detail/context restoration,
  mouse wheel, mouse drag, CDP touch swipes, bounded values, computed matrix3d,
  reduced-motion fallback, and closing/reopening during a held mouse drag with
  no page errors. Time edits did not request history before Apply.
- Application/tooling type checks and changed-source ESLint passed. Production
  TypeScript/Vite build, **38 architecture checks**, and **40 production-artifact
  files** passed. Storybook and final whitespace results are recorded below.
- Inspected desktop 3D and mobile 375px screenshots; drums stay in the intended
  panel, and the responsive overlay remains usable. Reduced-motion mode is covered
  by the browser assertions and screenshot.

The first reduced-motion browser assertion expected an empty data attribute; React
renders it as true. Corrected that test assertion; the final suite passed. Initial
unit focus calls produced React act warnings; wrapping programmatic focus removed
those warnings in the final 66-test run. Existing hydration/Browserslist advisories
remain unrelated to the wheel adapter.

Evidence uses the local MSW backend. Authenticated live backend acceptance,
physical iOS/Safari testing, manual screen-reader acceptance and measured 60 FPS
are not claimed. No code was staged or committed; unrelated staged work remains.

Final Storybook manager/preview build and `git diff --check` passed. The build
includes the shared WheelPicker and TimeWheel examples. Existing Vite CJS,
Storybook font/telejson and bundle-size advisories remain.

## Infinite 3D update (2026-10-23)

Enabled the approved infinite clock interaction using the same exact-pinned
`@ncdai/react-wheel-picker@1.2.3`. No dependency was installed or upgraded in this
update. Applied design-taste-frontend's preservation guidance and ui-ux-pro-max's
drag alternatives, keyboard, touch and reduced-motion guidance, with variance 3,
motion 5 and density 6. Existing BHMS typography, ocean-blue semantic tokens and
compact date/time layout are retained.

### Behavior and implementation

- TimeWheel supplies 24 hour options and 60 minute options once, and enables the
  primitive's infinite mode. Generic shared wheels remain bounded by default.
  Columns wrap independently, preserving the other field and calendar date.
- The library owns cylindrical rotateX/translateZ geometry, inertia, interpolation,
  mouse wheel/drag, touch swipes and visible-value click hit testing. Added 600px
  perspective directly to the wheel viewport and a 12%/88% mask. Drums remain
  223px high with 44px selection rows, right-hand desktop placement and mobile tabs.
- Normal arrows and typeahead now use library animation. Page keys, Home/End and
  group focus remain BHMS keyboard extensions. Reduced motion keeps the immediate
  flat alternative, including modulo wrapping and disabled-option skipping.
- Kept the shared public interface controlled, but let the primitive store its
  own internal selection. Its memoized 1.2.3 handlers can retain the initial
  controlled-value setter and suppress callbacks when returning to that value.
  A keyed local group reinitializes only on explicit jumps, external resets,
  finalization or panel/motion changes. Normal motion preserves engine identity.
  Local group teardown releases the library registry of wheel roots.
- Space normal keyboard delivery by one animation frame. The primitive does not
  retain its initial RAF id, so rapid inputs otherwise can start competing
  animations before cancellation becomes effective. This is a discrete input
  queue, not another animation/physics loop. Cancel queued inputs on reset/unmount.
- Pending-position sampling rounds then normalizes modulo canonical option count.
  Generation guards reject callbacks from replaced engines; focus is restored
  after explicit jumps. Semantic options remain canonical and visual duplicates
  remain hidden from assistive technology. Closing during drag retains the visible
  value and ends the interrupted gesture.
- Today/Now, month/year browsing, timezone conversion, validation, draft Apply,
  request query casing/serialization and API contracts remain in existing layers.
  Added hour-midnight and minute-boundary Storybook examples.

### Verification

- Focused tests: **70 passed** (9 shared wheel, 8 date/time picker, 10 Audit
  filters, 43 workflows). Includes repeated revolutions, disabled choices across
  boundaries, return to initial selection, external resets, negative/repeated
  pending positions, reduced motion, independent clock fields and request behavior.
- Unit harness aligns RAF callbacks with the global performance clock; jsdom and
  Vitest expose differing clock origins, unlike the browser. Assertions wait for
  actual package animation completion rather than bypassing its engine.
- Inspected the desktop boundary screenshot: curved 23 above centered 00, with
  01 below; neighboring values rotate in opposite directions and recede in depth.
  Browser assertions verify face rotation, foreshortening, viewport perspective,
  semantic option counts and no DOM growth across two full hour revolutions.
- Initial new browser failures used lowercase fromUtc instead of the existing
  HTTP key FromUtc. Corrected the assertion without changing serialization.

Final browser and build results are recorded below. Evidence is local/MSW-backed;
authenticated backend acceptance, physical iOS/Safari certification, manual screen
reader acceptance and sustained 60 FPS are not claimed. Unrelated staged work is
preserved, and this update is not staged or committed.

Final results on the completed source:

- **25 Chromium journeys passed**, serially with one worker, including
  375/768/1024/1440px, 812x375 landscape, 200% reflow, both independent clock
  boundaries, mouse drag and native CDP touch across the seam, direct curved-value
  selection, two complete hour revolutions, and unchanged FromUtc payloads.
- Application/tooling type checks, changed-source ESLint (no warnings), production
  TypeScript/Vite build, **38 boundary checks**, **40 production artifact files**,
  Storybook manager/preview build and `git diff --check` passed.
- Inspected final desktop, 375px mobile and landscape seam screenshots. Short
  landscape viewports use the existing scrollable popover; desktop retains the
  right-side time columns and mobile retains the date/time tabs.
- Existing Browserslist, Vite CJS, Storybook font/telejson and chunk-size advisories
  remain. No sustained frame-rate or physical-device certification was inferred
  from these builds or Chromium results.

## Static 3D under reduced motion (2026-10-23)

The user selected static 3D with immediate selection and no inertia. This supersedes
the previous flat reduced-motion presentation. The existing localhost:3000 Vite
server was verified to serve the current shared wrapper and infinite TimeWheel;
the reported flat appearance matched the earlier intentional fallback.

- Enabled wheels now render the same package-owned 3D geometry in both motion
  modes. Under reduced motion, native animated gestures are blocked. Immediate
  choices reinitialize the primitive at the selected value without scheduling
  its animation. No new geometry/physics implementation or dependency was added.
- Stable host pointer capture supports mouse/touch dragging across primitive
  replacements. Clicking uses the existing projected visible face rectangles.
  A non-passive capture wheel listener prevents page scrolling and bypasses the
  primitive's inertia. Normal-motion interactions retain the existing engine.
- Motion-preference changes preserve focus and committed selection. Empty-date or
  disabled wheels retain their neutral placeholder. Canonical options, independent
  wrapping, validation, timezone, API serialization and explicit Apply remain.
- Updated the component test to verify package geometry and that immediate
  reduced-motion keyboard changes schedule no animation frames.
- Reduced-motion Chromium checks passed at 375px and 1440px, including keyboard,
  mouse drag, native CDP touch, direct curved-face clicks, wheel selection, wrapping,
  stable transforms after release, switching motion modes, focus restoration and
  no history requests before Apply. Test hit targets are reacquired after remounts.

Final regression/build results follow below. These are local mock-backed checks;
the user's existing browser tab was not connected for direct inspection. No OS or
browser accessibility setting was changed. Physical device and live-backend
acceptance remain outside this verification.


## Direct library integration (2026-10-23, current)

Supersedes all custom engines, gesture adapters and static-3D approaches above.
The user requested direct reference behavior with light BHMS styling and removal
of obsolete implementations.

- Reduced the shared wrapper from over 600 lines to about 195. Removed pointer,
  mouse/touch/wheel interception, keyboard replay, custom hit testing, per-selection
  remounts, custom perspective/mask CSS and the separate reduced-motion engine.
  Deleted wheel-picker.css. The official wrapper now groups the hour/minute wheels.
- Reuse package CSS and reference defaults: visibleCount 20, row height 30,
  scrollSensitivity 5 and dragSensitivity 3. BHMS only styles semantic colors,
  type weight, radius and focus ring. Audit still enables independent infinite
  columns, and the desktop/mobile calendar layout remains.
- Retained labels/errors, inert disabled controls, canonical ARIA options, pending
  value reads and a small external-reset adapter. Internal primitive state avoids
  the confirmed 1.2.3 stale controlled-value callback; native input is untouched.
- Reduced motion retains library geometry and uses finite high sensitivity through
  public props for near-immediate settling. It does not guarantee zero RAFs. Rapid
  typeahead behavior remains upstream; no local animation/keyboard engine is added.
- Removed tests tied to obsolete BHMS Home/End/Page extensions, custom geometry,
  static gesture implementation and replay queue. Retained business and integration
  coverage and added direct-library wrap checks.

Verification: application/tooling type checks and changed-source lint passed.
Nine current component tests passed; 53 Audit filter/workflow tests passed in the
preceding focused run. Five Chromium checks passed: calendar at 375/768/1024/1440px
and direct 23-to-00-to-23 navigation without applying history filters. Production
build, 38 architecture checks and 40 production-artifact checks passed. Inspected
the desktop direct-reference screenshot. Final reduced-motion/Storybook results
are appended below. This is local mock evidence, not physical-device or live
backend certification. Existing staged work is preserved.

Direct reduced-motion wrap check also passed, retaining the package's 3D DOM. Storybook manager/preview build passed. A final teardown guard was made Strict Mode safe and the shared component checks were rerun. Existing build advisories remain.


## Motion tuning after direct integration (2026-10-23)

Removed the extreme 1,000,000 sensitivity override: it produced approximately 1ms
settling under reduced motion and made the website appear to jump between values.
Reduced motion now uses scrollSensitivity 100 and dragSensitivity 30 (short settling,
about 100ms per wheel step). Normal scrollSensitivity is 3 instead of 5 for softer
settling. The library still owns every gesture and animation. Preserve its 3D
context through the label container with transform-style: preserve-3d.

Added continuous-wheel browser checks in both motion modes: the actual wheel node
must survive repeated input and settle at an integral option position. No new
capture handlers, remount strategy or custom animation loop was introduced.
Physical-device smoothness and measured frame-rate are not inferred from assertions.

Motion tuning verification: four Chromium checks passed (direct normal/reduced motion and continuous input in both modes); nine component tests, application/tooling type checks, changed-source lint, production build and whitespace checks passed. Inspected the reference-wheel screenshot. Browser assertions establish node continuity and exact settling, not absence of every dropped frame on the user's device.
