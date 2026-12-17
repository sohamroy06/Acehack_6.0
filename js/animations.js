import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Plays the choreographed hero typography and urban backdrop reveal.
 * @param {boolean} prefersReducedMotion
 */
export function playHeroEntrance(prefersReducedMotion) {
  const heroBg = document.getElementById('hero-bg-image');
  const heroLines = document.querySelectorAll('.js-hero-line');
  const heroReveals = document.querySelectorAll('.js-hero-reveal');
  const siteNav = document.getElementById('site-nav');

  if (prefersReducedMotion) {
    gsap.set([heroLines, heroReveals], { opacity: 1, y: 0, yPercent: 0 });
    return;
  }

  const tl = gsap.timeline({
    defaults: { ease: 'power2.out' },
    onComplete: () => {
      if (heroBg) {
        heroBg.classList.add('is-idle-drift');
      }
    },
  });

  if (heroBg) {
    tl.fromTo(
      heroBg,
      { scale: 1.14, opacity: 0.3 },
      { scale: 1.06, opacity: 1, duration: 1.4, ease: 'power2.out' },
      0
    );
  }

  if (siteNav) {
    tl.fromTo(
      siteNav,
      { opacity: 0, y: -14 },
      { opacity: 1, y: 0, duration: 0.85, ease: 'power2.out' },
      0.08
    );
  }

  tl.fromTo(
    heroLines,
    { yPercent: 108, opacity: 0, filter: 'blur(6px)' },
    {
      yPercent: 0,
      opacity: 1,
      filter: 'blur(0px)',
      duration: 0.95,
      stagger: 0.12,
      ease: 'power2.out',
    },
    0.18
  ).fromTo(
    heroReveals,
    { y: 18, opacity: 0, filter: 'blur(4px)' },
    {
      y: 0,
      opacity: 1,
      filter: 'blur(0px)',
      duration: 0.8,
      stagger: 0.08,
    },
    0.25
  );
}

/**
 * Initializes GSAP ScrollTrigger parallax and section reveal animations.
 * Never touches Three.js object transforms.
 * @param {boolean} prefersReducedMotion
 */
export function initScrollAnimations(prefersReducedMotion) {
  if (prefersReducedMotion) {
    return;
  }

  const heroMedia = document.getElementById('hero-media');
  if (heroMedia) {
    gsap.to(heroMedia, {
      yPercent: 14,
      ease: 'none',
      scrollTrigger: {
        trigger: '#prologue',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });
  }

  const finaleBg = document.getElementById('finale-bg-image');
  if (finaleBg) {
    gsap.fromTo(
      finaleBg,
      { yPercent: -8, scale: 1.08 },
      {
        yPercent: 8,
        scale: 1.02,
        ease: 'none',
        scrollTrigger: {
          trigger: '#coming-soon',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  }

  const revealItems = gsap.utils.toArray('.js-scroll-reveal');
  revealItems.forEach((el) => {
    gsap.fromTo(
      el,
      { y: 28, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true,
        },
      }
    );
  });

  const beats = gsap.utils.toArray('.edition-beat');
  if (beats.length > 0) {
    gsap.fromTo(
      beats,
      { y: 20, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.14,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.edition-beats',
          start: 'top 84%',
          once: true,
        },
      }
    );
  }
}
