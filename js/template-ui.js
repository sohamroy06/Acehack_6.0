/** Animated stat counters (count up once when scrolled into view). */
export function initCounters(prefersReducedMotion) {
  document.querySelectorAll('.counter').forEach((el) => {
    const target = Number(el.dataset.target) || 0;
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      el.textContent = String(target);
      return;
    }
    el.textContent = '0';
    const io = new IntersectionObserver(
      ([entry], obs) => {
        if (!entry.isIntersecting) return;
        obs.disconnect();
        const start = performance.now();
        const duration = 1400;
        const tick = (now) => {
          const p = Math.min(1, (now - start) / duration);
          el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.5 }
    );
    io.observe(el);
  });
}

/** One-open-at-a-time accordion for the edition beats. */
export function initAccordion() {
  const items = Array.from(document.querySelectorAll('.edition-beat'));
  items.forEach((item) => {
    const btn = item.querySelector('.beat-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('active');
      items.forEach((other) => {
        other.classList.remove('active');
        other.querySelector('.beat-toggle')?.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('active');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

/** Neon spark trail following the pointer (fine pointers only, pooled elements). */
export function initSparkTrail(prefersReducedMotion) {
  if (prefersReducedMotion || !window.matchMedia('(pointer: fine)').matches) return;
  const POOL = 40;
  const sparks = Array.from({ length: POOL }, (_, i) => {
    const s = document.createElement('div');
    s.className = `spark${i % 3 === 0 ? ' is-alt' : ''}`;
    s.setAttribute('aria-hidden', 'true');
    document.body.appendChild(s);
    return s;
  });
  let idx = 0;
  let last = 0;
  window.addEventListener(
    'mousemove',
    (e) => {
      const now = performance.now();
      if (now - last < 24) return;
      last = now;
      const s = sparks[idx];
      idx = (idx + 1) % POOL;
      s.style.left = `${e.clientX - 6}px`;
      s.style.top = `${e.clientY - 6}px`;
      s.classList.add('is-lit');
      setTimeout(() => {
        s.classList.remove('is-lit');
        s.style.transform = 'scale(0.4)';
      }, 220);
    },
    { passive: true }
  );
}
