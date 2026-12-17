import gsap from 'gsap';

const DISTRICTS = [
  {
    id: 'coastal',
    mood: 'Twilight Boulevard',
    title: 'COASTAL DUSK',
    desc: 'Ocean air, towering palms in silhouette, and the warm glow of dusk settling over wet asphalt.',
  },
  {
    id: 'downtown',
    mood: 'Metropolitan Canyon',
    title: 'DOWNTOWN RAIN',
    desc: 'Concrete towers disappearing into low urban fog while sodium streetlights cut across rain-slicked avenues.',
  },
  {
    id: 'overpass',
    mood: 'Interchange Sprawl',
    title: 'OVERPASS HORIZON',
    desc: 'Sweeping concrete ramps curving above the city grid, tracing light trails toward a distant skyline.',
  },
  {
    id: 'alley',
    mood: 'Midnight Corridor',
    title: 'NEON ALLEY',
    desc: 'Steam rising from dark grates, weathered brick walls, and puddles catching a single pink signal.',
  },
];

/**
 * Initializes Section 1 (The City) interactive district switcher and subtle perspective tilt.
 * @param {boolean} prefersReducedMotion
 */
export function initCityExperience(prefersReducedMotion) {
  const tabs = Array.from(document.querySelectorAll('.district-tab'));
  const panels = Array.from(document.querySelectorAll('[data-district-panel]'));
  const prevBtn = document.getElementById('district-prev');
  const nextBtn = document.getElementById('district-next');
  const counterEl = document.getElementById('district-counter');
  const moodEl = document.getElementById('district-mood');
  const titleEl = document.getElementById('district-title');
  const descEl = document.getElementById('district-desc');
  const captionBar = document.querySelector('.city-caption-bar');
  const stageWrapper = document.getElementById('city-stage-wrapper');
  const stage = document.getElementById('city-stage');

  if (tabs.length === 0 || panels.length === 0) return;

  let activeIndex = 0;
  let isTransitioning = false;

  function updateCaption(district) {
    if (moodEl) moodEl.textContent = district.mood;
    if (titleEl) titleEl.textContent = district.title;
    if (descEl) descEl.textContent = district.desc;
  }

  function selectDistrict(nextIndex) {
    const normalized = (nextIndex + DISTRICTS.length) % DISTRICTS.length;
    if (normalized === activeIndex || isTransitioning) return;

    const prevPanel = panels[activeIndex];
    const nextPanel = panels[normalized];
    const district = DISTRICTS[normalized];
    activeIndex = normalized;

    tabs.forEach((tab, idx) => {
      const active = idx === activeIndex;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    if (counterEl) {
      counterEl.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(DISTRICTS.length).padStart(2, '0')}`;
    }

    if (prefersReducedMotion) {
      prevPanel.classList.remove('is-active');
      nextPanel.classList.add('is-active');
      updateCaption(district);
      return;
    }

    isTransitioning = true;
    nextPanel.classList.add('is-active');
    gsap.set(nextPanel, { opacity: 0, scale: 1.04, zIndex: 2 });
    gsap.set(prevPanel, { zIndex: 1 });

    const tl = gsap.timeline({
      onComplete: () => {
        prevPanel.classList.remove('is-active');
        gsap.set(prevPanel, { clearProps: 'opacity,scale,zIndex' });
        gsap.set(nextPanel, { clearProps: 'scale,zIndex' });
        isTransitioning = false;
      },
    });

    tl.to(nextPanel, { opacity: 1, scale: 1, duration: 0.65, ease: 'power3.out' }, 0)
      .to(prevPanel, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 0.08);

    if (captionBar) {
      tl.to(
        captionBar,
        {
          opacity: 0,
          y: 8,
          duration: 0.18,
          ease: 'power2.in',
          onComplete: () => updateCaption(district),
        },
        0
      ).to(
        captionBar,
        {
          opacity: 1,
          y: 0,
          duration: 0.38,
          ease: 'power3.out',
        },
        0.22
      );
    } else {
      updateCaption(district);
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectDistrict(index));
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        const next = (index + 1) % DISTRICTS.length;
        tabs[next].focus();
        selectDistrict(next);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const prev = (index - 1 + DISTRICTS.length) % DISTRICTS.length;
        tabs[prev].focus();
        selectDistrict(prev);
      }
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => selectDistrict(activeIndex - 1));
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => selectDistrict(activeIndex + 1));
  }

  if (!prefersReducedMotion && stageWrapper && stage && window.matchMedia('(pointer: fine)').matches) {
    let targetRx = 0;
    let targetRy = 0;
    let currentRx = 0;
    let currentRy = 0;
    let rafId = 0;

    function animateTilt() {
      currentRx += (targetRx - currentRx) * 0.1;
      currentRy += (targetRy - currentRy) * 0.1;
      stage.style.transform = `rotateX(${currentRx.toFixed(3)}deg) rotateY(${currentRy.toFixed(3)}deg)`;

      if (Math.abs(targetRx - currentRx) > 0.01 || Math.abs(targetRy - currentRy) > 0.01) {
        rafId = requestAnimationFrame(animateTilt);
      } else {
        rafId = 0;
      }
    }

    stageWrapper.addEventListener('pointermove', (event) => {
      const rect = stageWrapper.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      targetRy = nx * 3.2;
      targetRx = -ny * 2.4;
      if (!rafId) {
        rafId = requestAnimationFrame(animateTilt);
      }
    });

    stageWrapper.addEventListener('pointerleave', () => {
      targetRx = 0;
      targetRy = 0;
      if (!rafId) {
        rafId = requestAnimationFrame(animateTilt);
      }
    });
  }
}
