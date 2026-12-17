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

  if (prefersReducedMotion) {
    gsap.set([heroLines, heroReveals], { opacity: 1, y: 0, yPercent: 0 });
    return;
  }

  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: () => {
      if (heroBg) {
        heroBg.classList.add('is-idle-drift');
      }
    },
  });

  if (heroBg) {
    tl.fromTo(
      heroBg,
      { scale: 1.15, opacity: 0.72 },
      { scale: 1.07, opacity: 1, duration: 1.35, ease: 'power2.out' },
      0
    );
  }

  tl.fromTo(
    heroLines,
    { yPercent: 108, opacity: 0 },
    {
      yPercent: 0,
      opacity: 1,
      duration: 0.85,
      stagger: 0.12,
      ease: 'power4.out',
    },
    0.15
  ).fromTo(
    heroReveals,
    { y: 20, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: 0.7,
      stagger: 0.08,
    },
    0.4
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
