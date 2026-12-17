import { runIntroLoader } from './loader.js';
import { initNavigation } from './navigation.js';
import { initHeroBackdrop } from './hero-backdrop.js';
import { playHeroEntrance, initScrollAnimations } from './animations.js';
import { initCityExperience } from './city-experience.js';
import { initThreeHorizon } from './three-scene.js';

async function bootstrap() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  initNavigation();
  initHeroBackdrop(prefersReducedMotion);
  initCityExperience(prefersReducedMotion);
  initThreeHorizon(prefersReducedMotion);

  await runIntroLoader(prefersReducedMotion);

  playHeroEntrance(prefersReducedMotion);
  initScrollAnimations(prefersReducedMotion);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
