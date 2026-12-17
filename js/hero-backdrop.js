/**
 * Live 60fps cinematic atmospheric canvas layered over the hero skyline backdrop:
 * - Sweeping distant searchlight cones through twilight haze
 * - Moving coastal avenue headlight & taillight trails
 * - Animated harbor water specular shimmer
 * - Pulsing rooftop aviation beacons
 * - Floating bokeh embers
 * Automatically pauses when offscreen or when prefers-reduced-motion is enabled.
 * @param {boolean} prefersReducedMotion
 */
export function initHeroBackdrop(prefersReducedMotion) {
  const heroSection = document.getElementById('prologue');
  const canvas = document.getElementById('hero-cinema-canvas');
  if (!heroSection || !canvas) return;

  if (prefersReducedMotion) {
    canvas.style.display = 'none';
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let isInView = true;

  // Boulevard light-trail vehicles moving along coastal perspective lanes
  const trafficStreaks = Array.from({ length: 14 }, (_, idx) => ({
    lane: idx % 2 === 0 ? 0.78 + (idx % 3) * 0.035 : 0.71 + (idx % 3) * 0.025,
    x: (idx / 14),
    speed: (idx % 2 === 0 ? 1 : -1) * (0.045 + (idx % 4) * 0.014),
    len: 0.045 + (idx % 3) * 0.02,
    isPinkTail: idx % 2 !== 0,
  }));

  // Floating atmospheric bokeh motes
  const motes = Array.from({ length: 34 }, (_, idx) => ({
    x: ((idx * 37) % 100) / 100,
    y: ((idx * 61) % 100) / 100,
    r: 1.1 + (idx % 4) * 0.75,
    vy: 0.008 + (idx % 5) * 0.004,
    vx: ((idx % 3) - 1) * 0.004,
    alpha: 0.14 + (idx % 4) * 0.06,
    isAccent: idx % 5 === 0,
  }));

  // Rooftop tower aviation beacons (normalized to 16:9 skyline composition)
  const beacons = [
    { x: 0.675, y: 0.205, phase: 0.0 },
    { x: 0.565, y: 0.255, phase: 1.4 },
    { x: 0.495, y: 0.305, phase: 2.7 },
    { x: 0.755, y: 0.285, phase: 0.8 },
    { x: 0.895, y: 0.265, phase: 2.1 },
  ];

  // Harbor water specular shimmer bars
  const ripples = Array.from({ length: 24 }, (_, idx) => ({
    x: 0.04 + ((idx * 17) % 36) / 100,
    y: 0.56 + ((idx * 13) % 16) / 100,
    w: 0.025 + (idx % 4) * 0.012,
    phase: idx * 0.7,
    isPink: idx % 4 === 0,
  }));

  function resize() {
    const rect = heroSection.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let lastTime = performance.now();

  function drawSearchlight(originX, originY, angle, spread, length, colorStops) {
    ctx.save();
    ctx.translate(originX, originY);
    ctx.rotate(angle);

    const grad = ctx.createLinearGradient(0, 0, 0, -length);
    grad.addColorStop(0, colorStops[0]);
    grad.addColorStop(0.55, colorStops[1]);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-Math.tan(spread) * length, -length);
    ctx.lineTo(Math.tan(spread) * length, -length);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    if (!isInView) return;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const t = now * 0.001;

    ctx.clearRect(0, 0, width, height);

    // 1. Sweeping skyline searchlight cones
    const beam1Angle = -0.24 + Math.sin(t * 0.28) * 0.34;
    const beam2Angle = 0.22 + Math.cos(t * 0.22 + 1.2) * 0.3;

    drawSearchlight(width * 0.62, height * 0.56, beam1Angle, 0.075, height * 0.72, [
      'rgba(242, 240, 234, 0.14)',
      'rgba(242, 240, 234, 0.04)',
    ]);
    drawSearchlight(width * 0.74, height * 0.58, beam2Angle, 0.065, height * 0.66, [
      'rgba(232, 76, 145, 0.15)',
      'rgba(232, 76, 145, 0.035)',
    ]);

    // 2. Harbor water shimmer reflections (left bay)
    for (let i = 0; i < ripples.length; i++) {
      const rp = ripples[i];
      const shimmer = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.9 + rp.phase), 2);
      const rx = rp.x * width + Math.sin(t * 0.9 + rp.phase) * 6;
      const ry = rp.y * height;
      ctx.fillStyle = rp.isPink
        ? `rgba(232, 76, 145, ${(0.16 * shimmer).toFixed(3)})`
        : `rgba(242, 240, 234, ${(0.14 * shimmer).toFixed(3)})`;
      ctx.fillRect(rx, ry, rp.w * width, 1.5);
    }

    // 3. Moving waterfront highway light streaks
    for (let i = 0; i < trafficStreaks.length; i++) {
      const s = trafficStreaks[i];
      s.x = (s.x + s.speed * dt + 1.2) % 1.2;
      const drawX = (s.x - 0.1) * width;
      const drawY = s.lane * height + (s.x - 0.5) * height * 0.045;
      const streakW = s.len * width;

      const grad = ctx.createLinearGradient(
        drawX,
        drawY,
        drawX + (s.speed > 0 ? -streakW : streakW),
        drawY
      );
      if (s.isPinkTail) {
        grad.addColorStop(0, 'rgba(232, 76, 145, 0.65)');
        grad.addColorStop(1, 'rgba(232, 76, 145, 0)');
      } else {
        grad.addColorStop(0, 'rgba(242, 240, 234, 0.62)');
        grad.addColorStop(1, 'rgba(242, 240, 234, 0)');
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(drawX, drawY);
      ctx.lineTo(drawX + (s.speed > 0 ? -streakW : streakW), drawY);
      ctx.stroke();

      // Bright headlight/taillight head
      ctx.fillStyle = s.isPinkTail ? 'rgba(232, 76, 145, 0.85)' : 'rgba(255, 246, 224, 0.88)';
      ctx.beginPath();
      ctx.arc(drawX, drawY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Pulsing skyscraper aviation warning beacons
    for (let i = 0; i < beacons.length; i++) {
      const b = beacons[i];
      const pulse = Math.pow(Math.max(0, Math.sin(t * 2.1 + b.phase)), 6);
      if (pulse > 0.05) {
        const bx = b.x * width;
        const by = b.y * height;
        const glow = ctx.createRadialGradient(bx, by, 0, bx, by, 10 * pulse + 2);
        glow.addColorStop(0, `rgba(232, 76, 145, ${(0.85 * pulse).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(232, 76, 145, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Floating coastal haze bokeh particles
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.y -= m.vy * dt;
      m.x += m.vx * dt;
      if (m.y < -0.05) m.y = 1.05;
      if (m.x < -0.05) m.x = 1.05;
      if (m.x > 1.05) m.x = -0.05;

      const mx = m.x * width;
      const my = m.y * height;
      ctx.fillStyle = m.isAccent
        ? `rgba(232, 76, 145, ${m.alpha})`
        : `rgba(242, 240, 234, ${m.alpha * 0.75})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const visible = entry.isIntersecting;
          if (visible && !isInView) {
            isInView = true;
            lastTime = performance.now();
            rafId = requestAnimationFrame(frame);
          } else if (!visible && isInView) {
            isInView = false;
            cancelAnimationFrame(rafId);
          }
        });
      },
      { threshold: 0.02 }
    );
    observer.observe(heroSection);
  }

  rafId = requestAnimationFrame(frame);
}
