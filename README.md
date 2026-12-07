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
| `index.html` | Introduction, selected projects, and contact invitation |
| `about.html` | Education, interests, experience, and tools |
| `projects.html` | Project overview with explicit project/concept labels |
| `project1-details.html` | U-Turn Accident Prevention academic project |
| `project2-details.html` | Power Optimizers renewable-energy concept |
| `contact.html` | Email, copy-email control, and external profile links |
| `404.html` | Custom missing-page response for GitHub Pages |
| `assets/v2/styles.css` | Shared responsive layout, themes, motion styles, and print styles |
| `assets/v2/theme.js` | Theme preference applied before the stylesheet renders |
| `assets/v2/script.js` | Theme control, mobile menu, current year, and copy-email behaviour |
| `assets/v2/motion.js` | Optional intro, reveals, navigation, timeline, and pointer enhancements |
| `sitemap.xml`, `robots.txt` | Public-page discovery metadata |
| `CNAME`, `.nojekyll` | Custom-domain and static GitHub Pages configuration |
| `scripts/verify_site.py` | Local consistency checks using Python's standard library |

Current pages use the versioned `assets/v2/` directory so browsers load the coordinated motion update. Root-level assets and `assets/v1/` remain unchanged for compatibility with previously cached HTML. For a future coordinated asset release, use a new version directory and update every HTML page, including the root-relative references in `404.html`.

Edit the HTML files directly. Keep the shared header/footer consistent across pages, and update page titles, descriptions, canonical URLs, and `sitemap.xml` when adding or renaming pages. Use local images with accurate alternative text and dimensions.

### Content accuracy

- U-Turn Accident Prevention is described as an academic sensing and warning project. Claims about accident reduction, field reliability, or measured performance require actual supporting evidence.
- Power Optimizers is explicitly a **concept**, as requested by the owner. It must remain labelled as such until implementation and validation are documented.
- Add individual project contributions, results, code/report links, and dates only after confirming them.
- Add a CV download only when a current, real document exists. Do not publish an empty or placeholder download link.

### Removed material

The Notes navigation and section, `notes.html`, both Class 12 pages, and their three chapter PDFs have been removed from the working site. The previous Class 9 link pointed to `class_9.html`, which was not present in the repository. All references to it have been removed.

The unused `game.html` template was also removed: its referenced `game.js` implementation did not exist. The broken Privacy Policy and Terms links were removed because their target files were absent.

These removals do not erase old files from Git history. After publishing, old Notes URLs should return the site's missing-page response.

## Theme and navigation behaviour

The light/dark control appears in the shared header. On first visit, the theme follows the operating system preference. An explicit selection is stored locally under `rj-theme` and reused across pages and visits. Storage changes synchronize between tabs. If storage is unavailable, switching still works for the current page.

`assets/v2/theme.js` must remain before `assets/v2/styles.css` in each page's head to apply the theme before paint. Both `assets/v2/script.js` and the following `assets/v2/motion.js` are deferred. Keep the controls' IDs, accessible labels, and state attributes intact when editing the header.

On small screens, the menu button opens the navigation. Escape closes it and returns focus to the button; selecting a link, clicking outside, or moving back to a desktop layout also closes it. Navigation remains available when JavaScript is disabled.

The email control uses the browser clipboard API where available. If copying is unavailable or denied, it selects the visible address and displays a manual-copy instruction. Email links open the visitor's email application; this site does not submit a contact form.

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
node --check assets/v2/theme.js
node --check assets/v2/script.js
node --check assets/v2/motion.js
```

Before publishing, also inspect the pages in a browser at desktop and mobile sizes. Exercise both themes, navigation, keyboard focus, theme persistence, clipboard fallback, and missing-page behaviour. A static check does not establish visual accessibility, browser compatibility, external-link availability, or successful deployment.

For motion changes, also test the native reduced-motion preference, switching that preference during an animation, keyboard navigation into a revealed section, and readable content with JavaScript disabled.

## Publish with the existing custom domain

Preserve `CNAME` with exactly:

```text
www.rabijayswal.com.np
```

The repository's existing default branch is `master`, and this site is designed to publish from its root directory. Review the change branch before merging it into `master`. In the repository's **Settings → Pages**, verify that the publishing source matches the intended branch/root configuration, or the equivalent existing Pages workflow, and that the custom domain is still configured.

The `CNAME` file and local source do not confirm remote Pages settings, DNS, or publication status. After the deployment succeeds, verify the live homepage, project pages, dark/light control, and removed Notes URLs on the custom domain.

The custom 404 uses root-relative assets/navigation so it remains usable at nested missing addresses. Those root-relative paths assume publication at the custom domain root; adjust them and the canonical metadata if moving the site under a different base path.
