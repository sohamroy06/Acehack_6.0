import { runIntroLoader } from './loader.js?v=202612171745';
import { initNavigation } from './navigation.js?v=202612171745';
import { initHeroBackdrop } from './hero-backdrop.js?v=202612171745';
import { playHeroEntrance, initScrollAnimations } from './animations.js?v=202612171745';
import { initCityExperience } from './city-experience.js?v=202612171745';
import { initCounters, initAccordion, initSparkTrail } from './template-ui.js?v=202612171745';

async function bootstrap() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  initNavigation();
  initHeroBackdrop(prefersReducedMotion);
  initCityExperience(prefersReducedMotion);
  initAccordion();
  initCounters(prefersReducedMotion);
  initSparkTrail(prefersReducedMotion);

  await runIntroLoader(prefersReducedMotion, () => playHeroEntrance(prefersReducedMotion));

  initScrollAnimations(prefersReducedMotion);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
