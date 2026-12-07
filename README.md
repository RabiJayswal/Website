# Rabi Jayswal — Personal Website

A static engineering portfolio for **Rabi Jayswal**, an Electrical Engineering student at Pulchowk Campus, Tribhuvan University, Nepal.

Site: [www.rabijayswal.com.np](https://www.rabijayswal.com.np/)

The site uses HTML, CSS, and vanilla JavaScript. No package installation, build step, server-side application, or external font/icon library is needed.

## Preview locally

From the repository root:

```bash
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Stop the server with `Ctrl+C`. A local HTTP server is preferable to opening individual files because it reproduces root-relative paths and browser storage more closely.

Python's basic server does not automatically use the custom `404.html` for missing URLs. Preview that file directly; verify nested missing URLs separately on the deployment host.

## Files and content

| File | Purpose |
|---|---|
| `index.html` | Introduction, selected projects, lab invitation, and dated portfolio update |
| `about.html` | Background, experience timeline, and skills connected to projects/roles |
| `projects.html` | Project overview with explicit project/concept labels |
| `project1-details.html` | U-Turn Accident Prevention academic concept and lab link |
| `project2-details.html` | Power Optimizers renewable-energy concept |
| `edgesense.html` | Pragatisheel EdgeSense scope, explanatory signal flow, and evaluation questions |
| `smart-energy.html` | Smart Energy Ecosystem for Nepal concept and expandable system layers |
| `lab.html` | Interactive illustrative U-Turn warning model and decision table |
| `research.html` | Research interests, project context, and a dated profile |
| `creative.html` | Documented creative and technical roles, with a collaboration brief |
| `cv.html` | Readable HTML CV, section navigation, PDF download, and print layout |
| `data/cv.json` | Shared source for the HTML CV and downloadable PDF |
| `downloads/rabi-jayswal-cv.pdf` | Two-page public CV generated from the shared data |
| `contact.html` | Topic-specific local email drafts, copy controls, and profile links |
| `404.html` | Custom missing-page response for GitHub Pages |
| `assets/v3/styles.css` | Shared responsive layout, themes, motion styles, and print styles |
| `assets/v3/theme.js` | Theme preference applied before the stylesheet renders |
| `assets/v3/script.js` | Theme control, mobile menu, current year, copying, and CV printing |
| `assets/v3/motion.js` | Optional intro, reveals, navigation, timeline, and pointer enhancements |
| `assets/v3/lab-model.js`, `lab.js`, `lab.css` | Pure warning model, browser controls, and lab presentation |
| `assets/v3/contact.js` | Local draft templates, encoded mailto links, and copying |
| `assets/v3/cv.css`, `studies.css` | CV and case-study layouts |
| `assets/media/` | Responsive WebP derivatives of the existing portfolio images |
| `sitemap.xml`, `robots.txt` | Public-page discovery metadata |
| `CNAME`, `.nojekyll` | Custom-domain and static GitHub Pages configuration |
| `scripts/verify_site.py` | Local consistency checks using Python's standard library |
| `scripts/test_lab.mjs` | Warning logic, boundary, fault, and scenario-link tests |
| `scripts/build_cv.py` | Generates the HTML CV and PDF from the same source |
| `scripts/sync_chrome.py` | Synchronizes navigation, footer, and coordinated asset references |

Current pages use the versioned `assets/v3/` directory. Root-level assets, `assets/v1/`, and `assets/v2/` remain unchanged for compatibility with previously cached HTML. For a future coordinated asset release, use a new version directory and update every HTML page, including the root-relative references in `404.html`, and the asset-version reference in `scripts/sync_chrome.py`.

Edit the HTML files directly, except the generated CV content. After a shared navigation/footer change, update and run `python scripts/sync_chrome.py`. Update page titles, descriptions, canonical URLs, and `sitemap.xml` when adding or renaming pages. Use local images with accurate alternative text and dimensions. Existing full-size images remain for old cached pages; current page images use responsive WebP files.

### Content accuracy

- U-Turn Accident Prevention is an **academic concept**, matching the supplied CV. The browser lab is an illustrative decision model, separate from any physical firmware. Claims about accident reduction, field reliability, or measured performance require actual supporting evidence.
- Power Optimizers is explicitly a **concept**, as requested by the owner. It must remain labelled as such until implementation and validation are documented.
- Smart Energy Ecosystem for Nepal is a separate CV-listed concept; do not silently merge its identity with Power Optimizers.
- Pragatisheel EdgeSense is described at the level documented in the CV. Its signal-flow explanation and proposed evaluation plan are not measurements or hardware specifications.
- Add individual project contributions, results, code/report links, and dates only after confirming them.
- Research interests are interests, not a publication list or a claim of completed studies.
- Creative roles are documented; a gallery requires the owner's actual media and accurate role captions. Do not add invented samples or empty embeds.

### CV maintenance

Edit `data/cv.json`, including its update date, then regenerate both public formats:

```bash
python -m pip install reportlab pypdf
python scripts/build_cv.py
```

These Python packages are maintenance dependencies only. Visitors do not load them, and the site does not need a build step. The script uses fonts bundled with ReportLab and preserves HTML outside the `CV_CONTENT` markers. `--html-only` is available for layout work; regenerate both formats before publishing a content change so they stay consistent.

The public version uses city, email, website, and professional links. It omits the source CV's DOB, precise address, personal phone, and third-party referee details. References are available upon request. The uploaded original is not part of this repository and remains unchanged. The HTML page is the accessible reading version; the PDF is a searchable, single-column, two-page download with links and bookmarks, but is not a tagged PDF.

Keep the work-outcome qualifications: 30% is an **estimate**, zero reissue requests is a **reported** outcome, and the scheduling statement is qualified by no reported conflicts. Do not turn these into independently measured claims.

### Engineering lab

The dependency-free model accepts two hypothetical distances (0–500 cm), a shared threshold (20–250 cm), and independent sensor-fault states. A reading at or below the threshold counts as detected. Detection requests a warning on the opposite approach; both detections warn both sides. Either unavailable sensor overrides normal messages with detection unavailable on both sides. Absent detection never means the road is proven clear.

Preset cases, native keyboard controls, a diagram, textual outputs, and a decision table explain the same state. Scenario links encode validated inputs such as `lab.html?a=70&b=300&threshold=120&faultB=1#simulation`; malformed values fall back to defaults with a visible notice. Copying has a selectable-link fallback. Controls appear only after successful initialization. Without JavaScript, the initial diagram and complete decision table remain readable.

The distance range and threshold are demonstration inputs, not hardware specifications. There are no measured waveforms, claimed detection accuracy, or road-safety performance results in this lab.

### Removed material

The Notes navigation and section, `notes.html`, both Class 12 pages, and their three chapter PDFs have been removed from the working site. The previous Class 9 link pointed to `class_9.html`, which was not present in the repository. All references to it have been removed.

The unused `game.html` template was also removed: its referenced `game.js` implementation did not exist. The broken Privacy Policy and Terms links were removed because their target files were absent.

These removals do not erase old files from Git history. After publishing, old Notes URLs should return the site's missing-page response.

## Theme and navigation behaviour

The light/dark control appears in the shared header. On first visit, the theme follows the operating system preference. An explicit selection is stored locally under `rj-theme` and reused across pages and visits. Storage changes synchronize between tabs. If storage is unavailable, switching still works for the current page.

`assets/v3/theme.js` must remain before `assets/v3/styles.css` in each page's head to apply the theme before paint. Both `assets/v3/script.js` and the following `assets/v3/motion.js` are deferred. Keep the controls' IDs, accessible labels, and state attributes intact when editing the header. Main links use `aria-current="page"` on their own page and `aria-current="true"` when representing the current section on a detail page.

On small screens, the menu button opens the navigation. Escape closes it and returns focus to the button; selecting a link, clicking outside, or moving back to a desktop layout also closes it. Navigation remains available when JavaScript is disabled.

The email control uses the browser clipboard API where available. If copying is unavailable or denied, it selects the visible address and displays a manual-copy instruction. Email links open the visitor's email application; this site does not submit a contact form.

The contact composer supports `purpose=research`, `internship`, `engineering`, or `creative`. Visitors can edit a subject and message, copy the draft, or open it in their email app. Changing the topic preserves an edited message; “Use this template” deliberately replaces it. Drafts are not submitted or stored by the website. Values are encoded into mailto links. Direct email links remain available if the composer cannot initialize.

## Optional motion

`motion.js` progressively enhances the existing content without an animation library. It adds a short introduction and one-pass typewriter treatment, below-fold reveals with small group staggers, a directional sticky header, navigation indicators, case-study section highlighting, and an experience timeline. Card tilt and the decorative cursor glow are restricted to desktop fine pointers; the native cursor remains visible.

Use `data-reveal` on selected content blocks, `data-reveal-group` for related siblings, and `data-typewriter` only on a short introductory line. Avoid nesting reveal targets. Content stays visible before enhancement and when JavaScript is disabled. Unsupported or failed intersection observers leave reveal targets visible. The typewriter keeps complete accessible text and restores the original markup after its brief sequence.

Reduced-motion preferences are respected on load and when changed during a visit. Motion cleanup cancels pending timers/frames, removes optional listeners and decorations, and restores visible content. Keyboard focus or an open mobile menu keeps the header visible. Print styles show the full content. Section highlighting remains useful without animation.

Scroll and pointer updates are event-driven and coalesced with `requestAnimationFrame`; there is no idle animation loop or new runtime dependency. Shared transition timings and easing are defined by the `--motion-*` CSS variables. The existing theme, contact, navigation links, and static-page workflow remain independent of the optional motion script.

## Verify changes

Run from the repository root with Python 3.9 or newer:

```bash
python scripts/verify_site.py
```

The check verifies local links and assets, anchor targets, removal of Notes material, unique titles/descriptions, basic page structure, control semantics, image alt attributes, theme bootstrap order, conflict markers, the custom domain, and the sitemap. It does not require network access.

If Node.js is available, syntax-check the shared scripts:

```bash
node --check assets/v3/theme.js
node --check assets/v3/script.js
node --check assets/v3/motion.js
node --check assets/v3/contact.js
node --check assets/v3/lab.js
node scripts/test_lab.mjs
```

Before publishing, also inspect the pages in a browser at desktop and mobile sizes. Exercise both themes, navigation, keyboard focus, theme persistence, clipboard fallback, and missing-page behaviour. Verify lab presets, threshold boundaries, faults, and shared links; contact topic templates and preserved drafts; the real PDF download; CV print layout; and expandable project diagrams. A static check does not establish visual accessibility, browser compatibility, external-link availability, or successful deployment.

For motion changes, also test the native reduced-motion preference, switching that preference during an animation, keyboard navigation into a revealed section, and readable content with JavaScript disabled.

## Publish with the existing custom domain

Preserve `CNAME` with exactly:

```text
www.rabijayswal.com.np
```

The repository's existing default branch is `master`, and this site is designed to publish from its root directory. Review the change branch before merging it into `master`. In the repository's **Settings → Pages**, verify that the publishing source matches the intended branch/root configuration, or the equivalent existing Pages workflow, and that the custom domain is still configured.

The `CNAME` file and local source do not confirm remote Pages settings, DNS, or publication status. After the deployment succeeds, verify the live homepage, project and research pages, lab, contact composer, CV/PDF, dark/light control, and removed Notes URLs on the custom domain. Confirm that the live HTML loads the new coordinated asset version.

The custom 404 uses root-relative assets/navigation so it remains usable at nested missing addresses. Those root-relative paths assume publication at the custom domain root; adjust them and the canonical metadata if moving the site under a different base path.
