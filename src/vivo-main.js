// ═══════════════════════════════════════════════════════════════
// VIVO PORTFOLIO — Full Cinematic JS
// Zero-lag intro + instant main reveal + lazy below-fold hydration
// ═══════════════════════════════════════════════════════════════

import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import TargetCursor from './TargetCursor.js';
import BubbleMenu from './BubbleMenu.js';
import RippleSlider from './RippleSlider.js';
import InteractiveParticles from './InteractiveParticles.js';
import { initBorderGlow } from './BorderGlow.js';
import { initGithubFetch } from './GithubFetch.js';
import { initVengenceMusicPlayer } from './js/music-player.js';
import { CinematicIntro } from './CinematicIntro.js';
import {
  initDevBackdrop,
  initDevFeatures,
  initSkillsUniverse,
  initSkillPhysicsPile,
  initJourneyTimeline,
  initProjectsAmphitheater,
  initFinaleCurtain
} from './CinematicScenes.js';

gsap.registerPlugin(ScrollTrigger);

// Initialize Lenis for smooth scrolling
const lenis = new Lenis({
  lerp: 0.08,
  smoothWheel: true,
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
let scrollPreloadStarted = false;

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
    resizeCanvas();
    drawFrame(0);
  };
}

function preloadRemainingFrames() {
  if (scrollPreloadStarted) return;
  scrollPreloadStarted = true;

  const BATCH_SIZE = 18;
  let nextIdx = 1;

  const loadBatch = () => {
    if (nextIdx >= TOTAL_FRAMES) return;
    const end = Math.min(nextIdx + BATCH_SIZE, TOTAL_FRAMES);
    let pending = end - nextIdx;

    for (let i = nextIdx; i < end; i++) {
      const idx = i;
      const img = new Image();
      img.decoding = 'async';
      img.src = framePath(idx + 1);
      img.onload = img.onerror = () => {
        images[idx] = img;
        pending--;
        if (pending === 0) {
          nextIdx = end;
          setTimeout(loadBatch, 0);
        }
      };
    }
  };

  loadBatch();
}

// ═══════════════════════════════════════════════════════════════
//  CINEMATIC INTRO & PRELOADER ORCHESTRATION
// ═══════════════════════════════════════════════════════════════
function initCinematicIntro() {
  document.body.style.overflow = 'hidden';

  const mainContent = document.querySelector('main');
  const navContent = document.querySelector('nav');
  const heroContent = document.querySelector('#hero');
  if (mainContent) mainContent.style.opacity = '0';
  if (navContent) navContent.style.opacity = '0';
  if (heroContent) heroContent.style.opacity = '0';

  preloadFrameZero();
  initHeroAndNav();

  // Warm music player artwork during PORTFOLIO hold (~1.6s) without double-binding listeners
  setTimeout(() => {
    if (!musicPlayerInitialized) {
      musicPlayerInitialized = true;
      initVengenceMusicPlayer();
    }
  }, 1600);

  const revealHeroImmediately = () => {
    resizeCanvas();
    drawFrame(0);

    [mainContent, navContent, heroContent].forEach(el => {
      if (el) {
        el.style.transition = '';
        el.style.opacity = '';
      }
    });

    if (heroTimeline && heroTimeline.paused()) {
      heroTimeline.play(0);
    }
  };

  if (!preloaderEl) {
    revealHeroImmediately();
    document.body.style.overflow = '';
    initBelowFoldFeatures();
    preloadRemainingFrames();
    return;
  }

  window.introInstance = new CinematicIntro({
    onBeforeExit: revealHeroImmediately,
    onComplete: () => {
      initBelowFoldFeatures();
      preloadRemainingFrames();
      ScrollTrigger.refresh();
    }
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

  frameCanvas.width = window.innerWidth;
  frameCanvas.height = window.innerHeight;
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
  if (navbar) {
    let lastY = 0;
    lenis.on('scroll', (e) => {
      const y = e.scroll;
      navbar.classList.toggle('scrolled', y > 60);
      if (y > 100) {
        if (y > lastY + 8) navbar.classList.add('hidden');
        else if (y < lastY - 4) navbar.classList.remove('hidden');
      } else {
        navbar.classList.remove('hidden');
      }
      lastY = y;
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      e.preventDefault();
      const target = document.querySelector(href);
      if (!target) return;
      lenis.scrollTo(target, { offset: -80 });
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

// ═══════════════════════════════════════════════════════════════
//  BELOW-FOLD PORTFOLIO FEATURES (Initialized cleanly after intro)
// ═══════════════════════════════════════════════════════════════
function initBelowFoldFeatures() {
  if (belowFoldInitialized) return;
  belowFoldInitialized = true;

  // Scroll progress bar
  gsap.to(scrollProg, {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: 1 }
  });

  // BubbleMenu Navigation (Mobile Only)
  const navItems = [
    { label: 'About', href: '#about', rotation: -8, hoverStyles: { bgColor: '#00ffff', textColor: '#111' } },
    { label: 'Experience', href: '#experience', rotation: 8, hoverStyles: { bgColor: '#ff00ff', textColor: '#fff' } },
    { label: 'Skills', href: '#skills', rotation: 8, hoverStyles: { bgColor: '#8a2be2', textColor: '#fff' } },
    { label: 'Certs', href: '#certifications', rotation: 8, hoverStyles: { bgColor: '#00bfff', textColor: '#fff' } },
    { label: 'Projects', href: '#projects', rotation: 8, hoverStyles: { bgColor: '#ff1493', textColor: '#fff' } },
    { label: 'Contact', href: '#contact', rotation: -8, hoverStyles: { bgColor: '#39ff14', textColor: '#111' } }
  ];

  new BubbleMenu({
    logo: 'A<span class="dot" style="color: #00ffff">.</span>S',
    items: navItems,
    menuBg: '#111',
    menuContentColor: '#fff',
    useFixedPosition: true,
  });

  // Pin Hero section tightly so all 192 Vivo frames play fast & finish in-frame before fading out
  heroPinTrigger = ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: () => '+=' + Math.round(window.innerHeight * 0.95),
    pin: true,
    pinSpacing: true
  });

  // Editorial filmic mask wipe on section headings
  gsap.utils.toArray('.section-title').forEach(el => {
    gsap.fromTo(el,
      { opacity: 0, y: 28, clipPath: 'inset(0 0 100% 0)' },
      {
        opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.95, ease: 'power4.out',
        clearProps: 'clipPath',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      }
    );
  });

  // Section eyebrows with smooth tracking settle
  gsap.utils.toArray('.section-eyebrow').forEach(el => {
    gsap.fromTo(el,
      { opacity: 0, x: -18, letterSpacing: '6px' },
      {
        opacity: 1, x: 0, letterSpacing: '3px', duration: 0.75, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      }
    );
  });

  // Cinematic staggered prose + portrait zoom settle in #about
  const aboutParagraphs = gsap.utils.toArray('#about .about-text p');
  if (aboutParagraphs.length) {
    gsap.fromTo(aboutParagraphs,
      { opacity: 0, y: 22 },
      {
        opacity: 1, y: 0, duration: 0.8, stagger: 0.14, ease: 'power3.out',
        scrollTrigger: { trigger: '#about .about-text', start: 'top 85%', once: true }
      }
    );
  }
  const profileFrame = document.querySelector('#about .profile-frame');
  if (profileFrame) {
    gsap.fromTo(profileFrame,
      { opacity: 0, scale: 1.06, y: 24 },
      {
        opacity: 1, scale: 1, y: 0, duration: 1.0, ease: 'power3.out',
        scrollTrigger: { trigger: profileFrame, start: 'top 85%', once: true }
      }
    );
  }

  // Generic fade-up elements (skipping sections with custom dedicated choreography)
  gsap.set('.reveal-up:not(#about .about-text p)', { opacity: 0, y: 36 });
  ScrollTrigger.batch('.reveal-up:not(#about .about-text p)', {
    start: 'top 92%', once: true,
    onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, duration: 0.85, stagger: 0.08, ease: 'power3.out' })
  });

  // About facts & focus staggered crystal reveal
  gsap.set('.fact-card, .focus-card', { opacity: 0, y: 28, scale: 0.98 });
  ScrollTrigger.batch('.fact-card, .focus-card', {
    start: 'top 92%', once: true,
    onEnter: batch => gsap.to(batch, {
      opacity: 1, y: 0, scale: 1, duration: 0.72, stagger: 0.06, ease: 'power3.out',
      clearProps: 'transform'
    })
  });

  // How I Work (#workflow): pipeline rail fill + staggered stage emergence
  const workflowCards = gsap.utils.toArray('#workflow .tool-card');
  if (workflowCards.length) {
    gsap.fromTo('#workflow .workflow-rail-fill',
      { scaleX: 0 },
      {
        scaleX: 1, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: '#workflow', start: 'top 84%', once: true }
      }
    );
    gsap.fromTo(workflowCards,
      { opacity: 0, y: 36, scale: 0.97 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.11, ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '#workflow', start: 'top 82%', once: true }
      }
    );
  }

  // Now & Active (#current-doing): staggered crystal emergence + GPU scaleX meter + counter roll-up
  const currentCards = gsap.utils.toArray('#current-doing .current-card');
  if (currentCards.length) {
    gsap.fromTo(currentCards,
      { opacity: 0, y: 40, scale: 0.97 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.85, stagger: 0.13, ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: '#current-doing', start: 'top 84%', once: true }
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
  gsap.utils.toArray('.timeline-content').forEach((el, i) => {
    gsap.fromTo(el,
      { opacity: 0, y: 42, scale: 0.97 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out', delay: i * 0.14,
        clearProps: 'transform',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      }
    );
  });

  // GitHub profile card slide + stat wave
  const ghProfile = document.querySelector('.github-profile-card');
  if (ghProfile) {
    gsap.fromTo(ghProfile,
      { opacity: 0, x: -30 },
      {
        opacity: 1, x: 0, duration: 0.85, ease: 'power3.out',
        scrollTrigger: { trigger: ghProfile, start: 'top 88%', once: true }
      }
    );
  }
  const contactPanel = document.querySelector('.contact-form-panel');
  if (contactPanel) {
    gsap.fromTo(contactPanel,
      { opacity: 0, y: 28, scale: 0.97 },
      {
        opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: contactPanel, start: 'top 88%', once: true }
      }
    );
  }

  // Skill badges entrance + Magnetic Shine + Smooth Hover
  gsap.set('.skill-badge', { opacity: 0, y: 60, scale: 0.9, rotationX: 20 });
  ScrollTrigger.batch('.skill-badge', {
    start: 'top 90%', once: true,
    onEnter: batch => {
      gsap.to(batch, {
        opacity: 1, y: 0, scale: 1, rotationX: 0,
        duration: 0.9, stagger: { each: 0.05, from: 'start', grid: 'auto' },
        ease: 'power3.out'
      });
    }
  });

  document.querySelectorAll('.skill-badge').forEach((badge) => {
    const rX = gsap.quickTo(badge, 'rotateX', { duration: 0.4, ease: 'power2.out' });
    const rY = gsap.quickTo(badge, 'rotateY', { duration: 0.4, ease: 'power2.out' });
    const press = gsap.quickTo(badge, 'y', { duration: 0.3, ease: 'power2.out' });
    let rect = null;

    badge.addEventListener('mouseenter', () => {
      rect = badge.getBoundingClientRect();
      press(3);
    });
    badge.addEventListener('mousemove', e => {
      if (!rect) rect = badge.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      badge.style.setProperty('--mx', `${x}px`);
      badge.style.setProperty('--my', `${y}px`);
      rX(((y - rect.height / 2) / (rect.height / 2)) * -12);
      rY(((x - rect.width / 2) / (rect.width / 2)) * 12);
      gsap.set(badge, { transformPerspective: 800 });
    });
    badge.addEventListener('mouseleave', () => {
      rect = null;
      press(0);
      gsap.to(badge, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    });
  });

  // GitHub stat cards
  ScrollTrigger.batch('.github-stat-card', {
    start: 'top 90%', once: true,
    onEnter: batch => gsap.fromTo(batch, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'back.out(1.5)' })
  });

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

  // Glow orbs drift
  gsap.to('.glow-orb-1', {
    y: '+=80px', yoyo: true, repeat: -1, duration: 6, ease: 'sine.inOut',
    scrollTrigger: { trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: 3, toggleActions: 'play none reverse none' }
  });

  // Staggered footer items
  gsap.fromTo('.footer-col, .footer-logo', { opacity: 0, y: 30 }, {
    opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'back.out(1.5)',
    scrollTrigger: { trigger: 'footer', start: 'top 90%', once: true }
  });

  if (!musicPlayerInitialized) {
    musicPlayerInitialized = true;
    initVengenceMusicPlayer();
  }
  initBorderGlow();
  initGithubFetch();
  initCertifications();
  initProjectSliders();
  initProjectModal();
  initDevBackdrop();
  initDevFeatures(lenis);
  initSkillsUniverse();
  initSkillPhysicsPile();
  initJourneyTimeline();
  initProjectsAmphitheater();
  initFinaleCurtain();
  initContactMorphing();
  initCreepyEyes();
  initEasterEgg();

  // Initialize footer InteractiveParticles lazily when near viewport so startup stays 60fps
  const particleContainer = document.getElementById('portrait-particle-container');
  if (particleContainer) {
    let particlesLoaded = false;
    const initFooterParticles = () => {
      if (particlesLoaded) return;
      particlesLoaded = true;
      new InteractiveParticles('portrait-particle-container', './profile.jpg');
    };
    const obs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        obs.disconnect();
        initFooterParticles();
      }
    }, { rootMargin: '900px' });
    obs.observe(particleContainer);
  }
}

function initCreepyEyes() {
  document.addEventListener('mousemove', (e) => {
    const eyes = document.querySelectorAll('.creepy-eye');
    eyes.forEach(eye => {
      const pupil = eye.querySelector('.creepy-pupil');
      if (!pupil) return;
      const rect = eye.getBoundingClientRect();
      const eyeCenterX = rect.left + rect.width / 2;
      const eyeCenterY = rect.top + rect.height / 2;

      const dx = e.clientX - eyeCenterX;
      const dy = e.clientY - eyeCenterY;
      const angle = Math.atan2(dy, dx);

      const distance = Math.min(Math.hypot(dx, dy), 100);
      const move = (distance / 100) * (rect.width / 4);

      const px = Math.cos(angle) * move;
      const py = Math.sin(angle) * move;

      pupil.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
    });
  }, { passive: true });
}

// ═══════════════════════════════════════════════════════════════
//  CERTIFICATIONS
// ═══════════════════════════════════════════════════════════════
function initCertifications() {
  const certData = [
    { tag: 'Professional', title: 'Reliance Foundation Scholarship', issuer: 'Reliance', date: '2026', img: './certificates/Reliance_certificate.png' },
    { tag: 'Professional', title: 'CDAC AI/ML Internship', issuer: 'CDAC Patna', date: 'July 2026', img: './certificates/cdac.jpeg' },
    { tag: 'Professional', title: 'Google Business Intelligence', issuer: 'Google', date: '2026', img: './certificates/google_bi.png' },
    { tag: 'Programming', title: 'Python Essentials 1', issuer: 'Cisco Networking Academy', date: 'March 2026', img: './certificates/PythonEssentials1Update20260308-31-csq1ku.jpg' },
    { tag: 'Job Simulation', title: 'AI in Action Job Sim', issuer: 'Forage', date: 'March 2026', img: './certificates/ai.jpg' },
    { tag: 'Job Simulation', title: 'GenAI Job Simulation', issuer: 'Forage (BCGX)', date: 'March 2026', img: './certificates/BCGx.jpg' },
    { tag: 'Job Simulation', title: 'Automation AI Accelerator', issuer: 'Forage (Datacom)', date: 'March 2026', img: './certificates/datacom.jpg' },
    { tag: 'Job Simulation', title: 'Technology Job Simulation', issuer: 'Forage (Deloitte)', date: 'March 2026', img: './certificates/delloite.jpg' },
    { tag: 'Job Simulation', title: 'Data Analytics Job Simulation', issuer: 'Forage (Deloitte)', date: 'March 2026', img: './certificates/io9DzWKe3PTsiS6GG_9PBTqmSxAf6zZTseP_69adad294402fe031d3389e3_1773994610066_completion_certificate.jpg' },
    { tag: 'Job Simulation', title: 'Data Visualisation Job Sim', issuer: 'Forage (TATA)', date: 'March 2026', img: './certificates/tata.jpg' },
    { tag: 'IT Foundations', title: 'Career Edge - IT Primer', issuer: 'TCS iON', date: 'April 2026', img: './certificates/Aniket_Singh_31966.jpg' },
    { tag: 'Professional', title: 'Career Edge - Young Professional', issuer: 'TCS iON', date: 'April 2026', img: './certificates/Aniket_Singh_5149129.jpg' },
    { tag: 'AI/ML', title: 'AI Tools Workshop', issuer: 'be10x', date: 'May 2026', img: './certificates/Certificate.jpg' },
    { tag: 'AI/LLMs', title: 'Claude Code in Action', issuer: 'Anthropic', date: 'March 2026', img: './certificates/certificate-kd9qzv5x6axt-1774179123.jpg' },
    { tag: 'AI/LLMs', title: 'Claude 101', issuer: 'Anthropic', date: '2026', img: './certificates/certificate-wvauctqip85m-1774193444.jpg' },
    { tag: 'AI Foundations', title: 'AI Fluency for Students', issuer: 'Anthropic', date: '2026', img: './certificates/certificate-p24r9w76ohp4-1774193986.jpg' },
    { tag: 'Professional', title: 'The Quiet Power Quiz', issuer: 'Mahindra Rise', date: '2026', img: './certificates/Aniket Singh-certificate.jpg' },
    { tag: 'Professional', title: 'AI/ML Internship Completion', issuer: 'CDAC Patna', date: 'July 2026', img: './certificates/IMG-20260710-WA0076.jpg.jpeg' },
    { tag: 'Programming', title: 'Problem Solving (Basic)', issuer: 'HackerRank', date: 'July 2026', img: './certificates/Screenshot 2026-08-13 212507.png' },
  ];

  const container = document.getElementById('ripple-slider-container');
  const cCur = document.getElementById('c3d-cur');
  const cTot = document.getElementById('c3d-tot');
  const cTag = document.getElementById('c3d-tag');
  const cTitle = document.getElementById('c3d-title');
  const cDesc = document.getElementById('c3d-desc');
  const btnNext = document.getElementById('c3d-next');
  const btnPrev = document.getElementById('c3d-prev');

  if (!container) return;

  const imageUrls = certData.map(c => c.img);
  if (cTot) cTot.textContent = certData.length;

  const updateText = (idx) => {
    if (cCur) cCur.textContent = idx + 1;
    if (cTag) cTag.textContent = certData[idx].tag;
    if (cTitle) cTitle.textContent = certData[idx].title;
    if (cDesc) cDesc.textContent = `${certData[idx].issuer} · ${certData[idx].date}`;

    gsap.fromTo('#c3d-text-area', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35 });

    if (btnPrev) btnPrev.disabled = idx === 0;
    if (btnNext) btnNext.disabled = idx === certData.length - 1;
  };

  let activeIdx = 0;

  const slider = new RippleSlider('ripple-slider-container', imageUrls, () => {
    if (slider.isAnimating) return;
    activeIdx = (activeIdx + 1) % certData.length;
    slider.transitionTo(activeIdx);
    updateText(activeIdx);
  });

  updateText(activeIdx);

  btnNext?.addEventListener('click', () => {
    if (slider.isAnimating) return;
    if (activeIdx < certData.length - 1) {
      activeIdx++;
      slider.transitionTo(activeIdx);
      updateText(activeIdx);
    }
  });

  btnPrev?.addEventListener('click', () => {
    if (slider.isAnimating) return;
    if (activeIdx > 0) {
      activeIdx--;
      slider.transitionTo(activeIdx);
      updateText(activeIdx);
    }
  });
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
//  CONTACT MORPHING POPOVER
// ═══════════════════════════════════════════════════════════════
function initContactMorphing() {
  const triggerBtn = document.getElementById('contact-trigger-btn');
  const popover = document.getElementById('contact-popover');
  const form = document.getElementById('contact-form');
  const closeBtn = document.getElementById('contact-close-btn');
  if (!triggerBtn || !popover || !form) return;

  triggerBtn.addEventListener('click', () => {
    const btnRect = triggerBtn.getBoundingClientRect();
    const initialWidth = btnRect.width;

    triggerBtn.style.opacity = '0';
    triggerBtn.style.pointerEvents = 'none';

    popover.classList.remove('contact-popover-hidden');
    gsap.set(popover, { height: 'auto', padding: '32px', width: '100%', left: 'auto', right: 0 });
    const fullHeight = popover.offsetHeight;

    if (window.innerWidth <= 480) {
      gsap.to(form, { opacity: 1, duration: 0.3 });
    } else {
      gsap.fromTo(popover,
        {
          height: btnRect.height,
          width: initialWidth,
          padding: 0,
          borderRadius: '16px'
        },
        {
          height: fullHeight,
          width: '100%',
          padding: '32px',
          borderRadius: '24px',
          duration: 0.5,
          ease: 'back.out(1.1)',
          onComplete: () => {
            gsap.set(popover, { height: 'auto' });
          }
        }
      );

      gsap.to(form, { opacity: 1, duration: 0.3, delay: 0.2 });
    }
  });

  const closePopover = () => {
    const btnRect = triggerBtn.getBoundingClientRect();
    const initialWidth = btnRect.width;
    const currentHeight = popover.offsetHeight;

    gsap.to(form, { opacity: 0, duration: 0.2 });

    if (window.innerWidth <= 480) {
      setTimeout(() => {
        popover.classList.add('contact-popover-hidden');
        triggerBtn.style.opacity = '1';
        triggerBtn.style.pointerEvents = 'auto';
      }, 200);
    } else {
      gsap.fromTo(popover,
        { height: currentHeight, width: '100%', padding: '32px' },
        {
          height: btnRect.height,
          width: initialWidth,
          padding: 0,
          borderRadius: '16px',
          duration: 0.4,
          ease: 'power3.inOut',
          onComplete: () => {
            popover.classList.add('contact-popover-hidden');
            triggerBtn.style.opacity = '1';
            triggerBtn.style.pointerEvents = 'auto';
          }
        }
      );
    }
  };

  closeBtn.addEventListener('click', closePopover);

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

  const maxDistance = 150;
  const minScale = 1;
  const maxScale = 1.35;

  dockContainer.addEventListener('mousemove', (e) => {
    dockItems.forEach((item) => {
      const rect = item.getBoundingClientRect();
      const itemCenterX = rect.left + rect.width / 2;
      const distance = Math.abs(e.clientX - itemCenterX);

      let scale = minScale;
      if (distance < maxDistance) {
        const progress = 1 - distance / maxDistance;
        const ease = 1 - Math.pow(1 - progress, 2);
        scale = minScale + (maxScale - minScale) * ease;
      }

      gsap.to(item, {
        scale: scale,
        margin: `0 ${(scale - 1) * 16}px`,
        transformOrigin: 'bottom center',
        duration: 0.15,
        ease: 'power2.out',
        overwrite: 'auto'
      });
    });
  });

  dockContainer.addEventListener('mouseleave', () => {
    dockItems.forEach((item) => {
      gsap.to(item, {
        scale: minScale,
        margin: '0px',
        duration: 0.3,
        ease: 'power2.out',
        overwrite: 'auto'
      });
    });
  });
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

    card.addEventListener('mouseenter', () => {
      if (card.closest('#projects.projects-grid-mode') || window.innerWidth <= 960) {
        gsap.to(card, { scale: 1.02, duration: 0.3 });
      }
    });
    card.addEventListener('mouseleave', () => {
      if (card.closest('#projects.projects-grid-mode') || window.innerWidth <= 960) {
        gsap.to(card, { scale: 1, duration: 0.3 });
      }
    });

    card.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;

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
    document.body.style.overflow = '';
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
