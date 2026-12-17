import { runIntroLoader } from './loader.js?v=202612171604';
import { initNavigation } from './navigation.js?v=202612171604';
import { initHeroBackdrop } from './hero-backdrop.js?v=202612171604';
import { playHeroEntrance, initScrollAnimations } from './animations.js?v=202612171604';
import { initCityExperience } from './city-experience.js?v=202612171604';
import { initThreeHorizon } from './three-scene.js?v=202612171604';

async function bootstrap() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  initNavigation();
  initHeroBackdrop(prefersReducedMotion);
  initCityExperience(prefersReducedMotion);

  await runIntroLoader(prefersReducedMotion, () => playHeroEntrance(prefersReducedMotion));

  initThreeHorizon(prefersReducedMotion);
  initScrollAnimations(prefersReducedMotion);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
