import gsap from 'gsap';

/**
 * Coordinates the brief cinematic intro curtain and hands off to hero entrance.
 * @param {boolean} prefersReducedMotion
 * @returns {Promise<void>}
 */
export function runIntroLoader(prefersReducedMotion) {
  const loader = document.getElementById('intro-loader');
  const bar = document.getElementById('loader-bar');
  const percentEl = document.getElementById('loader-percent');

  if (!loader || !bar || !percentEl) {
    document.body.classList.remove('is-loading');
    return Promise.resolve();
  }

  if (prefersReducedMotion) {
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

    tl.to(progressState, {
      value: 100,
      duration: 0.9,
      ease: 'power2.inOut',
      onUpdate: () => {
        const rounded = Math.round(progressState.value);
        percentEl.textContent = `${String(rounded).padStart(2, '0')}%`;
        gsap.set(bar, { scaleX: progressState.value / 100 });
      },
    })
      .to('.loader-inner', {
        opacity: 0,
        y: -14,
        duration: 0.28,
        ease: 'power2.in',
      })
      .to(
        loader,
        {
          yPercent: -100,
          duration: 0.65,
          ease: 'power4.inOut',
        },
        '-=0.08'
      );
  });
}
