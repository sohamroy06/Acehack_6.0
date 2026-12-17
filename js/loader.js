import gsap from 'gsap';

/**
 * Coordinates the brief cinematic intro curtain and hands off to hero entrance.
 * @param {boolean} prefersReducedMotion
 * @param {() => void} onExitStart
 * @returns {Promise<void>}
 */
export function runIntroLoader(prefersReducedMotion, onExitStart) {
  const loader = document.getElementById('intro-loader');
  const percentEl = document.getElementById('loader-percent');
  const progressEl = document.getElementById('loader-progress');

  if (!loader || !percentEl || !progressEl) {
    onExitStart();
    document.body.classList.remove('is-loading');
    return Promise.resolve();
  }

  if (prefersReducedMotion) {
    onExitStart();
    loader.classList.add('is-hidden');
    loader.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-loading');
    return Promise.resolve();
  }

  document.body.classList.add('is-loading');

  return new Promise((resolve) => {
    const progressState = { value: 0 };

    const tl = gsap.timeline({
      onComplete: () => {
        loader.classList.add('is-hidden');
        loader.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('is-loading');
        resolve();
      },
    });

    tl.fromTo(
      '.loader-backdrop-image',
      { scale: 1.14 },
      { scale: 1.02, duration: 2.7, ease: 'power2.out' },
      0
    )
      .fromTo(
        '.loader-meta',
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.55, stagger: 0.08, ease: 'power2.out' },
        0
      )
      .fromTo(
        '.loader-script',
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' },
        0.12
      )
      .fromTo(
        '.loader-wordmark',
        { opacity: 0, scale: 0.78 },
        { opacity: 1, scale: 1, duration: 0.78, ease: 'back.out(1.35)' },
        0.08
      )
      .fromTo(
        '.loader-edition',
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
        0.3
      )
      .to(
        progressState,
        {
          value: 100,
          duration: 1.65,
          ease: 'power2.inOut',
          onUpdate: () => {
            const rounded = Math.round(progressState.value);
            percentEl.textContent = `${String(rounded).padStart(2, '0')}%`;
            progressEl.setAttribute('aria-valuenow', String(rounded));
          },
        },
        0.2
      )
      .to(
        '.loader-inner',
        {
          opacity: 0,
          scale: 0.98,
          duration: 0.4,
          ease: 'power2.in',
        },
        1.82
      )
      .to('.loader-meta', { opacity: 0, duration: 0.3, ease: 'power1.out' }, 1.82)
      .call(onExitStart, [], 1.95)
      .to(
        loader,
        {
          opacity: 0,
          scale: 1.035,
          filter: 'blur(8px)',
          duration: 1.15,
          ease: 'power2.inOut',
        },
        1.95
      );
  });
}
