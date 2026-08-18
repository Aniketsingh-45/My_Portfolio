// ═══════════════════════════════════════════════════════════════
// VIVO PORTFOLIO — Full Cinematic JS
// Cube preloader + full-site frame scroll + GSAP animations
// ═══════════════════════════════════════════════════════════════

import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import TargetCursor from './TargetCursor.js';
import BubbleMenu from './BubbleMenu.js';
import RippleSlider from './RippleSlider.js';
import InteractiveParticles from './InteractiveParticles.js';
import { initBorderGlow } from './BorderGlow.js';
import { initGithubFetch } from './GithubFetch.js';
import { initVengenceMusicPlayer } from './js/music-player.js';

gsap.registerPlugin(ScrollTrigger);

import Lenis from 'lenis';

// Initialize Lenis for super smooth scrolling
const lenis = new Lenis({
  lerp: 0.08, // Smoothness (lower is smoother)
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
let loadedCount = 0;
let currentFrame = 0;
let mouseX = 0, mouseY = 0, ringX = 0, ringY = 0;

// ─── ELEMENTS ──────────────────────────────────────────────────
const preloaderEl = document.getElementById('preloader');
const frameCanvas = document.getElementById('frame-canvas');
const ctx = frameCanvas.getContext('2d', { alpha: false, willReadFrequently: false });
const loadingStatus = document.getElementById('loading-status');
const scrollProg = document.getElementById('scroll-progress');
const navbar = document.getElementById('navbar');
const frameCounter = document.getElementById('frame-counter');
const frameIndicator = document.getElementById('frame-indicator');

// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
//  CUBE PRELOADER
// ═══════════════════════════════════════════════════════════════
function initCubePreloader() {
  document.body.style.overflow = 'hidden';

  // Hide main content to prevent overlap while preloader is transparent
  const mainContent = document.querySelector('main');
  const navContent = document.querySelector('nav');
  const heroContent = document.querySelector('#hero');
  if (mainContent) mainContent.style.opacity = '0';
  if (navContent) navContent.style.opacity = '0';
  if (heroContent) heroContent.style.opacity = '0';

  const cube = document.getElementById('loader-cube');
  const nameEl = document.getElementById('loader-name');
  if (!preloaderEl || !cube || !nameEl) return;

  // ── Cube colours
  const faceColors = {
    front: '#00ffff', back: '#ff00ff',
    right: '#8a2be2', left: '#00bfff',
    top: '#ff1493', bottom: '#39ff14'
  };

  const cubies = [];
  const cubeWrapper = document.createElement('div');
  cubeWrapper.style.cssText = 'width:100%;height:100%;position:absolute;transform-style:preserve-3d;';
  cube.appendChild(cubeWrapper);

  // Build 27 cubies
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        const cubie = document.createElement('div');
        cubie.className = 'cubie';
        const tf = `translate3d(${x * 30}px,${y * 30}px,${z * 30}px)`;
        cubie.style.transform = tf;
        const cubieObj = { el: cubie, x, y, z, transform: tf };

        ['front', 'back', 'right', 'left', 'top', 'bottom'].forEach(faceName => {
          const face = document.createElement('div');
          face.className = `cubie-face ${faceName}`;
          let color = '#111';
          if (faceName === 'right' && x === 1) color = faceColors.right;
          if (faceName === 'left' && x === -1) color = faceColors.left;
          if (faceName === 'bottom' && y === 1) color = faceColors.bottom;
          if (faceName === 'top' && y === -1) color = faceColors.top;
          if (faceName === 'front' && z === 1) color = faceColors.front;
          if (faceName === 'back' && z === -1) color = faceColors.back;
          face.style.backgroundColor = color;
          face.style.color = color;
          cubie.appendChild(face);
        });

        cubeWrapper.appendChild(cubie);
        cubies.push(cubieObj);
      }
    }
  }

  // ── Fire canvas (optimized for smooth performance)
  const fireCanvas = document.getElementById('fire-canvas');
  let fireId;
  if (fireCanvas) {
    const fCtx = fireCanvas.getContext('2d');
    const resize = () => { fireCanvas.width = window.innerWidth; fireCanvas.height = window.innerHeight; };
    window.addEventListener('resize', resize); resize();
    const particles = [];
    const createP = () => ({
      x: Math.random() * fireCanvas.width,
      y: fireCanvas.height + 20,
      size: Math.random() * 10 + 6,
      speedY: Math.random() * 2.5 + 1.5,
      speedX: (Math.random() - 0.5) * 1.2,
      life: 0,
      maxLife: Math.random() * 50 + 30,
      color: ['#ff2d55', '#ff6b35', '#b320ff', '#00f0ff'][Math.floor(Math.random() * 4)]
    });
    const drawFire = () => {
      fCtx.clearRect(0, 0, fireCanvas.width, fireCanvas.height);
      fCtx.globalCompositeOperation = 'screen';
      if (particles.length < 35 && Math.random() > 0.4) particles.push(createP());
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y -= p.speedY; p.x += p.speedX; p.life++;
        const prog = p.life / p.maxLife;
        if (prog >= 1) { particles[i] = createP(); continue; }
        const size = Math.max(0, p.size * (1 - prog));
        const alpha = (1 - Math.pow(prog, 2)) * 0.45;
        fCtx.beginPath();
        fCtx.arc(p.x, p.y, size, 0, Math.PI * 2);
        fCtx.fillStyle = p.color;
        fCtx.globalAlpha = alpha;
        fCtx.fill();
      }
      fCtx.globalAlpha = 1;
      fireId = requestAnimationFrame(drawFire);
    };
    drawFire();
  }

  // ── Moves
  const moves = [
    { name: 'R', axis: 'x', val: 1, angle: 90 }, { name: "R'", axis: 'x', val: 1, angle: -90 },
    { name: 'L', axis: 'x', val: -1, angle: -90 }, { name: "L'", axis: 'x', val: -1, angle: 90 },
    { name: 'U', axis: 'y', val: -1, angle: -90 }, { name: "U'", axis: 'y', val: -1, angle: 90 },
    { name: 'D', axis: 'y', val: 1, angle: 90 }, { name: "D'", axis: 'y', val: 1, angle: -90 },
    { name: 'F', axis: 'z', val: 1, angle: 90 }, { name: "F'", axis: 'z', val: 1, angle: -90 },
    { name: 'B', axis: 'z', val: -1, angle: -90 }, { name: "B'", axis: 'z', val: -1, angle: 90 },
  ];

  function applyInstant(move) {
    const AU = move.axis.toUpperCase();
    cubies.filter(c => c[move.axis] === move.val).forEach(c => {
      c.transform = `rotate${AU}(${move.angle}deg) ` + c.transform;
      c.el.style.transition = 'none';
      c.el.style.transform = c.transform;
      const [ox, oy, oz] = [c.x, c.y, c.z];
      if (move.axis === 'x') { if (move.angle === 90) { c.y = -oz; c.z = oy } else { c.y = oz; c.z = -oy } }
      if (move.axis === 'y') { if (move.angle === 90) { c.x = oz; c.z = -ox } else { c.x = -oz; c.z = ox } }
      if (move.axis === 'z') { if (move.angle === 90) { c.x = -oy; c.y = ox } else { c.x = oy; c.y = -ox } }
    });
  }

  function performMove(move, dur, cb) {
    const AU = move.axis.toUpperCase();
    const slice = document.createElement('div');
    slice.style.cssText = `position:absolute;width:100%;height:100%;transform-style:preserve-3d;transition:transform ${dur}ms cubic-bezier(0.25,1,0.5,1)`;
    cubeWrapper.appendChild(slice);
    const affected = cubies.filter(c => c[move.axis] === move.val);
    affected.forEach(c => slice.appendChild(c.el));
    slice.getBoundingClientRect();
    slice.style.transform = `rotate${AU}(${move.angle}deg)`;
    setTimeout(() => {
      affected.forEach(c => {
        c.transform = `rotate${AU}(${move.angle}deg) ` + c.transform;
        c.el.style.transition = 'none';
        c.el.style.transform = c.transform;
        cubeWrapper.appendChild(c.el);
        const [ox, oy, oz] = [c.x, c.y, c.z];
        if (move.axis === 'x') { if (move.angle === 90) { c.y = -oz; c.z = oy } else { c.y = oz; c.z = -oy } }
        if (move.axis === 'y') { if (move.angle === 90) { c.x = oz; c.z = -ox } else { c.x = -oz; c.z = ox } }
        if (move.axis === 'z') { if (move.angle === 90) { c.x = -oy; c.y = ox } else { c.x = oy; c.y = -ox } }
      });
      slice.remove();
      if (cb) cb();
    }, dur);
  }

  // Scramble
  const baseMoves = moves.filter(m => !m.name.includes("'"));
  const scramble = [], solve = [];
  for (let i = 0; i < 15; i++) {
    const m = baseMoves[Math.floor(Math.random() * baseMoves.length)];
    scramble.push(m);
    solve.unshift(moves.find(x => x.name === m.name + "'") || moves.find(x => x.name === m.name.replace("'", "")));
  }
  scramble.forEach(applyInstant);

  // ── Loading: preload frames while cube animates
  let loadedFrames = 0;
  const progressRingFill = document.getElementById('progress-ring-fill');
  const preloaderPct = document.getElementById('preloader-pct');
  const circumference = 2 * Math.PI * 90; // r=90
  let lastRenderedPct = -1; // debounce DOM writes

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const img = new Image();
    img.decoding = 'async';
    img.src = framePath(i + 1);
    img.onload = img.onerror = () => {
      loadedFrames++;
      images[i] = img;
      const pct = Math.round((loadedFrames / TOTAL_FRAMES) * 100);
      // Only update DOM when percentage actually changes (debounce)
      if (pct !== lastRenderedPct) {
        lastRenderedPct = pct;
        if (loadingStatus) loadingStatus.textContent = `LOADING FRAMES  ${pct}%`;
        if (preloaderPct) preloaderPct.textContent = pct;
        if (progressRingFill) {
          const offset = circumference - (circumference * pct / 100);
          progressRingFill.style.strokeDashoffset = offset;
        }
      }
      loadedCount = loadedFrames;
    };
    images[i] = img;
  }

  // ── Solve loop
  let solveIdx = 0, complete = false;
  function nextMove() {
    if (complete) return;
    const progress = TOTAL_FRAMES === 0 ? 100 : (loadedCount / TOTAL_FRAMES) * 100;
    const expected = Math.floor((progress / 100) * solve.length);
    if (solveIdx < expected && solveIdx < solve.length) {
      const dur = Math.max(110, 300 - solveIdx * 10);
      performMove(solve[solveIdx], dur, () => { solveIdx++; nextMove(); });
    } else {
      if (progress >= 100 && solveIdx >= solve.length) finishPreloader();
      else setTimeout(nextMove, 50);
    }
  }
  setTimeout(nextMove, 300);
  setTimeout(() => { if (!complete) loadedCount = TOTAL_FRAMES; }, 6000);

  function finishPreloader() {
    if (complete) return;
    complete = true;

    // Draw first frame immediately
    resizeCanvas();
    drawFrame(0);

    // Fill progress ring completely
    if (progressRingFill) progressRingFill.style.strokeDashoffset = '0';
    if (preloaderPct) preloaderPct.textContent = '100';

    // Cube flourish + flash
    cube.classList.add('flourish');
    document.querySelectorAll('.cubie-face').forEach(face => {
      if (face.style.color !== 'rgb(17,17,17)' && face.style.color !== '#111') {
        face.classList.add('flash');
      }
    });

    // Name ignite — start immediately (overlaps with cube flourish)
    nameEl.classList.add('reveal');
    if (loadingStatus) {
      loadingStatus.style.transition = 'opacity 0.3s ease';
      loadingStatus.style.opacity = '0';
    }
    nameEl.querySelectorAll('span').forEach((sp, i) => { sp.style.animationDelay = `${i * 0.04}s`; });

    // Tagline starts typing almost immediately
    const tagline = document.getElementById('preloader-tagline');
    if (tagline) {
      setTimeout(() => tagline.classList.add('typing'), 200);
    }

    // Fade out preloader quickly after name is visible
    setTimeout(() => {
      // Initialize GSAP animations FIRST.
      // This applies opacity: 0 to all hero elements so they don't flash statically.
      initPortfolioAnimations();

      // Make content visible BEFORE preloader fades — clear all inline opacity
      const heroContent = document.querySelector('#hero');
      [mainContent, navContent, heroContent].forEach(el => {
        if (el) {
          el.style.transition = '';
          el.style.opacity = '';
        }
      });

      // Fade out the preloader
      preloaderEl.style.transition = 'opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1)';
      preloaderEl.style.opacity = '0';
      if (typeof fireId !== 'undefined') cancelAnimationFrame(fireId);

      setTimeout(() => {
        preloaderEl.style.display = 'none';
        document.body.style.overflow = '';
        frameIndicator.style.opacity = '1';
      }, 700);
    }, 1000);
  }
}

// ═══════════════════════════════════════════════════════════════
//  CANVAS — Full-site frame scrubbing
// ═══════════════════════════════════════════════════════════════
let lastWidth = 0;
function resizeCanvas() {
  // Prevent mobile address bar scroll from triggering jumpy resizes
  if (Math.abs(window.innerWidth - lastWidth) < 20 && frameCanvas.width > 0) return;
  lastWidth = window.innerWidth;

  frameCanvas.width = window.innerWidth;
  frameCanvas.height = window.innerHeight;
  drawFrame(currentFrame);
}

function drawFrame(idx) {
  const img = images[idx];
  if (!img || !img.complete || img.naturalWidth === 0) return;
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
(function animFrame() {
  if (Math.abs(targetFrame - drawCurrentFrame) > 0.001) {
    drawCurrentFrame += (targetFrame - drawCurrentFrame) * 0.15;
    const f = Math.round(drawCurrentFrame);
    if (f !== currentFrame && f >= 0 && f < TOTAL_FRAMES) {
      currentFrame = f;
      drawFrame(currentFrame);
      if (frameCounter) frameCounter.textContent = String(currentFrame + 1).padStart(3, '0');
    }
    animFrameId = requestAnimationFrame(animFrame);
  } else {
    drawCurrentFrame = targetFrame;
    animFrameId = null;
  }
})();

// ─── Map total page scroll to 192 frames ─────────────────────
function updateFrame(scrollY = window.scrollY) {
  const maxScroll = document.body.scrollHeight - window.innerHeight;
  const progress = Math.min(Math.max(scrollY / maxScroll, 0), 1);
  // Linear mapping so frame starts changing immediately with scroll
  targetFrame = Math.min(Math.round(progress * (TOTAL_FRAMES - 1)), TOTAL_FRAMES - 1);
  if (animFrameId === null) {
    animFrameId = requestAnimationFrame(function animFrame() {
      if (Math.abs(targetFrame - drawCurrentFrame) > 0.001) {
        drawCurrentFrame += (targetFrame - drawCurrentFrame) * 0.4; // Tighter tracking with Lenis
        const f = Math.round(drawCurrentFrame);
        if (f !== currentFrame && f >= 0 && f < TOTAL_FRAMES) {
          currentFrame = f;
          drawFrame(currentFrame);
          if (frameCounter) frameCounter.textContent = String(currentFrame + 1).padStart(3, '0');
        }
        animFrameId = requestAnimationFrame(animFrame);
      } else {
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
  targetSelector: 'a, button, .cursor-target',
  cursorColor: '#00ffff',
  cursorColorOnTarget: '#ff00ff',
  spinDuration: 2,
  hoverDuration: 0.2,
  parallaxOn: true,
  hideDefaultCursor: false
});

// ═══════════════════════════════════════════════════════════════
//  PORTFOLIO ANIMATIONS (called after preloader exits)
// ═══════════════════════════════════════════════════════════════
function initPortfolioAnimations() {

  // ── Scroll progress bar
  gsap.to(scrollProg, {
    scaleX: 1, ease: 'none',
    scrollTrigger: { trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: 1 }
  });

  // ── Navbar behaviour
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

  // ── BubbleMenu Navigation (Mobile Only)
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

  // Smooth anchor scroll using Lenis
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

  // Back to top using Lenis
  document.getElementById('back-to-top')?.addEventListener('click', () => lenis.scrollTo(0));

  // ── Hero entrance
  const heroTL = gsap.timeline({ delay: 0.1 });
  heroTL
    .fromTo('.hero-eyebrow', { opacity: 0, y: 30, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, ease: 'power3.out' })
    .fromTo('.hero-name',
      { opacity: 0, y: 80, scale: 0.95, filter: 'blur(20px)', rotationX: 15 },
      { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', rotationX: 0, duration: 1.8, ease: 'power4.out' },
      '-=0.8'
    )
    .fromTo('.hero-divider', { opacity: 0, scaleX: 0, transformOrigin: 'left' }, { opacity: 1, scaleX: 1, duration: 1.2, ease: 'power3.inOut' }, '-=1.2')
    .fromTo('.hero-subtitle', { opacity: 0, y: 30, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, ease: 'power3.out' }, '-=1.0')
    .fromTo('.hero-stats .hero-stat-item', { opacity: 0, y: 30, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 1.0, ease: 'back.out(1.5)', stagger: 0.1 }, '-=0.8')
    .fromTo('.hero-cta .creepy-btn', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 }, '-=0.8');

  // ── Pin Hero section while scrolling starts
  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: '+=250', // Pin for ~5 frames of scrolling then release
    pin: true,
    pinSpacing: true
  });

  // ── Section titles (Bebas — no SplitType, just fade-slide)
  gsap.utils.toArray('.section-title').forEach(el => {
    gsap.fromTo(el,
      { opacity: 0, y: 60, skewY: 2 },
      {
        opacity: 1, y: 0, skewY: 0, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      }
    );
  });

  // Section eyebrows
  gsap.utils.toArray('.section-eyebrow').forEach(el => {
    gsap.fromTo(el,
      { opacity: 0, x: -24 },
      {
        opacity: 1, x: 0, duration: 0.8, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      }
    );
  });

  // ── Fade-up batch (all generic cards / paras)
  ScrollTrigger.batch('.reveal-up', {
    start: 'top 94%', once: true,
    onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, duration: 1.0, stagger: 0.1, ease: 'back.out(1.5)' })
  });
  gsap.set('.reveal-up', { opacity: 0, y: 50 });

  // ── Fact / focus cards
  ScrollTrigger.batch('.fact-card, .focus-card, .current-card, .beyond-card, .tool-card', {
    start: 'top 98%', once: true,
    onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.06, ease: 'back.out(1.5)' })
  });
  gsap.set('.fact-card, .focus-card, .current-card, .beyond-card, .tool-card', { opacity: 0, y: 40, scale: 0.97 });

  // ── Timeline draw
  gsap.to('#timeline-progress', {
    height: '100%', ease: 'none',
    scrollTrigger: { trigger: '.timeline', start: 'top center', end: 'bottom center', scrub: 1.5 }
  });

  // ── Timeline items
  gsap.utils.toArray('.timeline-content').forEach((el, i) => {
    gsap.fromTo(el,
      { opacity: 0, x: -60, scale: 0.95, rotationY: -15, transformPerspective: 1000 },
      {
        opacity: 1, x: 0, scale: 1, rotationY: 0, duration: 1.2, ease: 'back.out(1.4)', delay: i * 0.15,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      }
    );
  });

  // ── Skill badges entrance + Magnetic Shine + Smooth Hover
  gsap.set('.skill-badge', { opacity: 0, y: 60, scale: 0.9, rotationX: 20 });
  ScrollTrigger.batch('.skill-badge', {
    start: 'top 90%', once: true,
    onEnter: batch => {
      gsap.to(batch, {
        opacity: 1, y: 0, scale: 1, rotationX: 0,
        duration: 1.0, stagger: { each: 0.05, from: 'start', grid: 'auto' },
        ease: 'power3.out'
      });
    }
  });

  document.querySelectorAll('.skill-badge').forEach((badge, i) => {
    const rX = gsap.quickTo(badge, 'rotateX', { duration: 0.4, ease: 'power2.out' });
    const rY = gsap.quickTo(badge, 'rotateY', { duration: 0.4, ease: 'power2.out' });
    const press = gsap.quickTo(badge, 'y', { duration: 0.3, ease: 'power2.out' });
    let rect = null;

    badge.addEventListener('mouseenter', () => {
      rect = badge.getBoundingClientRect();
      press(3); // Physical press down distance
    });
    badge.addEventListener('mousemove', e => {
      if (!rect) rect = badge.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Update custom properties for the metallic shine
      badge.style.setProperty('--mx', `${x}px`);
      badge.style.setProperty('--my', `${y}px`);

      // 3D tilt
      rX(((y - rect.height / 2) / (rect.height / 2)) * -12);
      rY(((x - rect.width / 2) / (rect.width / 2)) * 12);
      gsap.set(badge, { transformPerspective: 800 });
    });
    badge.addEventListener('mouseleave', () => {
      rect = null;
      press(0); // Release press
      gsap.to(badge, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    });
  });

  // ── GitHub stat cards
  ScrollTrigger.batch('.github-stat-card', {
    start: 'top 90%', once: true,
    onEnter: batch => gsap.fromTo(batch, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'back.out(1.5)' })
  });

  // ── Project cards
  gsap.utils.toArray('.project-card').forEach((card, i) => {
    gsap.fromTo(card,
      { opacity: 0, y: 60 },
      {
        opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', delay: i * 0.12,
        scrollTrigger: { trigger: card, start: 'top 88%', once: true }
      }
    );
  });

  // ── Count up
  document.querySelectorAll('[data-count]').forEach(el => {
    const targetText = el.getAttribute('data-count');
    const target = parseFloat(targetText.replace(/[^0-9.]/g, ''));
    const suffix = targetText.replace(/[0-9.]/g, ''); // Extract things like '+' or '%'
    if (isNaN(target)) return;

    // Set initial state
    el.textContent = '0' + suffix;

    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: () => {
        const start = performance.now(), dur = 2000;
        const tick = now => {
          const t = Math.min((now - start) / dur, 1);
          // spring-like ease similar to bounce: 0 in framer-motion (easeOutExpo)
          const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
          el.textContent = Math.round(eased * target) + suffix;
          if (t < 1) requestAnimationFrame(tick); else el.textContent = targetText;
        };
        requestAnimationFrame(tick);
      }
    });
  });

  // ── Contact section heading
  gsap.utils.toArray('.contact-info .section-title').forEach(el => {
    gsap.fromTo(el,
      { opacity: 0, y: 80 },
      {
        opacity: 1, y: 0, duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      }
    );
  });

  // ── Glow orbs drift
  gsap.to('.glow-orb-1', {
    y: '+=80px', yoyo: true, repeat: -1, duration: 6, ease: 'sine.inOut',
    scrollTrigger: { trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: 3, toggleActions: 'play none reverse none' }
  });

  // ── Staggered footer items
  gsap.fromTo('.footer-col, .footer-logo', { opacity: 0, y: 30 }, {
    opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'back.out(1.5)',
    scrollTrigger: { trigger: 'footer', start: 'top 90%', once: true }
  });

  // ── Init other interactive features
  initCertifications();
  initProjectSliders();
  initContactMorphing();
  initCreepyEyes();
  initEasterEgg();
  initVengenceMusicPlayer();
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
      const move = (distance / 100) * (rect.width / 4); // max move is 1/4 of eye width

      const px = Math.cos(angle) * move;
      const py = Math.sin(angle) * move;

      pupil.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
    });
  });
}

// ═══════════════════════════════════════════════════════════════
//  CERTIFICATIONS
// ═══════════════════════════════════════════════════════════════
function initCertifications() {
  const certData = [
    { tag: 'Professional', title: 'Reliance Foundation Scholarship', issuer: 'Reliance', date: '2026', img: './certificates/Reliance_certificate.png', filter: 'Professional' },
    { tag: 'Professional', title: 'CDAC AI/ML Internship', issuer: 'CDAC Patna', date: 'July 2026', img: './certificates/cdac.jpeg', filter: 'Professional' },
    { tag: 'Professional', title: 'Google Business Intelligence', issuer: 'Google', date: '2026', img: './certificates/google_bi.png', filter: 'Professional' },
    { tag: 'Programming', title: 'Python Essentials 1', issuer: 'Cisco Networking Academy', date: 'March 2026', img: './certificates/PythonEssentials1Update20260308-31-csq1ku.jpg', filter: 'Programming' },
    { tag: 'Job Simulation', title: 'AI in Action Job Sim', issuer: 'Forage', date: 'March 2026', img: './certificates/ai.jpg', filter: 'Job Simulation' },
    { tag: 'Job Simulation', title: 'GenAI Job Simulation', issuer: 'Forage (BCGX)', date: 'March 2026', img: './certificates/BCGx.jpg', filter: 'Job Simulation' },
    { tag: 'Job Simulation', title: 'Automation AI Accelerator', issuer: 'Forage (Datacom)', date: 'March 2026', img: './certificates/datacom.jpg', filter: 'Job Simulation' },
    { tag: 'Job Simulation', title: 'Technology Job Simulation', issuer: 'Forage (Deloitte)', date: 'March 2026', img: './certificates/delloite.jpg', filter: 'Job Simulation' },
    { tag: 'Job Simulation', title: 'Data Analytics Job Simulation', issuer: 'Forage (Deloitte)', date: 'March 2026', img: './certificates/io9DzWKe3PTsiS6GG_9PBTqmSxAf6zZTseP_69adad294402fe031d3389e3_1773994610066_completion_certificate.jpg', filter: 'Job Simulation' },
    { tag: 'Job Simulation', title: 'Data Visualisation Job Sim', issuer: 'Forage (TATA)', date: 'March 2026', img: './certificates/tata.jpg', filter: 'Job Simulation' },
    { tag: 'IT Foundations', title: 'Career Edge - IT Primer', issuer: 'TCS iON', date: 'April 2026', img: './certificates/Aniket_Singh_31966.jpg', filter: 'IT Foundations' },
    { tag: 'Professional', title: 'Career Edge - Young Professional', issuer: 'TCS iON', date: 'April 2026', img: './certificates/Aniket_Singh_5149129.jpg', filter: 'Professional' },
    { tag: 'AI/ML', title: 'AI Tools Workshop', issuer: 'be10x', date: 'May 2026', img: './certificates/Certificate.jpg', filter: 'AI/ML' },
    { tag: 'AI/LLMs', title: 'Claude Code in Action', issuer: 'Anthropic', date: 'March 2026', img: './certificates/certificate-kd9qzv5x6axt-1774179123.jpg', filter: 'AI/ML' },
    { tag: 'AI/LLMs', title: 'Claude 101', issuer: 'Anthropic', date: '2026', img: './certificates/certificate-wvauctqip85m-1774193444.jpg', filter: 'AI/ML' },
    { tag: 'AI Foundations', title: 'AI Fluency for Students', issuer: 'Anthropic', date: '2026', img: './certificates/certificate-p24r9w76ohp4-1774193986.jpg', filter: 'AI/ML' },
    { tag: 'Professional', title: 'The Quiet Power Quiz', issuer: 'Mahindra Rise', date: '2026', img: './certificates/Aniket Singh-certificate.jpg', filter: 'Professional' },
    { tag: 'Professional', title: 'AI/ML Internship Completion', issuer: 'CDAC Patna', date: 'July 2026', img: './certificates/IMG-20260710-WA0076.jpg.jpeg', filter: 'Professional' },
    { tag: 'Programming', title: 'Problem Solving (Basic)', issuer: 'HackerRank', date: 'July 2026', img: './certificates/Screenshot 2026-08-13 212507.png', filter: 'Programming' },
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

  // Lightbox
  const lightbox = document.getElementById('cert-lightbox');
  const lbImg = document.getElementById('cert-lb-img');
  const lbBg = document.getElementById('cert-lb-bg');
  const lbClose = document.getElementById('cert-lb-close');

  let activeIdx = 0;

  const slider = new RippleSlider('ripple-slider-container', imageUrls, (idx) => {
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

  lbClose?.addEventListener('click', () => lightbox.classList.remove('open'));
  lbBg?.addEventListener('click', () => lightbox.classList.remove('open'));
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
    const containerRect = document.getElementById('contact-popover-container').getBoundingClientRect();
    const initialLeft = btnRect.left - containerRect.left;
    const initialWidth = btnRect.width;

    // Hide trigger button visually but keep space
    triggerBtn.style.opacity = '0';
    triggerBtn.style.pointerEvents = 'none';

    // Show popover and calculate full height
    popover.classList.remove('contact-popover-hidden');
    gsap.set(popover, { height: 'auto', padding: '32px', width: '100%', left: 'auto', right: 0 });
    const fullHeight = popover.offsetHeight;

    if (window.innerWidth <= 480) {
      gsap.to(form, { opacity: 1, duration: 0.3 });
    } else {
      // Animate popover from button size to full size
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
  
      // Fade in form
      gsap.to(form, { opacity: 1, duration: 0.3, delay: 0.2 });
    }
  });

  const closePopover = () => {
    const btnRect = triggerBtn.getBoundingClientRect();
    const containerRect = document.getElementById('contact-popover-container').getBoundingClientRect();
    const initialLeft = btnRect.left - containerRect.left;
    const initialWidth = btnRect.width;
    const currentHeight = popover.offsetHeight; // Grab the current dynamic height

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
        // Send via Web3Forms (free, no backend needed)
        // Replace YOUR_ACCESS_KEY with your key from https://web3forms.com/
        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            access_key: 'ad22f6b3-3d3c-4dbd-a0cc-e7a32f8815c7', // TODO: Get free key from web3forms.com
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
  const maxScale = 1.35; // Maximum magnification

  dockContainer.addEventListener('mousemove', (e) => {
    dockItems.forEach((item) => {
      const rect = item.getBoundingClientRect();
      const itemCenterX = rect.left + rect.width / 2;
      const distance = Math.abs(e.clientX - itemCenterX);

      let scale = minScale;
      if (distance < maxDistance) {
        // Smooth falloff (cosine like or linear)
        const progress = 1 - distance / maxDistance;
        // Ease out quad for smoother bell curve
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

  const modalImg = document.getElementById('modal-img');
  const modalTitle = document.getElementById('modal-title');
  const modalLink = document.getElementById('modal-link');
  const modalTags = document.getElementById('modal-tags');
  const modalBlurb = document.getElementById('modal-blurb');
  const modalDesc = document.getElementById('modal-desc');
  const closeBtn = document.getElementById('modal-close');

  document.querySelectorAll('.project-card').forEach(card => {
    card.style.cursor = 'pointer';

    // Add simple hover effect
    card.addEventListener('mouseenter', () => gsap.to(card, { scale: 1.02, duration: 0.3 }));
    card.addEventListener('mouseleave', () => gsap.to(card, { scale: 1, duration: 0.3 }));

    card.addEventListener('click', (e) => {
      // Don't trigger if clicked on link inside card
      if (e.target.closest('a')) return;

      // Get Data from card
      const imgEl = card.querySelector('img.active') || card.querySelector('img');
      const title = card.querySelector('.project-name')?.textContent || card.querySelector('.overlay-title')?.textContent;
      const linkEl = card.querySelector('.project-link-btn');
      const tagsHTML = card.querySelector('.project-tags')?.innerHTML || '';
      const blurb = card.querySelector('.project-blurb')?.innerHTML || '';
      const desc = card.querySelector('.project-desc')?.innerHTML || '';

      // Populate Modal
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

      // Handle Slider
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

      // Show Modal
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
// ═══════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  initCubePreloader();
  initDockEffect();
  initButtonGlow();
  initProjectModal();
  initBorderGlow();
  initGithubFetch();

  // Initialize Interactive Particles Portrait
  new InteractiveParticles('portrait-particle-container', './assets/aniket_portrait.jpg');


});
