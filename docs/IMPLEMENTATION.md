# Engineering portfolio — kitsch edition

## Implemented

The existing Next.js 16 / React 19 application and MDX content pipeline are retained. Following the requested style change, the homepage uses a kitsch palette of pink, cobalt blue, butter yellow and mint, with oversized serif headlines, sticker labels, checkerboard accents, tilted exhibit frames and bold shadows. The locally hosted Cormorant Garamond display font is retained; body and technical information use legible system sans-serif text. The compressed Latin display font is approximately 88 KB; its OFL license is included.

The new interface includes an original DG seal and favicon, a procedural SVG orrery, technical engravings, biography and education, six discipline chapters, three expandable public project records, an interactive conceptual lab, two ongoing lab records, a journal, future interests and correspondence links. Diagrams disclose their conceptual nature. Native disclosures keep project records usable without custom interaction scripts. The mobile menu supports Escape and large touch targets. Reduced motion disables animation, mobile simplifies the instrument, and IntersectionObserver pauses it outside the viewport.

Homepage and article metadata, canonical URLs, Person/WebSite/BlogPosting structured data, sitemap entries and social previews reflect the updated profile. The broken portrait reference and unsupported social handle were removed. No portrait was supplied or substituted.

## Content evidence and decisions

Public project titles, technologies, dates, repository links, education and contacts come from `src/data/resume.tsx`. Three public project repositories and the GitHub profile returned HTTP 200 during validation. LinkedIn returned HTTP 999 to the automated request; its existing URL is retained but needs a human signed-in check. The mailto address is preserved; email delivery was not tested.

The data-platform journal note is retained with its original publication date. Two existing MDX samples credited to John Doe remain on disk but are excluded through `src/data/journal.ts`. Their article URLs return 404. No new article or publication date was invented.

AI content is limited to the existing GPU/model-gateway/inference project. There is no claim of fine-tuning, LoRA, QLoRA, distributed model training, completed blockchain work or security auditing expertise. Blockchain, robotics, embedded systems and electronics are explicitly interests or learning directions. Education dates are preserved without asserting graduation. Existing project completion statuses were not established, so the archive uses “Documented implementation”; the two existing ongoing projects use “In development”.

Case-study objectives, engineering considerations and design takeaways are editorial interpretations of the existing project descriptions, rather than new measured results or independently verified deployment claims. Detailed failure logs, quantitative outcomes and personal retrospective lessons were unavailable and were not fabricated.

## Validation executed

- Baseline: production build passed after retrying the existing remote font fetch with network access. Baseline lint passed with one generated-file warning; TypeScript passed. There was no existing test script or test suite.
- Final production build: passed. `artifacts/build.txt` contains the output.
- Final lint: zero errors, one pre-existing generated-content warning (`import/no-anonymous-default-export`). See `artifacts/lint.txt`.
- Final TypeScript: passed, no diagnostics. See `artifacts/typecheck.txt`.
- Browser tests: headless Chrome, Firefox and WebKit; 320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920 and 2560 CSS pixels. All 33 viewport checks passed with no homepage horizontal overflow. Also checked landscape, menu toggling, Escape, menu link selection, skip navigation, project expansion, selectable project architecture, lab selection and reduced motion. WebKit uses Option-Tab for Safari-style keyboard link navigation.
- Route checks: homepage, journal, genuine article, sitemap, robots, SVG icon and social-image routes passed. Placeholder articles and a missing page returned 404. JSON-LD parsed and homepage anchor targets resolved. Browser runtime errors: zero.
- Axe: zero WCAG A/AA violations on the homepage, journal and article in all three engines. This is automated coverage, not a guarantee of complete WCAG conformance.
- Lighthouse, local production build: mobile and desktop Performance 100 / Accessibility 100 / Best Practices 100 / SEO 100. LCP: 0.9 seconds simulated mobile, 0.2 seconds desktop; CLS 0 for both. HTML and JSON audit artifacts are included. These are lab measurements, not field INP/Core Web Vitals or production guarantees.
- Privacy scan: 292 text files across public assets, source, content, generated static assets and prerendered pages; zero matches for the restricted product term, private IPv4 addresses, private key material or AWS access-key patterns. Existing project images were also visually inspected; the redesigned pages use new SVGs instead. Automated patterns cannot establish that every possible secret is absent.
- Git diff whitespace check passed. GitNexus impact calls resolved no callers/processes for the Next.js route exports and reported UNKNOWN risk due to index/framework limitations. Final detect_changes reported low risk and zero affected execution flows; the index contains no execution flows, so the executed browser/build checks provide the practical validation.

## Screenshots and reports

`artifacts/` includes full-page homepage screenshots at desktop 1440, tablet 768 and mobile 390 in each browser engine; separate journal and article screenshots; `browser-report.json`; privacy scan output; build, lint and type-check output; and desktop/mobile Lighthouse HTML and JSON reports.

## Modified and added files

| Files                                                       | Purpose                                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `src/app/page.tsx`                                          | Complete homepage redesign and truthful project summaries                       |
| `src/app/globals.css`                                       | Tokens, layout, typography, responsive rules, animation, focus and print styles |
| `src/app/layout.tsx`                                        | Shared masthead/footer, local font, skip link, metadata and structured data     |
| `src/components/estate/ornaments.tsx`                       | Reusable seal, headings and original technical SVGs                             |
| `src/components/estate/navigation.tsx`                      | Responsive menu and offscreen animation pausing                                 |
| `src/components/estate/project-architecture.tsx`            | Interactive conceptual project diagrams                                         |
| `src/components/estate/laboratory.tsx`                      | Accessible selectable lab architecture                                          |
| `src/data/journal.ts`                                       | Genuine published content selection                                             |
| `src/app/blog/page.tsx`                                     | Journal listing                                                                 |
| `src/app/blog/[slug]/page.tsx`                              | Article layout, genuine article routes and SEO                                  |
| `src/app/opengraph-image.tsx` and blog social-image exports | Consistent locally generated social images                                      |
| `src/app/icon.svg`                                          | Original personal seal favicon                                                  |
| `src/app/sitemap.ts`                                        | Homepage, journal and genuine article entries                                   |
| `public/fonts/editorial/`                                   | Subset WOFF2 font and license                                                   |
| `scripts/validate-portfolio.cjs`                            | Responsive, browser, route and accessibility regression checks                  |
| `.dockerignore`                                             | Correctly named Docker context exclusions                                       |
| `README.md`, `docs/`                                        | Local usage, implementation, deployment and rollback documentation              |
| `artifacts/`                                                | Review screenshots and validation evidence                                      |

Pre-existing changes in `.gitignore`, generated content and agent instruction files were preserved. No dependencies or lockfile changes were introduced to the application. Temporary test tools live outside the repository. Existing unused components and assets remain available; they are not imported into the redesigned homepage. Hosting configuration and the Dockerfile are retained. The pre-existing Docker ignore file had a trailing space in its filename; a correct `.dockerignore` has been added without removing the original.

## Reproduce browser validation

Install temporary tooling separately from application dependencies:

```sh
npm install --prefix /private/tmp/portfolio-qa playwright @axe-core/playwright lighthouse
PLAYWRIGHT_BROWSERS_PATH=/private/tmp/portfolio-browsers /private/tmp/portfolio-qa/node_modules/.bin/playwright install firefox webkit
```

Start the production preview as described in `DEPLOYMENT.md`. Chrome must be installed for the Chromium channel, then run:

```sh
QA_NODE_MODULES=/private/tmp/portfolio-qa/node_modules QA_BASE_URL=http://localhost:3001 PLAYWRIGHT_BROWSERS_PATH=/private/tmp/portfolio-browsers node scripts/validate-portfolio.cjs
```

## Remaining checks before production

Real iOS Safari and physical mobile-device testing remain outstanding; WebKit engine coverage does not replace those. Manual screen-reader testing and production field metrics remain unmeasured. The existing Node 20 Docker build has not been executed. LinkedIn needs human verification. Project deployment details and actual completion dates remain limited to the original portfolio evidence. No production changes, commit or push were performed.

## Kitsch style revision

The latest revision updates `src/app/globals.css`, `src/app/opengraph-image.tsx` and `src/app/icon.svg`. Content, routes and interactions are preserved. The production build, TypeScript and all 33 cross-browser viewport checks passed again, with zero automated accessibility violations. Lint retains only the pre-existing generated-content warning. `artifacts/kitsch-desktop.png` and `artifacts/kitsch-mobile.png` show the current entrance design; the full-page browser screenshots were refreshed.
