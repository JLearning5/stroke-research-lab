# StrokeLab design and research log

## Starting point

The source directory contains a saved Kaggle notebook, fitted model artifacts, reports, and figures. It has no web entry point, running API, or supplied web design. StrokeLab is a new presentation and inference layer in a separate directory. The comparison baseline is a notebook and separate image files.

## Reference research

Visits began on 27 November 2026 in the Codex in-app browser. Live site findings describe the observed page or control. The desktop Chrome fallback timed out on the mobile visit. Native Computer Use was able to restore Chrome from its minimized state, then stopped when it could not confirm the URL during the live data-visualization revisit. The complete two-surface research gate remains unverified.

| Area and entry | Live reference and observation | Application to StrokeLab |
| --- | --- | --- |
| [Product Honors](https://www.awwwards.com/honors/winners#product) · [Agrumea Farm](https://www.awwwards.com/sites/agrumea-farm) | [Live](https://www.agrumeafarm.it/en). A single invitation leads into a media-heavy, scroll-driven product story. | Keep one prominent model-lab action and put research detail behind ordinary scroll and links. |
| Product Honors · [LiDAR Drone Scanning](https://www.awwwards.com/sites/lidar-drone-scanning) | [Live](https://drone.riotters.com/). Opened the menu control and inspected the Gear section’s compact technical measurements. | Use a field of marks for the lead data story and concise numeric readouts beneath the hero. Omit the heavy preloader and the pinned 3D sequence. |
| [Business & Services Honors](https://www.awwwards.com/honors/winners#business-services) · [SANTAL](https://www.awwwards.com/sites/santal) | [Live](https://santalarch.com/). Short lead statement, direct section labels, and large breaks between the studio narrative and featured projects. | One argument per section with a stable navigational rail. |
| Business & Services Honors · [Why Zero](https://www.awwwards.com/sites/why-zero) | [Live](https://why.zero.university/). A custom numeric loading sequence and repeated scale markers establish a distinct visual world. | Carry the numeric vocabulary into real measures and chart axes. Avoid initial loading choreography. |
| [Typography Honors](https://www.awwwards.com/honors/winners#typography) · [project://cult](https://www.awwwards.com/sites/project-cult-1) | [Live](https://project-cult.digital/). Display lettering changes scale sharply above compact project annotations, with multiple moving media surfaces. | Scale the display face independently from labels and table text. Keep movement quiet in the lab. |
| Typography Honors · [a-lign studio](https://www.awwwards.com/sites/a-lign-studio) | [Live](https://www.a-lign.studio/). Rendered desktop hero shows a large, legible statement, restrained color, and a single high-contrast action. The process and principles sit downstream. | Give the title room to wrap naturally. Keep the primary action visible on both desktop and mobile. |
| [Mobile & Apps](https://www.awwwards.com/websites/mobile-apps/) · [Tirus](https://www.awwwards.com/sites/tirus-voice-notes-tasks), [The Way](https://www.awwwards.com/sites/the-way-meditation) | Entry pages opened. [Tirus](https://tirus.app/) and [The Way](https://thewayapp.com/) returned in-app rendering timeouts during capture. Chrome fallback also timed out for Tirus. | These mobile visits provided no verified design patterns. StrokeLab uses a compact disclosure navigation and a single-column lab at narrow widths. |
| [UI Design](https://www.awwwards.com/websites/ui-design/) · [Tirus](https://www.awwwards.com/sites/tirus-voice-notes-tasks), [Treeunfe](https://www.awwwards.com/sites/treeunfe) | [Treeunfe live](https://www.treeunfe.com.br/). Its lead question routes readers to distinct product modes, followed by a deeper tour. Tirus blocked as above. | Let visitors jump from the home page to testing, evidence, and data context. |
| [Data Visualization](https://www.awwwards.com/websites/data-visualization/) and [Interaction Design](https://www.awwwards.com/websites/interaction-design/) · [Degrees of Consequence](https://www.awwwards.com/sites/degrees-of-consequence), [The Exponential Edition](https://www.awwwards.com/sites/the-exponential-edition) | [Degrees live](https://degreesofconsequence.com/) displays a value with units, a source and a unit control. [Shopify live](https://www.shopify.com/editions/fall2026) groups a dense catalogue by topic and offers search. | Pin the metric’s denominator and provenance beside the visualization. Use a metric selector for comparisons and a local dictionary search. |

## Design system and implementation

The forest rail anchors a warm off-white workspace. Mint denotes active controls and browser inference. Amber denotes observed positive cases or a defined caution. Neutral colors support grid lines, training context and muted marks. An Instrument Serif display face contrasts with Manrope interface text and tabular numerals.

The overview uses an original data-driven canvas showing one mark per held-out case, grouped by aggregate label. It embeds no row-level data. Its text equivalent reports the denominator and both classes. The visual is static and draws from a deterministic seed for ornament placement. The results page uses always-labelled metric bars, an actual-by-predicted confusion matrix, and study figures with expandable full views. Purple or green chart details inside the study figures retain their original legends.

Desktop has a fixed navigation rail and an overview split between title and visual. Tablet docks the navigation across the top. Mobile uses a keyboard-operable menu, collapses wide columns, and gives matrix and model controls full width. Buttons and links provide hover, visible focus, pressed and current states. The lab announces pending, result and retry states, and invalidates the current result after edits. The data dictionary includes an empty-search state. Filter and card changes use short ease-out transitions and respect reduced-motion settings.

The copy names the study operation and the evidence it acts on. “Run model” initiates a computation. “Below threshold” states the model’s comparison on the displayed score scale. Visible qualifiers identify the dataset split, the metric’s denominator, and the use of fictional profiles. The interface uses 160 ms transitions for control feedback and 320 ms for changing bar lengths. The loading indicator pulses until inference settles. Reduced motion suppresses both effects.

| Surface | Ready and interaction | Pending, empty and exceptional states |
| --- | --- | --- |
| Navigation | Selected route uses a tinted surface and `aria-current`. Mobile menu reports expansion and returns focus on Escape. | Menu is collapsed at narrow widths until requested. |
| Lab form | Native keyboard focus, labelled fields, pressed preset indicator, per-field validation and reset. | Form is inert during startup. Run is disabled during inference. Required values must be complete. |
| Lab output | Score, saved threshold and text comparison update together. | Awaiting, running and retry states have distinct text. An edited input clears the prior score. |
| Charts and evidence | Ranked bars use a common 0–1 scale with numeric labels. The matrix distinguishes correct cells from errors by text and color. | A failed evaluation download exposes a reload action. Figures retain text alternatives and a full-size link. |
| Dataset search | Filtering updates both the visible table and the accessible match count. | A no-matches entry tells the reader how to recover. |

## Material inventory

| Asset | Source and terms | Use |
| --- | --- | --- |
| Manrope | [Google Fonts source](https://github.com/google/fonts/tree/main/ofl/manrope), SIL OFL 1.1 | Self-hosted variable Latin WOFF2, 24 KiB. |
| Instrument Serif | [Google Fonts source](https://github.com/google/fonts/tree/main/ofl/instrumentserif), SIL OFL 1.1 | Self-hosted Roman and italic Latin WOFF2, roughly 42 KiB combined. |
| Interface icons | [Lucide](https://lucide.dev/license), ISC license | Local named UI icons with a 24 × 24 view box. |
| Study curves and training charts | Supplied local figure exports, converted to WebP for the educational showcase | Seven aggregate figures. Up to 1720 × 1160, about 23–67 KiB each. |
| Overview illustration | Original canvas code, based on notebook aggregate test counts | Production. No external photographs, video, sound, or 3D files needed. |

No third-party gallery media or brand assets were reused.

## Browser verification

Playwright in Chrome exercised five pages at 1440 × 1000, 768 × 1024, and 390 × 844. It covered both inference models, required fields, preset changes, label and picture selectors, data dictionary search, keyboard dismissal of mobile navigation, and recovery from an interrupted model download. Screenshot checks covered the sidebar-to-mobile-menu change and the comparison cards, model output and class-balance visual. The original notebook required a separate evaluation CSV and figures. The app brings these views into one navigable interface and adds browser inference.
