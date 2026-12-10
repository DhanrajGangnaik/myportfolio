# Local design comparison

[A · Original homepage](http://localhost:3000) and [B · Experimental homepage](http://localhost:3101) run independently. To reopen B after stopping the session, run `./experiments/cyber-gothic/preview.sh` from the working repository. The launcher copies the current application and installed dependencies into a fresh temporary directory and applies the typography patch there. A remains the normal application entry point.

## Design

The first name, biography heading, journal index heading, first line of the contact heading and footer signature use UnifrakturMaguntia. The original licensed font binary and its SIL Open Font License 1.1 notice are in the preview bundle. The local specimen compares the same text in UnifrakturMaguntia, Pirata One and Germania One. UnifrakturMaguntia gave the capital D a pronounced counter and the lowercase h and j distinct descenders at the actual display sizes. [Font license](https://raw.githubusercontent.com/google/fonts/main/ofl/unifrakturmaguntia/OFL.txt)

The surname retains Clash Display and its cyan period. A small engraved ending attaches to existing section rules. Hovering the first name briefly separates its edges. The effect lasts 520ms and respects reduced motion. Contact uses the original words in a mixed-case, two-line composition. Mobile stacks the name above the existing media. The comparison screenshots use an identical paused media timestamp and reduced motion for a stable comparison. Playback and hover were also checked live.

## Verification

| Check | Result |
|---|---|
| A/B hero geometry | Identical media bounds and blend mode at 320, 390, 580, 581, 768, 1440 and 1920px. Both rendered name lines clear the video rectangle in B. |
| Source integrity | Byte comparison of hero assets and player, monogram assets and component, and ecosystem implementation passed. Hashes are recorded in preserved-files.json. |
| Portfolio regression | Chromium, Firefox and WebKit passed navigation, content and responsive checks at widths from 320 to 2560px. Automated accessibility checks reported zero violations on the homepage, journal index and tested article in all three engines. |
| Hero artwork, blending and scroll suites | Existing playback, offscreen pause, reduced motion, blend and scroll checks passed. |
| Ecosystem regression | Geometry and animation suites passed. Firefox desktop interaction suite exercised all 69 technology hovers, pathway hover, domain switching and cleanup. Mobile Chromium focused selection and touch suite passed. |
| Preview motion | Chrome observed the first-name hover animation, recovery and reduced-motion behavior. Over 180 live desktop frame intervals the median was 16.7ms and the 95th percentile was 16.8ms. |
| Build and static checks | TypeScript and production build passed. Lint reported zero errors and one existing warning in generated content collections. |
| Preview restart | Validated the saved launch script from a fresh copy on a temporary port. |

The live preview source delta is in experiments/cyber-gothic. Mobile checks used emulation. No separate concept-image attachment was visible in this session, so the typography study followed the written direction and approved DG artwork.
