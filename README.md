# Something Is Cooking — The Sixth Edition

A cinematic, open-world coming-soon teaser website built with modular HTML5, CSS3, Vanilla JavaScript, GSAP + ScrollTrigger, live HTML5 Canvas atmospheric animation, and SVG silhouettes.

## Structure

- `index.html` — Semantic document structure with Google Fonts (`Anton`, `Yellowtail`, `Plus Jakarta Sans`) and layered SVG scenery
- `css/` — Modular stylesheets (`variables.css`, `global.css`, `navigation.css`, `hero.css`, `sections.css`, `animations.css`, `responsive.css`)
- `js/` — Modular JavaScript (`main.js`, `loader.js`, `navigation.js`, `hero-backdrop.js`, `animations.js`, `city-experience.js`)

## Development & Static Deployment

```bash
npm install
npm run dev
npm run build
```

The production build outputs to `dist/` with relative `./` asset paths ready for static hosting on GitHub Pages.
