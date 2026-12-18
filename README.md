# AceHack 6.0 - The Sixth Edition

A responsive "coming soon" landing page for AceHack 6.0. The site introduces the next edition through a cinematic city-at-dusk backdrop, concise event messaging, and a short editorial section about the new chapter.

## Current progress

- Built the hero, Sixth Edition information section, Coming Soon finale, and footer.
- Added the supplied skyline image as a full-site background, with a dark overlay and a slow 36-second zoom.
- Added a responsive navigation menu, an expandable story section, animated statistics, and a scroll cue.
- Removed the duplicate hero labels, decorative hero buildings, and top-right edition badge to keep the hero focused.
- Refined layouts for narrow phones, larger phones, tablets, desktops, and short landscape viewports; checked for horizontal overflow.
- Kept reduced-motion preferences in mind for the page animations.
- Preserved the previous repository contents on the [`archive/pre-redesign-main-2026-12-18` branch](https://github.com/sohamroy06/Acehack_6.0/tree/archive/pre-redesign-main-2026-12-18).

## Page sections

1. **Prologue** - Main announcement, tagline, and Stay Tuned call to action.
2. **The Sixth Edition** - Introductory copy, animated counters, and expandable story details.
3. **Coming Soon** - Closing announcement and final call to action.

## Technology

- HTML, CSS, and vanilla JavaScript; no package installation or build step is required.
- Plus Jakarta Sans, Yellowtail, and Pricedown fonts are loaded from external font services, with local CSS fallbacks.
- The main page loads its theme variables from `css/variables.css` and its active page styles from `css/hackhers.css`.
- Reusable and alternate stylesheets and JavaScript modules are also kept in `css/` and `js/`.

## Run locally

From the project directory, start a static HTTP server:

```sh
python -m http.server 8000
```

On Windows, `py -m http.server 8000` can be used if `python` is not on your PATH. Then open [http://localhost:8000](http://localhost:8000) in a browser. Stop the server with `Ctrl+C`.

## Project structure

```text
.
|-- index.html
|-- css/
|   |-- variables.css
|   |-- hackhers.css
|   `-- other reusable and alternate stylesheets
|-- js/
|   `-- reusable and alternate JavaScript modules
`-- src/
    `-- assets/
        `-- images/
            `-- hero_skyline_1797417785939.jpg
```

## Accessibility and motion

- The page includes a skip link, semantic sections, and an accessible mobile navigation toggle.
- Animations are reduced when the visitor prefers reduced motion.
- The layout is designed to work across narrow and wide viewport widths.
