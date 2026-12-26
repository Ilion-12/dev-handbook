import Lenis from 'lenis';

declare global {
  interface Window {
    __devHandbookLenis?: Lenis | null;
  }
}

const STICKY_HEADER_OFFSET = -76;

function focusTargetHeading(target: HTMLElement) {
  const focusable = (target.querySelector('h1, h2, h3') as HTMLElement | null) || target;
  if (!focusable.hasAttribute('tabindex')) {
    focusable.setAttribute('tabindex', '-1');
  }
  focusable.focus({ preventScroll: true });
}

export function initHomeSmoothNavigation() {
  if (typeof window === 'undefined') return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) {
    window.__devHandbookLenis = null;
    return;
  }

  // Reuse single controller so we never create duplicate Lenis instances
  let lenis = window.__devHandbookLenis;
  if (!lenis) {
    lenis = new Lenis({
      autoRaf: true,
      duration: 0.75,
      smoothWheel: true,
      syncTouch: false,
      anchors: false,
    });
    window.__devHandbookLenis = lenis;
  }

  const scrollToHash = (hash: string, pushHistory: boolean) => {
    const id = hash.replace(/^#/, '');
    if (!id) return false;
    const target = document.getElementById(id);
    if (!target || !lenis) return false;

    if (pushHistory && window.location.hash !== `#${id}`) {
      window.history.pushState(null, '', `#${id}`);
    }

    lenis.scrollTo(target, {
      offset: STICKY_HEADER_OFFSET,
      duration: 0.7,
      onComplete: () => focusTargetHeading(target),
    });
    return true;
  };

  // Deliberate same-page anchor jumps on the homepage
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const anchor = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (href.length <= 1 || href === '#main-content') return;
    const targetId = href.slice(1);
    const target = document.getElementById(targetId);
    if (!target) return;

    event.preventDefault();
    scrollToHash(href, true);
  });

  // Preserve browser back/forward navigation between anchors
  window.addEventListener('hashchange', () => {
    if (window.location.hash) {
      scrollToHash(window.location.hash, false);
    }
  });

  // Stop Lenis cleanly if the user toggles reduced motion at runtime
  reducedMotion.addEventListener('change', (e) => {
    if (e.matches && window.__devHandbookLenis) {
      window.__devHandbookLenis.destroy();
      window.__devHandbookLenis = null;
    }
  });
}

initHomeSmoothNavigation();
