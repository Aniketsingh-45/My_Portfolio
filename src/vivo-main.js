// ═══════════════════════════════════════════════════════════════
// VIVO PORTFOLIO — Full Cinematic JS
// Zero-lag intro + instant main reveal + lazy below-fold hydration
// ═══════════════════════════════════════════════════════════════

import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import TargetCursor from './TargetCursor.js';
import BubbleMenu from './BubbleMenu.js';
import { mountProfileCard } from './ProfileCard.js';
import { initBorderGlow } from './BorderGlow.js';
import { initVengenceMusicPlayer } from './js/music-player.js';
import { CinematicIntro } from './CinematicIntro.js';

gsap.registerPlugin(ScrollTrigger);

// Initialize Lenis for smooth scrolling (excluding internal popup scrollers)
const lenis = new Lenis({
  lerp: 0.1,
  wheelMultiplier: 1.05,
  smoothWheel: true,
  prevent: (node) => Boolean(node?.closest?.('[data-lenis-prevent], #vault-popup-scroll, #project-modal, #cmd-list')),
});

lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});

gsap.ticker.lagSmoothing(0);

// ─── CONFIG ────────────────────────────────────────────────────
const TOTAL_FRAMES = 192;
const framePath = (n) => `./vivo/frame_${String(n).padStart(6, '0')}.jpg`;

// ─── STATE ─────────────────────────────────────────────────────
const images = new Array(TOTAL_FRAMES);
let currentFrame = 0;
let belowFoldInitialized = false;
let musicPlayerInitialized = false;
let heroTimeline = null;
let bubbleMenu = null;
let preBootStarted = false;
let frameZeroDrawn = false;
let scrollPreloadStarted = false;
let isActivelyScrolling = false;
let scrollIdleTimer = null;

// ─── ELEMENTS ──────────────────────────────────────────────────
const preloaderEl = document.getElementById('preloader');
const frameCanvas = document.getElementById('frame-canvas');
const ctx = frameCanvas.getContext('2d', { alpha: false, willReadFrequently: false });
const scrollProg = document.getElementById('scroll-progress');
const navbar = document.getElementById('navbar');

// ═══════════════════════════════════════════════════════════════
//  FRAME PRELOADING (Frame 0 immediate; frames 2..192 after intro)
// ═══════════════════════════════════════════════════════════════
function preloadFrameZero() {
  const firstImg = new Image();
  firstImg.decoding = 'async';
  firstImg.fetchPriority = 'high';
  firstImg.src = framePath(1);
  firstImg.onload = () => {
    images[0] = firstImg;
    const paint = () => {
      resizeCanvas();
      drawFrame(0);
      frameZeroDrawn = true;
    };
    if (typeof firstImg.decode === 'function') {
      firstImg.decode().then(paint).catch(paint);
    } else {
      paint();
    }
  };
}

let lastScrollAt = 0;

function preloadRemainingFrames() {
  if (scrollPreloadStarted) return;
  scrollPreloadStarted = true;

  // Coarse-to-fine order so scrubbing has nearby keyframes quickly without stalling scroll
  const order = [];
  for (let offset = 0; offset < 4; offset++) {
    for (let i = 1 + offset; i < TOTAL_FRAMES; i += 4) {
      order.push(i);
    }
  }

  let cursor = 0;
  const markNativeScroll = () => {
    isActivelyScrolling = true;
    lastScrollAt = performance.now();
    clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(() => { isActivelyScrolling = false; }, 320);
  };
  window.addEventListener('scroll', markNativeScroll, { passive: true });

  const scheduleNext = (fn) => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(fn);
    } else {
      setTimeout(fn, 180);
    }
  };

  const loadOne = () => {
    if (cursor >= order.length) {
      window.removeEventListener('scroll', markNativeScroll);
      return;
    }
    const vaultOpen = document.getElementById('projects')?.dataset.vaultState === 'open';
    const recentlyScrolled = (performance.now() - lastScrollAt) < 520;
    if (isActivelyScrolling || recentlyScrolled || vaultOpen || document.hidden) {
      setTimeout(() => scheduleNext(loadOne), 360);
      return;
    }

    const idx = order[cursor++];
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const done = () => {
        images[idx] = img;
        scheduleNext(loadOne);
      };
      if (typeof img.decode === 'function') img.decode().then(done).catch(done);
      else done();
    };
    img.onerror = () => scheduleNext(loadOne);
    img.src = framePath(idx + 1);
  };

  setTimeout(() => scheduleNext(loadOne), 1100);
}

// ═══════════════════════════════════════════════════════════════
//  CINEMATIC INTRO & PRELOADER ORCHESTRATION
// ═══════════════════════════════════════════════════════════════
function initCinematicIntro() {
  document.body.style.overflow = 'hidden';

  const navContent = document.querySelector('nav');
  if (navContent) navContent.style.opacity = '0';

  resizeCanvas();
  preloadFrameZero();
  initHeroAndNav();
  if (bubbleMenu?.container) {
    bubbleMenu.container.style.opacity = '0';
  }

  // Quietly lock hero pin spacer after ANIKET SINGH particles stabilize (zero handoff hitch at 5.35s)
  const lockHeroPinQuietly = () => {
    if (preBootStarted) return;
    preBootStarted = true;
    ensureHeroPinTrigger();
  };

  setTimeout(() => {
    if (!musicPlayerInitialized) {
      musicPlayerInitialized = true;
      initVengenceMusicPlayer();
    }
  }, 1450);

  setTimeout(() => {
    if (document.fonts?.ready) {
      document.fonts.ready.then(lockHeroPinQuietly).catch(lockHeroPinQuietly);
    } else {
      lockHeroPinQuietly();
    }
  }, 2900);

  const revealHeroImmediately = () => {
    if (!preBootStarted) lockHeroPinQuietly();

    if (!frameCanvas.width) resizeCanvas();
    if (!frameZeroDrawn) {
      drawFrame(0);
      frameZeroDrawn = true;
    }

    if (navContent) navContent.style.opacity = '';
    if (bubbleMenu?.container) bubbleMenu.container.style.opacity = '';

    if (heroTimeline && heroTimeline.paused()) {
      heroTimeline.play(0);
    }
    window.__syncTargetCursor?.();
  };

  const staggerBelowFoldBoot = () => {
    document.body.style.overflow = '';
    lenis.resize?.();
    window.__syncTargetCursor?.();
    const bootIdle = () => {
      initBelowFoldFeatures();
      preloadRemainingFrames();
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(bootIdle, { timeout: 220 });
    } else {
      requestAnimationFrame(bootIdle);
    }
  };

  if (!preloaderEl) {
    revealHeroImmediately();
    staggerBelowFoldBoot();
    return;
  }

  window.introInstance = new CinematicIntro({
    onBeforeExit: revealHeroImmediately,
    onComplete: staggerBelowFoldBoot
  });
}

// ═══════════════════════════════════════════════════════════════
//  CANVAS — Fast Top-Hero Frame Sequence (Holds final frame 192; covered smoothly by <main>)
// ═══════════════════════════════════════════════════════════════
let lastWidth = 0;
let heroPinTrigger = null;
let mainSectionEl = null;

function resizeCanvas() {
  if (!frameCanvas) return;
  if (Math.abs(window.innerWidth - lastWidth) < 20 && frameCanvas.width > 0) return;
  lastWidth = window.innerWidth;

  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 800;
  const scale = vw > 1280 ? 1280 / vw : 1;
  frameCanvas.width = Math.max(1, Math.round(vw * scale));
  frameCanvas.height = Math.max(1, Math.round(vh * scale));
  drawFrame(currentFrame);
}

function findLoadedFrame(targetIdx) {
  const direct = images[targetIdx];
  if (direct && direct.complete && direct.naturalWidth > 0) return direct;
  for (let d = 1; d < TOTAL_FRAMES; d++) {
    const prev = targetIdx - d;
    if (prev >= 0 && images[prev]?.complete && images[prev].naturalWidth > 0) return images[prev];
    const next = targetIdx + d;
    if (next < TOTAL_FRAMES && images[next]?.complete && images[next].naturalWidth > 0) return images[next];
  }
  return null;
}

function drawFrame(idx) {
  if (!frameCanvas) return;
  const img = findLoadedFrame(idx);
  if (!img) return;
  const { width: cw, height: ch } = frameCanvas;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const scale = Math.max(cw / iw, ch / ih);
  const sw = iw * scale, sh = ih * scale;
  ctx.drawImage(img, (cw - sw) / 2, (ch - sh) * 0.15, sw, sh);
}

window.addEventListener('resize', resizeCanvas, { passive: true });

let targetFrame = 0;
let drawCurrentFrame = 0;
let animFrameId = null;

function getHeroScrollSpan() {
  if (heroPinTrigger && heroPinTrigger.end > heroPinTrigger.start) {
    return heroPinTrigger.end - heroPinTrigger.start;
  }
  return Math.max(600, Math.round(window.innerHeight * 0.9));
}

function updateFrame(scrollY = window.scrollY) {
  if (!frameCanvas) return;
  if (!mainSectionEl) mainSectionEl = document.querySelector('main');

  // If <main> has already fully wiped over the viewport top, pause frame redraws (saves GPU)
  if (mainSectionEl && mainSectionEl.getBoundingClientRect().top <= 0) {
    if (frameCanvas.style.visibility !== 'hidden') {
      frameCanvas.style.visibility = 'hidden';
    }
    return;
  }

  if (frameCanvas.style.visibility !== 'visible') {
    frameCanvas.style.visibility = 'visible';
  }
  frameCanvas.style.opacity = '1';

  const startY = heroPinTrigger ? heroPinTrigger.start : 0;
  const span = getHeroScrollSpan();
  const heroProgress = Math.min(Math.max((scrollY - startY) / span, 0), 1);

  // Scrub fast through all 192 frames inside pinned hero and KEEP frame 192 lit cleanly
  targetFrame = Math.min(Math.round(heroProgress * (TOTAL_FRAMES - 1)), TOTAL_FRAMES - 1);

  if (animFrameId === null) {
    animFrameId = requestAnimationFrame(function animFrame() {
      if (Math.abs(targetFrame - drawCurrentFrame) > 0.05) {
        drawCurrentFrame += (targetFrame - drawCurrentFrame) * 0.55;
        const f = Math.round(drawCurrentFrame);
        if (f !== currentFrame && f >= 0 && f < TOTAL_FRAMES) {
          currentFrame = f;
          drawFrame(currentFrame);
        }
        animFrameId = requestAnimationFrame(animFrame);
      } else {
        const finalF = Math.round(targetFrame);
        if (finalF !== currentFrame) {
          currentFrame = finalF;
          drawFrame(currentFrame);
        }
        drawCurrentFrame = targetFrame;
        animFrameId = null;
      }
    });
  }
}

lenis.on('scroll', (e) => {
  isActivelyScrolling = true;
  lastScrollAt = performance.now();
  clearTimeout(scrollIdleTimer);
  scrollIdleTimer = setTimeout(() => { isActivelyScrolling = false; }, 280);
  updateFrame(e.scroll);
});

// ═══════════════════════════════════════════════════════════════
//  CUSTOM CURSOR
// ═══════════════════════════════════════════════════════════════
new TargetCursor({
  targetSelector: 'a, button, .cursor-target, .creepy-btn, .nav-link, .skill-badge',
  cursorColor: '#00ffff',
  cursorColorOnTarget: '#ff4d00',
  spinDuration: 3,
  hoverDuration: 0.18,
  hideDefaultCursor: true
});

// ═══════════════════════════════════════════════════════════════
//  HERO & NAVBAR (Lightweight, ready before preloader fades)
// ═══════════════════════════════════════════════════════════════
function initHeroAndNav() {
  if (!bubbleMenu) {
    const navItems = [
      { label: 'About', href: '#about', rotation: -8, hoverStyles: { bgColor: '#00ffff', textColor: '#111' } },
      { label: 'Experience', href: '#experience', rotation: 8, hoverStyles: { bgColor: '#ff00ff', textColor: '#fff' } },
      { label: 'Skills', href: '#skills', rotation: 8, hoverStyles: { bgColor: '#8a2be2', textColor: '#fff' } },
      { label: 'Process', href: '#workflow', rotation: 8, hoverStyles: { bgColor: '#00bfff', textColor: '#fff' } },
      { label: 'Vault', href: '#projects', rotation: 8, hoverStyles: { bgColor: '#ff1493', textColor: '#fff' } },
      { label: 'Contact', href: '#contact', rotation: -8, hoverStyles: { bgColor: '#39ff14', textColor: '#111' } }
    ];

    bubbleMenu = new BubbleMenu({
      logo: 'A<span class="dot" style="color: #00ffff">.</span>S',
      items: navItems,
      menuBg: '#111',
      menuContentColor: '#fff',
      useFixedPosition: true,
    });

    bubbleMenu.bubbles?.forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || !href.startsWith('#') || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        setTimeout(() => {
          document.body.style.overflow = '';
          lenis.scrollTo(target, { offset: -80 });
        }, 220);
      });
    });
  }

  let lastY = window.scrollY || 0;
  let isScrolled = lastY > 60;
  let isNavHidden = false;
  if (navbar) navbar.classList.toggle('scrolled', isScrolled);
  if (bubbleMenu?.nav) bubbleMenu.nav.classList.toggle('scrolled', isScrolled);

  lenis.on('scroll', (e) => {
    const y = e.scroll;
    const nextScrolled = y > 60;
    if (nextScrolled !== isScrolled) {
      isScrolled = nextScrolled;
      if (navbar) navbar.classList.toggle('scrolled', isScrolled);
      if (bubbleMenu?.nav) bubbleMenu.nav.classList.toggle('scrolled', isScrolled);
    }
    if (navbar) {
      if (y > 100) {
        if (y > lastY + 8 && !isNavHidden) {
          isNavHidden = true;
          navbar.classList.add('hidden');
        } else if (y < lastY - 4 && isNavHidden) {
          isNavHidden = false;
          navbar.classList.remove('hidden');
        }
      } else if (isNavHidden) {
        isNavHidden = false;
        navbar.classList.remove('hidden');
      }
    }
    lastY = y;
  });

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      e.preventDefault();
      const target = document.querySelector(href);
      if (!target) return;
      const openDoorKey = link.dataset.openDoor;
      if (openDoorKey && window.__openVaultDoor) {
        window.__openVaultDoor(openDoorKey, true);
      } else {
        lenis.scrollTo(target, { offset: -80 });
      }
    });
  });

  document.getElementById('back-to-top')?.addEventListener('click', () => lenis.scrollTo(0));

  // Hero entrance synchronized with preloader 0.45s fade-out
  heroTimeline = gsap.timeline({ paused: true });
  heroTimeline
    .fromTo('.hero-eyebrow', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.30, ease: 'power3.out' }, 0)
    .fromTo('.hero-name',
      { opacity: 0, y: 20, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'power3.out' },
      0.02
    )
    .fromTo('.hero-divider', { opacity: 0, scaleX: 0, transformOrigin: 'left' }, { opacity: 1, scaleX: 1, duration: 0.30, ease: 'power3.out' }, 0.05)
    .fromTo('.hero-subtitle', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.30, ease: 'power3.out' }, 0.07)
    .fromTo('.hero-stats', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.30, ease: 'power3.out' }, 0.09)
    .fromTo('.hero-cta .creepy-btn', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out', stagger: 0.04 }, 0.10);

  initDockEffect();
  initButtonGlow();
}

function ensureHeroPinTrigger() {
  if (heroPinTrigger) return;
  heroPinTrigger = ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: () => '+=' + Math.round(window.innerHeight * 0.95),
    pin: true,
    pinSpacing: true
  });
}

// ═══════════════════════════════════════════════════════════════
//  BELOW-FOLD PORTFOLIO FEATURES (Initialized cleanly after intro)
// ═══════════════════════════════════════════════════════════════
async function initBelowFoldFeatures() {
  if (belowFoldInitialized) return;
  belowFoldInitialized = true;
  const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

  // Scroll progress bar
  gsap.to(scrollProg, {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: 1 }
  });

  ensureHeroPinTrigger();

  // Editorial filmic mask wipe on section headings
  gsap.utils.toArray('.section-title').forEach(el => {
    gsap.fromTo(el,
      { opacity: 0, y: 18, clipPath: 'inset(0 0 100% 0)' },
      {
        opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.65, ease: 'power3.out',
        clearProps: 'transform,clipPath',
        scrollTrigger: { trigger: el, start: 'top 95%', once: true }
      }
    );
  });

  // Section eyebrows slide horizontally without inheriting .reveal-up vertical drop
  gsap.utils.toArray('.section-eyebrow').forEach(el => {
    gsap.fromTo(el,
      { opacity: 0, x: -14, y: 0 },
      {
        opacity: 1, x: 0, y: 0, duration: 0.55, ease: 'expo.out',
        clearProps: 'transform,willChange',
        scrollTrigger: { trigger: el, start: 'top 95%', once: true }
      }
    );
  });

  await nextFrame();

  // Cinematic staggered prose + portrait zoom settle in #about
  const aboutParagraphs = gsap.utils.toArray('#about .about-text p');
  if (aboutParagraphs.length) {
    gsap.fromTo(aboutParagraphs,
      { opacity: 0, y: 16 },
      {
        opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '#about .about-text', start: 'top 94%', once: true }
      }
    );
  }
  const aboutCardHost = document.getElementById('about-profile-card');
  if (aboutCardHost) {
    mountProfileCard(aboutCardHost, {
      name: 'Aniket Singh',
      title: 'AI / ML Engineer',
      handle: 'aniketsingh45',
      status: 'Online',
      statusColor: '#22c55e',
      contactText: 'Contact',
      avatarUrl: './about/profile-cutout.png',
      iconUrl: './about/card-pattern.svg',
      miniAvatarUrl: './about/profile-avatar.png',
      backdropColor: '#221426',
      holo: 0.78,
      glare: 0.45,
      tiltStrength: 12,
      parallax: 8,
      radius: 16,
      enableTilt: true,
      intro: true,
      showUserInfo: true,
      enableMobileTilt: false,
      theme: 'dark',
      onContactClick: () => {
        const contactSection = document.getElementById('contact');
        if (contactSection) lenis.scrollTo(contactSection, { offset: -80 });
      }
    });
  }

  await nextFrame();

  // Generic fade-up elements (pre-trigger 80px before entering viewport so tall mobile sections never lag)
  gsap.set('.reveal-up:not(#about .about-text p):not(.section-eyebrow):not(.about-visual)', { opacity: 0, y: 20 });
  ScrollTrigger.batch('.reveal-up:not(#about .about-text p):not(.section-eyebrow):not(.about-visual)', {
    start: 'top bottom+=80', once: true,
    onEnter: batch => gsap.to(batch, {
      opacity: 1, y: 0, duration: 0.55, stagger: 0.05, ease: 'power3.out',
      clearProps: 'transform,willChange'
    })
  });

  // Trigger About profile visual with #about entry so tall mobile copy never leaves it hidden below fold
  const aboutVisual = document.querySelector('#about .about-visual.reveal-up');
  if (aboutVisual) {
    gsap.set(aboutVisual, { opacity: 0, y: 20 });
    ScrollTrigger.create({
      trigger: '#about',
      start: 'top 92%',
      once: true,
      onEnter: () => gsap.to(aboutVisual, {
        opacity: 1, y: 0, duration: 0.65, delay: 0.12, ease: 'power3.out',
        clearProps: 'transform,willChange'
      })
    });
  }

  // About facts & focus staggered crystal reveal (280px margin ensures all #about focus cards reveal on entry)
  gsap.set('.fact-card, .focus-card', { opacity: 0, y: 18, scale: 0.99 });
  ScrollTrigger.batch('.fact-card, .focus-card', {
    start: 'top bottom+=280', once: true,
    onEnter: batch => gsap.to(batch, {
      opacity: 1, y: 0, scale: 1, duration: 0.52, stagger: 0.04, ease: 'power3.out',
      clearProps: 'transform'
    })
  });

  // How I Work (#workflow): pipeline rail fill + staggered stage emergence
  const workflowCards = gsap.utils.toArray('#workflow .tool-card');
  if (workflowCards.length) {
    gsap.fromTo('#workflow .workflow-rail-fill',
      { scaleX: 0 },
      {
        scaleX: 1, duration: 0.85, ease: 'power3.out',
        scrollTrigger: { trigger: '#workflow', start: 'top 92%', once: true }
      }
    );
    gsap.fromTo(workflowCards,
      { opacity: 0, y: 22, scale: 0.98 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.58, stagger: 0.08, ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '#workflow', start: 'top 92%', once: true }
      }
    );
  }

  // Now & Active (#current-doing): staggered crystal emergence + GPU scaleX meter + counter roll-up
  const currentCards = gsap.utils.toArray('#current-doing .current-card');
  if (currentCards.length) {
    gsap.fromTo(currentCards,
      { opacity: 0, y: 22, scale: 0.98 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.58, stagger: 0.08, ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '#current-doing', start: 'top 92%', once: true }
      }
    );
    document.querySelectorAll('#current-doing .progress-fill').forEach((bar, i) => {
      const targetScale = parseFloat(bar.dataset.fill || '0.5');
      const card = bar.closest('.current-card');
      const pctEl = card?.querySelector('.progress-pct');
      const targetPct = pctEl ? parseInt(pctEl.dataset.target || '0', 10) : 0;
      const counter = { val: 0 };

      gsap.fromTo(bar, { scaleX: 0 }, {
        scaleX: targetScale,
        duration: 1.2,
        delay: i * 0.12,
        ease: 'power3.out',
        scrollTrigger: { trigger: '#current-doing', start: 'top 82%', once: true }
      });

      if (pctEl && targetPct > 0) {
        gsap.to(counter, {
          val: targetPct,
          duration: 1.2,
          delay: i * 0.12,
          ease: 'power3.out',
          scrollTrigger: { trigger: '#current-doing', start: 'top 82%', once: true },
          onUpdate: () => {
            pctEl.textContent = `${Math.round(counter.val)}%`;
          }
        });
      }
    });
  }

  // Timeline vertical line progress (mobile fallback)
  gsap.to('#timeline-progress', {
    height: '100%', ease: 'none',
    scrollTrigger: { trigger: '.timeline', start: 'top center', end: 'bottom center', scrub: 1.5 }
  });

  // Experience (#experience): sequential left-to-right 3D reveal synced to timeline ribbon
  gsap.utils.toArray('.timeline-content').forEach((el) => {
    gsap.fromTo(el,
      { opacity: 0, y: 24, scale: 0.98 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: el, start: 'top 94%', once: true }
      }
    );
  });

  await nextFrame();

  // GitHub Telemetry Command Deck entrance
  const ghPanels = gsap.utils.toArray('#github .github-panel-surface');
  if (ghPanels.length) {
    gsap.fromTo(ghPanels,
      { opacity: 0, y: 30, scale: 0.98 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.78, stagger: 0.12, ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '.github-command-deck', start: 'top 88%', once: true }
      }
    );
  }
  const contactPanel = document.querySelector('.contact-form-panel');
  if (contactPanel) {
    gsap.fromTo(contactPanel,
      { opacity: 0, y: 28, scale: 0.97 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out',
        clearProps: 'transform,willChange',
        scrollTrigger: { trigger: contactPanel, start: 'top 88%', once: true }
      }
    );
  }

  await nextFrame();

  // Pause off-screen marquee animations cleanly
  const marquees = document.querySelectorAll('.marquee-section');
  if (marquees.length && 'IntersectionObserver' in window) {
    const marqueeObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('is-offscreen', !entry.isIntersecting));
    }, { rootMargin: '120px' });
    marquees.forEach((m) => marqueeObs.observe(m));
  }

  // Skill badges entrance + single delegated lightweight pointer glare
  gsap.set('.skill-badge', { opacity: 0, y: 26, scale: 0.96 });
  ScrollTrigger.batch('.skill-badge', {
    start: 'top 90%', once: true,
    onEnter: batch => {
      gsap.to(batch, {
        opacity: 1, y: 0, scale: 1,
        duration: 0.65, stagger: { each: 0.035, from: 'start', grid: 'auto' },
        ease: 'power3.out',
        clearProps: 'transform,willChange'
      });
    }
  });

  const skillsSection = document.getElementById('skills');
  if (skillsSection) {
    let activeBadge = null;
    let badgeRect = null;
    let bx = 0;
    let by = 0;
    let badgeRaf = false;
    const flushBadge = () => {
      badgeRaf = false;
      if (!activeBadge || !badgeRect) return;
      activeBadge.style.setProperty('--mx', `${(bx - badgeRect.left).toFixed(1)}px`);
      activeBadge.style.setProperty('--my', `${(by - badgeRect.top).toFixed(1)}px`);
    };
    skillsSection.addEventListener('pointermove', (e) => {
      const badge = e.target.closest?.('.skill-badge');
      if (!badge) {
        activeBadge = null;
        badgeRect = null;
        return;
      }
      if (badge !== activeBadge || !badgeRect) {
        activeBadge = badge;
        badgeRect = badge.getBoundingClientRect();
      }
      bx = e.clientX;
      by = e.clientY;
      if (!badgeRaf) {
        badgeRaf = true;
        requestAnimationFrame(flushBadge);
      }
    }, { passive: true });
    skillsSection.addEventListener('pointerleave', () => {
      activeBadge = null;
      badgeRect = null;
    }, { passive: true });
  }

  // Legacy batch removed cleanly (handled by .github-panel-surface above)

  // Projects stage entrance (avoids overwriting 3D cylinder transforms/opacities on individual cards)
  const projectsStage = document.querySelector('.projects-amphitheater-layout');
  if (projectsStage) {
    gsap.fromTo(projectsStage,
      { opacity: 0, y: 40 },
      {
        opacity: 1, y: 0, duration: 0.9, ease: 'expo.out',
        scrollTrigger: { trigger: projectsStage, start: 'top 86%', once: true }
      }
    );
  }

  // Count up
  document.querySelectorAll('[data-count]').forEach(el => {
    const targetText = el.getAttribute('data-count');
    const target = parseFloat(targetText.replace(/[^0-9.]/g, ''));
    const suffix = targetText.replace(/[0-9.]/g, '');
    if (isNaN(target)) return;

    el.textContent = '0' + suffix;

    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: () => {
        const start = performance.now(), dur = 2000;
        const tick = now => {
          const t = Math.min((now - start) / dur, 1);
          const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
          el.textContent = Math.round(eased * target) + suffix;
          if (t < 1) requestAnimationFrame(tick); else el.textContent = targetText;
        };
        requestAnimationFrame(tick);
      }
    });
  });

  // Contact section heading
  gsap.utils.toArray('.contact-info .section-title').forEach(el => {
    gsap.fromTo(el,
      { opacity: 0, y: 80 },
      {
        opacity: 1, y: 0, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      }
    );
  });

  // Staggered footer items
  gsap.fromTo('.footer-col, .footer-logo', { opacity: 0, y: 30 }, {
    opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'back.out(1.5)',
    clearProps: 'transform,willChange',
    scrollTrigger: { trigger: 'footer', start: 'top 90%', once: true }
  });

  if (!musicPlayerInitialized) {
    musicPlayerInitialized = true;
    initVengenceMusicPlayer();
  }
  await nextFrame();

  initCreepyEyes();
  initEasterEgg();

  let scenesPromise = null;
  const getScenes = () => {
    if (!scenesPromise) scenesPromise = import('./CinematicScenes.js');
    return scenesPromise;
  };

  // Helper: initialize heavy sections on near-viewport entry OR quiet non-scrolling idle
  const observeNearSection = (selector, initFn, margin = '600px') => {
    const el = document.querySelector(selector);
    if (!el) return;
    let done = false;
    let obs = null;
    const run = async () => {
      if (done) return;
      done = true;
      obs?.disconnect();
      await initFn();
    };
    if ('IntersectionObserver' in window) {
      obs = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) run();
      }, { rootMargin: `${margin} 0px` });
      obs.observe(el);
    } else {
      run();
    }
    return run;
  };

  // Slice 1: lightweight backdrop + UI polish cleanly spaced across frames after exit
  requestAnimationFrame(async () => {
    const scenes = await getScenes();
    await new Promise((r) => requestAnimationFrame(r));
    scenes.initDevBackdrop();
    await new Promise((r) => requestAnimationFrame(r));
    scenes.initDevFeatures(lenis);
    initProjectSliders();
    initProjectModal();
    initBorderGlow();
    initContactMorphing();
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => { if (!isActivelyScrolling) ScrollTrigger.refresh(); });
    } else {
      setTimeout(() => { if (!isActivelyScrolling) ScrollTrigger.refresh(); }, 350);
    }

    // Wire per-section lazy initializers so rapid scrolling never collides with background setup
    const ensureExp = observeNearSection('#experience', () => scenes.initJourneyTimeline(), '600px');
    const ensureVault = observeNearSection('#projects', () => scenes.initProjectsVault(lenis), '650px');
    const ensureSkills = observeNearSection('#skills', async () => {
      scenes.initSkillsUniverse();
      await new Promise((r) => requestAnimationFrame(r));
      await scenes.initSkillPhysicsPile();
    }, '600px');
    const ensureFinale = observeNearSection('#finale', () => scenes.initFinaleCurtain(), '650px');

    let ghLoaded = false;
    const ensureGithub = observeNearSection('#github', async () => {
      if (ghLoaded) return;
      ghLoaded = true;
      const { initGithubFetch } = await import('./GithubFetch.js');
      await initGithubFetch();
    }, '700px');

    // Ensure Ctrl+K / anchor Door jumps still mount Vault immediately if triggered before scrolling down
    if (!window.__openVaultDoor) {
      window.__openVaultDoor = (key, scrollTo = true) => {
        ensureVault?.();
        window.__openVaultDoor?.(key, scrollTo);
      };
    }
    const origOpenDoorLinks = document.querySelectorAll('a[data-open-door]');
    origOpenDoorLinks.forEach((a) => {
      a.addEventListener('pointerenter', () => { ensureVault?.(); }, { passive: true, once: true });
    });

    // Warm any remaining unmounted sections only when truly idle and NOT scrolling
    const idleQueue = [ensureExp, ensureVault, ensureGithub, ensureSkills, ensureFinale].filter(Boolean);
    const runNextQuiet = () => {
      if (!idleQueue.length) return;
      const recentlyScrolled = isActivelyScrolling || (performance.now() - lastScrollAt) < 550;
      if (recentlyScrolled || document.hidden) {
        setTimeout(runNextQuiet, 400);
        return;
      }
      const next = idleQueue.shift();
      Promise.resolve(next()).finally(() => {
        if (idleQueue.length) {
          if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(() => setTimeout(runNextQuiet, 140));
          } else {
            setTimeout(runNextQuiet, 220);
          }
        }
      });
    };
    setTimeout(runNextQuiet, 900);
  });

  // Footer HalftoneReveal: mount smoothly once near viewport and scroll has paused
  const portraitContainer = document.getElementById('portrait-particle-container');
  if (portraitContainer) {
    let halftoneLoaded = false;
    let halftoneInView = false;
    const initFooterHalftone = async () => {
      if (halftoneLoaded) return;
      if (isActivelyScrolling || (performance.now() - lastScrollAt) < 180) {
        setTimeout(() => {
          if (halftoneInView && !halftoneLoaded) initFooterHalftone();
        }, 200);
        return;
      }
      halftoneLoaded = true;
      const { mountHalftoneReveal } = await import('./HalftoneReveal.js');
      mountHalftoneReveal(portraitContainer, {
        src: './profile.jpg',
        fit: 'cover',
        mode: 'duotone',
        shape: 'dot',
        cellSize: 6,
        angle: 45,
        inkColor: '#f4f1ea',
        accentColor: '#ff2d55',
        paperColor: '#050008',
        contrast: 1.15,
        revealRadius: 155,
        softness: 0.6,
        linger: 1.2,
        wander: true,
        clickBurst: true,
        intro: true
      });
    };
    const obs = new IntersectionObserver((entries) => {
      halftoneInView = entries[0].isIntersecting;
      if (halftoneInView) {
        initFooterHalftone();
      }
    }, { rootMargin: '120px 0px' });
    obs.observe(portraitContainer);
  }
}

function initCreepyEyes() {
  const eyes = Array.from(document.querySelectorAll('.creepy-eye')).map((eye) => ({
    eye,
    pupil: eye.querySelector('.creepy-pupil'),
    cx: 0,
    cy: 0,
    r: 5,
    visible: false
  })).filter((item) => item.pupil);
  if (!eyes.length) return;

  const refreshEyeRects = () => {
    const vh = window.innerHeight || 900;
    eyes.forEach((item) => {
      const rect = item.eye.getBoundingClientRect();
      item.visible = rect.width > 0 && rect.bottom > -40 && rect.top < vh + 40;
      if (item.visible) {
        item.cx = rect.left + rect.width * 0.5;
        item.cy = rect.top + rect.height * 0.5;
        item.r = rect.width * 0.25;
      }
    });
  };
  refreshEyeRects();

  let eyeRaf = false;
  let mx = 0;
  let my = 0;

  const flushEyes = () => {
    eyeRaf = false;
    for (let i = 0; i < eyes.length; i++) {
      const item = eyes[i];
      if (!item.visible) continue;
      const dx = mx - item.cx;
      const dy = my - item.cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.01) continue;
      const clamped = Math.min(dist, 100) / 100;
      const move = clamped * item.r;
      const px = (dx / dist) * move;
      const py = (dy / dist) * move;
      item.pupil.style.transform = `translate(calc(-50% + ${px.toFixed(1)}px), calc(-50% + ${py.toFixed(1)}px))`;
    }
  };

  window.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!eyeRaf) {
      eyeRaf = true;
      requestAnimationFrame(flushEyes);
    }
  }, { passive: true });
  window.addEventListener('scroll', refreshEyeRects, { passive: true });
  window.addEventListener('resize', refreshEyeRects, { passive: true });
}

// ═══════════════════════════════════════════════════════════════
//  PROJECT SLIDERS
// ═══════════════════════════════════════════════════════════════
function initProjectSliders() {
  document.querySelectorAll('.project-media-slider').forEach(slider => {
    const slides = slider.querySelectorAll('.slide-item');
    if (slides.length <= 1) return;
    let idx = 0;
    setInterval(() => {
      if (slides[idx].tagName === 'VIDEO') slides[idx].pause();
      slides[idx].classList.remove('active');
      idx = (idx + 1) % slides.length;
      slides[idx].classList.add('active');
      if (slides[idx].tagName === 'VIDEO') { slides[idx].currentTime = 0; slides[idx].play().catch(() => { }); }
    }, 4000);
  });
}

// ═══════════════════════════════════════════════════════════════
//  CONTACT & LINKEDIN MORPHING POPOVERS
// ═══════════════════════════════════════════════════════════════
function createMorphPopover({ triggerBtn, dockCloseBtn, popover, contentEl, closeBtns = [], openPadding = '32px', onBeforeOpen }) {
  if (!triggerBtn || !popover || !contentEl) return null;
  let isOpen = false;

  const showTriggerSlot = () => {
    dockCloseBtn?.classList.remove('is-visible');
    triggerBtn.style.opacity = '1';
    triggerBtn.style.pointerEvents = 'auto';
  };

  const showCloseSlot = () => {
    triggerBtn.style.opacity = '0';
    triggerBtn.style.pointerEvents = 'none';
    dockCloseBtn?.classList.add('is-visible');
  };

  const open = () => {
    if (isOpen) return;
    if (typeof onBeforeOpen === 'function') onBeforeOpen();
    isOpen = true;

    const btnRect = triggerBtn.getBoundingClientRect();
    const initialWidth = btnRect.width || 190;

    showCloseSlot();

    popover.classList.remove('contact-popover-hidden');
    gsap.set(popover, { height: 'auto', padding: openPadding, width: '100%', left: 'auto', right: 0 });
    const fullHeight = popover.offsetHeight;

    if (window.innerWidth <= 480) {
      gsap.to(contentEl, { opacity: 1, duration: 0.28 });
    } else {
      gsap.fromTo(popover,
        {
          height: btnRect.height || 56,
          width: initialWidth,
          padding: 0,
          borderRadius: '16px'
        },
        {
          height: fullHeight,
          width: '100%',
          padding: openPadding,
          borderRadius: '24px',
          duration: 0.5,
          ease: 'back.out(1.1)',
          onComplete: () => {
            gsap.set(popover, { height: 'auto' });
          }
        }
      );
      gsap.to(contentEl, { opacity: 1, duration: 0.3, delay: 0.18 });
    }
  };

  const close = (immediate = false) => {
    if (!isOpen && popover.classList.contains('contact-popover-hidden')) return;
    isOpen = false;

    if (immediate || window.innerWidth <= 480) {
      gsap.set(contentEl, { opacity: 0 });
      popover.classList.add('contact-popover-hidden');
      showTriggerSlot();
      return;
    }

    const slotRect = (dockCloseBtn || triggerBtn).getBoundingClientRect();
    const initialWidth = slotRect.width || 190;
    const currentHeight = popover.offsetHeight;

    gsap.to(contentEl, { opacity: 0, duration: 0.18 });
    gsap.fromTo(popover,
      { height: currentHeight, width: '100%', padding: openPadding },
      {
        height: slotRect.height || 56,
        width: initialWidth,
        padding: 0,
        borderRadius: '16px',
        duration: 0.38,
        ease: 'power3.inOut',
        onComplete: () => {
          popover.classList.add('contact-popover-hidden');
          showTriggerSlot();
        }
      }
    );
  };

  triggerBtn.addEventListener('click', open);
  dockCloseBtn?.addEventListener('click', () => close(false));
  closeBtns.filter(Boolean).forEach((btn) => btn.addEventListener('click', () => close(false)));

  return { open, close, isOpen: () => isOpen };
}

function initContactMorphing() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  let contactCtrl = null;
  let linkedinCtrl = null;

  contactCtrl = createMorphPopover({
    triggerBtn: document.getElementById('contact-trigger-btn'),
    dockCloseBtn: document.getElementById('contact-dock-close-btn'),
    popover: document.getElementById('contact-popover'),
    contentEl: form,
    closeBtns: [document.getElementById('contact-close-btn'), document.getElementById('contact-close-x')],
    openPadding: '32px',
    onBeforeOpen: () => linkedinCtrl?.close(true)
  });

  linkedinCtrl = createMorphPopover({
    triggerBtn: document.getElementById('linkedin-trigger-btn'),
    dockCloseBtn: document.getElementById('linkedin-dock-close-btn'),
    popover: document.getElementById('linkedin-popover'),
    contentEl: document.getElementById('linkedin-connect-card'),
    closeBtns: [document.getElementById('linkedin-close-btn')],
    openPadding: '0px',
    onBeforeOpen: () => contactCtrl?.close(true)
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      contactCtrl?.close(false);
      linkedinCtrl?.close(false);
    }
  });

  const closePopover = () => contactCtrl?.close(false);

  // Interactive quick-topic selector chips inside #contact-form
  const topicBtns = form.querySelectorAll('.msg-topic-chip');
  const messageField = document.getElementById('message');
  topicBtns.forEach((chip) => {
    chip.addEventListener('click', () => {
      topicBtns.forEach((b) => b.classList.toggle('active', b === chip));
      if (messageField && !messageField.value.trim()) {
        messageField.value = `[${chip.dataset.topic}] Hi Aniket, `;
        messageField.focus();
      }
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let valid = true;
    document.querySelectorAll('.input-error').forEach(el => el.classList.remove('show'));
    const name = document.getElementById('name');
    const email = document.getElementById('email');
    const message = document.getElementById('message');
    if (!name?.value.trim()) { document.getElementById('name-error')?.classList.add('show'); valid = false; }
    if (!email?.value.trim() || !/^\S+@\S+\.\S+$/.test(email.value)) { document.getElementById('email-error')?.classList.add('show'); valid = false; }
    if (!message?.value.trim()) { document.getElementById('message-error')?.classList.add('show'); valid = false; }

    if (valid) {
      const submitBtn = document.getElementById('submit-btn');
      submitBtn.disabled = true;

      try {
        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            access_key: 'ad22f6b3-3d3c-4dbd-a0cc-e7a32f8815c7',
            name: name.value.trim(),
            email: email.value.trim(),
            message: message.value.trim(),
            subject: `Portfolio Contact: ${name.value.trim()}`,
          })
        });

        const result = await response.json();

        if (result.success) {
          submitBtn.classList.add('success');
          setTimeout(() => {
            form.reset();
            submitBtn.classList.remove('success');
            submitBtn.disabled = false;
            closePopover();
          }, 2500);
        } else {
          alert('Something went wrong. Please email me directly at aniketsingh4500@gmail.com');
          submitBtn.disabled = false;
        }
      } catch (err) {
        console.error('Form submission error:', err);
        alert('Network error. Please email me directly at aniketsingh4500@gmail.com');
        submitBtn.disabled = false;
      }
    }
  });
}

// ═══════════════════════════════════════════════════════════════
//  EASTER EGG
// ═══════════════════════════════════════════════════════════════
function initEasterEgg() {
  const modal = document.getElementById('easter-egg-modal');
  const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let ki = 0;
  document.addEventListener('keydown', e => {
    if (e.key === seq[ki]) { ki++; if (ki === seq.length) { modal?.classList.add('open'); ki = 0; } }
    else ki = 0;
  });
  document.getElementById('easter-egg-close')?.addEventListener('click', () => modal?.classList.remove('open'));
}

// ═══════════════════════════════════════════════════════════════
//  DOCK EFFECT FOR NAVBAR
// ═══════════════════════════════════════════════════════════════
function initDockEffect() {
  const dockContainer = document.querySelector('.nav-links');
  if (!dockContainer) return;
  const dockItems = Array.from(dockContainer.querySelectorAll('li'));
  const scaleSetters = dockItems.map((item) => gsap.quickTo(item, 'scale', { duration: 0.16, ease: 'power2.out' }));

  const maxDistance = 140;
  const minScale = 1;
  const maxScale = 1.24;
  let centers = [];
  let dockRaf = false;
  let clientX = 0;

  const refreshCenters = () => {
    centers = dockItems.map((item) => {
      const rect = item.getBoundingClientRect();
      return rect.left + rect.width * 0.5;
    });
  };

  const flushDock = () => {
    dockRaf = false;
    if (!centers.length) refreshCenters();
    for (let i = 0; i < dockItems.length; i++) {
      const distance = Math.abs(clientX - centers[i]);
      let scale = minScale;
      if (distance < maxDistance) {
        const progress = 1 - distance / maxDistance;
        const ease = 1 - Math.pow(1 - progress, 2);
        scale = minScale + (maxScale - minScale) * ease;
      }
      scaleSetters[i](scale);
    }
  };

  dockContainer.addEventListener('mouseenter', refreshCenters, { passive: true });
  dockContainer.addEventListener('mousemove', (e) => {
    clientX = e.clientX;
    if (!dockRaf) {
      dockRaf = true;
      requestAnimationFrame(flushDock);
    }
  }, { passive: true });

  dockContainer.addEventListener('mouseleave', () => {
    centers = [];
    for (let i = 0; i < scaleSetters.length; i++) scaleSetters[i](minScale);
  }, { passive: true });
}

// ═══════════════════════════════════════════════════════════════
//  GLOW EFFECT FOR BUTTONS
// ═══════════════════════════════════════════════════════════════
function initButtonGlow() {
  const buttons = document.querySelectorAll('.btn-primary, .btn-outline, .btn-submit');

  buttons.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      btn.style.setProperty('--glow-x', `${x}px`);
      btn.style.setProperty('--glow-y', `${y}px`);
    });
  });
}

// ═══════════════════════════════════════════════════════════════
//  PROJECT MODAL
// ═══════════════════════════════════════════════════════════════
function initProjectModal() {
  const backdrop = document.getElementById('project-modal-backdrop');
  const modal = document.getElementById('project-modal');
  if (!modal || !backdrop) return;

  const modalTitle = document.getElementById('modal-title');
  const modalLink = document.getElementById('modal-link');
  const modalTags = document.getElementById('modal-tags');
  const modalBlurb = document.getElementById('modal-blurb');
  const modalDesc = document.getElementById('modal-desc');
  const closeBtn = document.getElementById('modal-close');

  document.querySelectorAll('.project-card').forEach(card => {
    card.style.cursor = 'pointer';

    card.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;

      modal.classList.remove('modal-info-only', 'modal-website-split');
      const siteMeta = document.getElementById('modal-site-meta');
      if (siteMeta) siteMeta.hidden = true;

      const imgEl = card.querySelector('img.active') || card.querySelector('img');
      const visualCover = card.querySelector('.project-visual-cover');
      const title = card.querySelector('.project-name')?.textContent || card.querySelector('.overlay-title')?.textContent;
      const linkEl = card.querySelector('.project-link-btn');
      const tagsHTML = card.querySelector('.project-tags')?.innerHTML || '';
      const blurb = card.querySelector('.project-blurb')?.innerHTML || '';
      const desc = card.querySelector('.project-desc')?.innerHTML || '';

      if (title) modalTitle.textContent = title;
      if (linkEl && linkEl.href) {
        modalLink.href = linkEl.href;
        modalLink.rel = 'noopener noreferrer';
        modalLink.textContent = linkEl.textContent?.trim() || 'GitHub \u2197';
        modalLink.style.display = 'inline-flex';
      } else {
        modalLink.style.display = 'none';
      }
      modalTags.innerHTML = tagsHTML;
      modalBlurb.innerHTML = blurb;
      modalDesc.innerHTML = desc;

      const slides = card.querySelectorAll('.slide-item');
      const modalSlider = document.getElementById('modal-slider');
      const prevBtn = document.getElementById('modal-prev');
      const nextBtn = document.getElementById('modal-next');

      modalSlider.innerHTML = '';
      let currentSlideIdx = 0;

      if (slides.length > 0) {
        slides.forEach((slide, idx) => {
          const clone = slide.cloneNode(true);
          if (idx === 0) clone.classList.add('active');
          else clone.classList.remove('active');
          modalSlider.appendChild(clone);
        });
      } else if (imgEl) {
        const clone = imgEl.cloneNode(true);
        clone.classList.add('active');
        modalSlider.appendChild(clone);
      } else if (visualCover) {
        const clone = visualCover.cloneNode(true);
        clone.classList.add('active');
        modalSlider.appendChild(clone);
      }

      if (slides.length > 1) {
        prevBtn.style.display = 'flex';
        nextBtn.style.display = 'flex';

        const updateSlides = (newIdx) => {
          const modalSlides = modalSlider.children;
          if (modalSlides[currentSlideIdx].tagName === 'VIDEO') modalSlides[currentSlideIdx].pause();
          modalSlides[currentSlideIdx].classList.remove('active');
          currentSlideIdx = newIdx;
          modalSlides[currentSlideIdx].classList.add('active');
          if (modalSlides[currentSlideIdx].tagName === 'VIDEO') {
            modalSlides[currentSlideIdx].currentTime = 0;
            modalSlides[currentSlideIdx].play().catch(() => { });
          }
        };

        nextBtn.onclick = (e) => {
          e.stopPropagation();
          updateSlides((currentSlideIdx + 1) % slides.length);
        };
        prevBtn.onclick = (e) => {
          e.stopPropagation();
          updateSlides((currentSlideIdx - 1 + slides.length) % slides.length);
        };
      } else {
        prevBtn.style.display = 'none';
        nextBtn.style.display = 'none';
      }

      backdrop.classList.add('active');
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    });
  });

  const closeModal = () => {
    backdrop.classList.remove('active');
    modal.classList.remove('active');
    const vaultOpen = document.getElementById('projects')?.dataset.vaultState === 'open';
    if (!vaultOpen) document.body.style.overflow = '';
  };

  closeBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', closeModal);
}

// ═══════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCinematicIntro);
} else {
  initCinematicIntro();
}
