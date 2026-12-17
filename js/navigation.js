/**
 * Initializes floating header scroll state, progress hairline, active section tracking,
 * smooth scrolling, and responsive mobile drawer navigation.
 */
export function initNavigation() {
  const header = document.getElementById('site-nav');
  const progressBar = document.getElementById('nav-progress-bar');
  const navToggle = document.getElementById('nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const mobileLinks = Array.from(document.querySelectorAll('.mobile-nav-link'));
  const allAnchorLinks = Array.from(document.querySelectorAll('a[href^="#"]'));
  const sections = Array.from(document.querySelectorAll('main section[id]'));

  let isMenuOpen = false;
  let scrollRafPending = false;

  function setMenuState(open) {
    isMenuOpen = open;
    if (!navToggle || !mobileMenu) return;

    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (navToggle) {
    navToggle.addEventListener('click', () => {
      setMenuState(!isMenuOpen);
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isMenuOpen) {
      setMenuState(false);
      navToggle?.focus();
    }
  });

  function setActiveLink(sectionId) {
    const updateGroup = (links) => {
      links.forEach((link) => {
        const target = link.getAttribute('data-nav-target');
        link.classList.toggle('is-active', target === sectionId);
      });
    };
    updateGroup(navLinks);
    updateGroup(mobileLinks);
  }

  // Active section detection via IntersectionObserver
  if ('IntersectionObserver' in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveLink(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-38% 0px -48% 0px',
        threshold: 0.01,
      }
    );

    sections.forEach((section) => observer.observe(section));
  }

  // Smooth anchor scrolling with header offset
  allAnchorLinks.forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;

      const targetEl = document.querySelector(href);
      if (!targetEl) return;

      event.preventDefault();
      if (isMenuOpen) {
        setMenuState(false);
      }

      const navHeight = header ? header.offsetHeight : 64;
      const top =
        href === '#prologue'
          ? 0
          : targetEl.getBoundingClientRect().top + window.scrollY - navHeight + 1;

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: reduced ? 'auto' : 'smooth',
      });
    });
  });

  // Scroll progress & header contrast state
  function updateOnScroll() {
    scrollRafPending = false;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

    if (header) {
      header.classList.toggle('is-scrolled', scrollTop > 32);
    }
    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollRafPending) {
        scrollRafPending = true;
        requestAnimationFrame(updateOnScroll);
      }
    },
    { passive: true }
  );

  updateOnScroll();
}
