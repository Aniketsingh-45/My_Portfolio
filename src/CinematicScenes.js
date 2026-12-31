// ═══════════════════════════════════════════════════════════════
// CINEMATIC SCENES — video/design.mp4 Interactive 3D & Scroll Engine
// 1. Orbital Skills Universe (#skills)
// 2. Curved Journey Through Time Ribbon (#experience)
// 3. 3D Curved Project Amphitheater (#projects)
// 4. Monumental Typographic Smoke Curtain (#finale)
// All offscreen rAF loops auto-pause via IntersectionObserver (60fps)
// ═══════════════════════════════════════════════════════════════

import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { mountFolder } from './Folder.js';
import { mountFlexCarousel, buildPosterDataUrl } from './FlexCarousel.js';
import {
  CERT_DATA,
  WEBSITE_SHOWCASE_DATA,
  MAIN_PROJECTS_FOLDER_ITEMS,
  ML_PROJECTS_FOLDER_ITEMS,
  PROJECT_SHOWCASE_DATA
} from './vaultData.js';

// Helper: observe visibility to run callbacks only while section is on screen
function observeVisibility(el, onEnter, onLeave) {
  if (!el) return;
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) onEnter();
        else onLeave();
      });
    },
    { threshold: 0.03 }
  );
  obs.observe(el);
}

// ═══════════════════════════════════════════════════════════════
// UNIFIED CREATIVE-UNIVERSE BACKDROP (#dev-backdrop-canvas)
// Seamless crimson velvet studio aura + breathing ember/stardust cosmos
// active across every section below Hero
// ═══════════════════════════════════════════════════════════════
export function initDevBackdrop() {
  const canvas = document.getElementById('dev-backdrop-canvas');
  const shellEl = document.querySelector('.post-hero-shell') || document.querySelector('main');
  if (!canvas || !shellEl) return;

  const ctx = canvas.getContext('2d', { alpha: false });
  let w = 0;
  let h = 0;
  let isVisible = false;
  let isVaultOpen = false;
  let rafId = null;
  let lastNow = performance.now();
  let lastDraw = 0;
  let lastScrollY = window.scrollY;
  let scrollDrift = 0;
  let pointerX = 0;
  let pointerY = 0;
  let simTime = 0;

  // Pre-rendered volumetric crimson/ruby & coral glow orbs (0 ctx.shadowBlur)
  const makeGlowSprite = (stops) => {
    const size = 460;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d');
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.5);
    stops.forEach(([pos, col]) => g.addColorStop(pos, col));
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
    return off;
  };

  const primaryCrimsonOrb = makeGlowSprite([
    [0, 'rgba(255, 45, 85, 0.36)'],
    [0.34, 'rgba(155, 4, 28, 0.22)'],
    [0.68, 'rgba(65, 2, 24, 0.08)'],
    [1, 'rgba(6, 0, 10, 0)']
  ]);

  const warmEmberOrb = makeGlowSprite([
    [0, 'rgba(255, 107, 53, 0.24)'],
    [0.42, 'rgba(179, 20, 68, 0.12)'],
    [0.75, 'rgba(40, 0, 18, 0.04)'],
    [1, 'rgba(6, 0, 10, 0)']
  ]);

  const palette = ['#ff2d55', '#ff5c7c', '#ff9f43', '#ff7b54', '#ffd6cc'];
  let stars = [];
  let cachedBgGrad = null;
  let mouseX = -9999;
  let mouseY = -9999;
  const ripples = [];

  const BACKDROP_SCALE = 0.5;
  let shellTopDoc = shellEl.getBoundingClientRect().top + window.scrollY;

  const setup = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.max(1, Math.round(w * BACKDROP_SCALE));
    canvas.height = Math.max(1, Math.round(h * BACKDROP_SCALE));
    ctx.setTransform(BACKDROP_SCALE, 0, 0, BACKDROP_SCALE, 0, 0);
    shellTopDoc = shellEl.getBoundingClientRect().top + window.scrollY;

    // Cache radial base wash once per resize instead of allocating per frame
    cachedBgGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.52,
      w * 0.03,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78
    );
    cachedBgGrad.addColorStop(0, '#18020c');
    cachedBgGrad.addColorStop(0.42, '#0b0108');
    cachedBgGrad.addColorStop(1, '#030006');

    const count = w <= 768 ? 28 : 48;
    stars = [];
    for (let i = 0; i < count; i++) {
      const depth = Math.random() * 0.8 + 0.35;
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vy: -(Math.random() * 14 + 6) * depth,
        vx: (Math.random() - 0.5) * 6,
        size: (Math.random() * 1.9 + 0.9) * (0.75 + depth * 0.35),
        alpha: Math.random() * 0.55 + 0.22,
        phase: Math.random() * Math.PI * 2,
        depth,
        color: palette[i % palette.length]
      });
    }
  };
  setup();

  window.addEventListener('resize', setup, { passive: true });
  window.addEventListener('pointermove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 44;
    pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 28;
  }, { passive: true });
  window.addEventListener('pointerleave', () => {
    mouseX = -9999;
    mouseY = -9999;
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (!isVisible) return;
    ripples.push({ x: e.clientX, y: e.clientY, r: 10, maxR: 220, alpha: 0.55 });
    // Scatter nearby embers gently outward from click
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const dx = s.x - e.clientX;
      const dy = s.y - e.clientY;
      const d = Math.hypot(dx, dy);
      if (d > 1 && d < 170) {
        const push = (1 - d / 170) * 65;
        s.vx += (dx / d) * push;
        s.vy += (dy / d) * push;
      }
    }
  }, { passive: true });

  const syncBackdropReveal = () => {
    const top = shellTopDoc - window.scrollY;
    const vh = window.innerHeight || 900;
    // Fade in smoothly as .post-hero-shell rises over Hero, staying 1.0 everywhere below Hero
    const reveal = Math.min(Math.max((vh - top) / (vh * 0.55), 0), 1);
    canvas.style.opacity = reveal.toFixed(3);
    const vis = reveal > 0.01;
    canvas.style.visibility = vis ? 'visible' : 'hidden';
    return vis;
  };
  syncBackdropReveal();

  const render = (now) => {
    const isRevealed = syncBackdropReveal();
    if (!isVisible || isVaultOpen) {
      rafId = null;
      return;
    }
    if (!isRevealed) {
      lastNow = now;
      rafId = requestAnimationFrame(render);
      return;
    }
    // Cap ambient backdrop canvas at ~35fps (28ms) to keep 2D/compositor headroom wide open during scroll
    if (now - lastDraw < 28) {
      rafId = requestAnimationFrame(render);
      return;
    }
    lastDraw = now;
    const dt = Math.min((now - lastNow) / 1000, 0.05) || 0.016;
    lastNow = now;
    simTime += dt;

    const curScroll = window.scrollY;
    const dY = curScroll - lastScrollY;
    lastScrollY = curScroll;
    scrollDrift = scrollDrift * 0.88 + dY * 0.14;

    // 0. Cached obsidian-crimson base wash (0 per-frame gradient allocations)
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = cachedBgGrad || '#06000a';
    ctx.fillRect(0, 0, w, h);

    // 1. Living breathing Creative-Universe studio auroras (screen-blended, GPU-lightweight)
    ctx.globalCompositeOperation = 'screen';

    const cx1 = w * 0.5 + Math.sin(simTime * 0.34) * (w * 0.07) + pointerX * 0.7;
    const cy1 = h * 0.54 + Math.cos(simTime * 0.26) * (h * 0.06) + pointerY * 0.5;
    const r1 = Math.max(w, h) * (0.46 + Math.sin(simTime * 0.5) * 0.035);
    ctx.globalAlpha = 0.68;
    ctx.drawImage(primaryCrimsonOrb, cx1 - r1, cy1 - r1, r1 * 2, r1 * 2);

    const cx2 = w * (0.32 + Math.cos(simTime * 0.21) * 0.14) - pointerX * 0.4;
    const cy2 = h * (0.34 + Math.sin(simTime * 0.25) * 0.10);
    const r2 = Math.max(w, h) * 0.36;
    ctx.globalAlpha = 0.48;
    ctx.drawImage(warmEmberOrb, cx2 - r2, cy2 - r2, r2 * 2, r2 * 2);

    // Interactive soft crimson spotlight following mouse cursor
    if (mouseX > -500) {
      const mr = 200;
      ctx.globalAlpha = 0.32;
      ctx.drawImage(primaryCrimsonOrb, mouseX - mr, mouseY - mr, mr * 2, mr * 2);
    }

    // 2. Developer dot-matrix grid illuminated exclusively around the mouse cursor
    ctx.globalCompositeOperation = 'source-over';
    const gridSpacing = 48;
    const scrollOffset = (curScroll * 0.25) % gridSpacing;
    if (mouseX > -500) {
      const startGx = Math.max(0, Math.floor((mouseX - 185) / gridSpacing) * gridSpacing);
      const endGx = Math.min(w, mouseX + 185);
      const startGy = Math.max(0, Math.floor((mouseY - 185) / gridSpacing) * gridSpacing - scrollOffset);
      const endGy = Math.min(h, mouseY + 185);
      for (let gx = startGx; gx <= endGx; gx += gridSpacing) {
        for (let gy = startGy; gy <= endGy; gy += gridSpacing) {
          const d = Math.hypot(gx - mouseX, gy - mouseY);
          if (d < 185) {
            const falloff = (1 - d / 185);
            ctx.globalAlpha = falloff * falloff * 0.48;
            ctx.fillStyle = d < 75 ? '#ff6b35' : '#ff2d55';
            ctx.fillRect(gx - 1, gy - 1, 2, 2);
          }
        }
      }
    }

    // 3. Whisper-quiet large studio orbital arcs drifting lazily with scroll
    ctx.save();
    ctx.translate(w * 0.5 + pointerX * 0.25, h * 0.52 + pointerY * 0.2);
    ctx.rotate(-0.11 + Math.sin(simTime * 0.16) * 0.035);
    ctx.strokeStyle = 'rgba(255, 45, 85, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.46, h * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(0.22);
    ctx.strokeStyle = 'rgba(255, 107, 53, 0.04)';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.34, h * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4. Rising crimson/amber stardust + interactive neural filaments near cursor
    const activeNearMouse = [];
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      // Damp burst velocity back toward smooth upward float
      s.vx *= 0.985;
      s.vy += (-(10 * s.depth) - s.vy) * 0.02;

      s.x += (s.vx + Math.sin(simTime * 0.9 + s.phase) * 4) * dt;
      s.y += s.vy * dt - scrollDrift * s.depth * 0.35;

      // Subtle magnetic cursor pull when pointer hovers close
      if (mouseX > -500) {
        const dx = mouseX - s.x;
        const dy = mouseY - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 175) {
          s.x += (dx / Math.max(20, dist)) * 18 * dt;
          s.y += (dy / Math.max(20, dist)) * 18 * dt;
          if (dist < 150) activeNearMouse.push({ s, dist });
        }
      }

      if (s.y < -12) {
        s.y = h + 12;
        s.x = Math.random() * w;
      } else if (s.y > h + 12) {
        s.y = -12;
        s.x = Math.random() * w;
      }
      if (s.x < -12) s.x = w + 12;
      if (s.x > w + 12) s.x = -12;

      const twinkle = 0.72 + Math.sin(simTime * 2.2 + s.phase) * 0.28;
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }

    // Neural constellation lines strictly inside pointer interaction zone (capped to avoid O(n^2) spikes)
    if (activeNearMouse.length > 0) {
      const limit = Math.min(activeNearMouse.length, 16);
      ctx.lineWidth = 1;
      for (let i = 0; i < limit; i++) {
        const a = activeNearMouse[i];
        ctx.globalAlpha = (1 - a.dist / 150) * 0.28;
        ctx.strokeStyle = '#ff2d55';
        ctx.beginPath();
        ctx.moveTo(a.s.x, a.s.y);
        ctx.lineTo(mouseX, mouseY);
        ctx.stroke();

        for (let j = i + 1; j < limit; j++) {
          const b = activeNearMouse[j];
          const pairDist = Math.hypot(a.s.x - b.s.x, a.s.y - b.s.y);
          if (pairDist < 110) {
            ctx.globalAlpha = (1 - pairDist / 110) * 0.20;
            ctx.strokeStyle = '#ff6b35';
            ctx.beginPath();
            ctx.moveTo(a.s.x, a.s.y);
            ctx.lineTo(b.s.x, b.s.y);
            ctx.stroke();
          }
        }
      }
    }

    // 5. Click radar ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 240 * dt;
      rp.alpha -= 0.75 * dt;
      if (rp.alpha <= 0 || rp.r >= rp.maxR) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = rp.alpha;
      ctx.strokeStyle = '#ff2d55';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    rafId = requestAnimationFrame(render);
  };

  window.addEventListener('scroll', syncBackdropReveal, { passive: true });

  window.addEventListener('vault:state', (e) => {
    isVaultOpen = Boolean(e.detail?.open);
    if (isVaultOpen && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!isVaultOpen && isVisible && !rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(render);
    }
  });

  observeVisibility(
    shellEl,
    () => {
      isVisible = true;
      lastNow = performance.now();
      lastScrollY = window.scrollY;
      syncBackdropReveal();
      if (!isVaultOpen && !rafId) rafId = requestAnimationFrame(render);
    },
    () => {
      isVisible = false;
      syncBackdropReveal();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  );
}

// ═══════════════════════════════════════════════════════════════
// SCENE 1: "THE CREATIVE UNIVERSE" — Orbital Skills Vortex
// ═══════════════════════════════════════════════════════════════
export function initSkillsUniverse() {
  const stage = document.getElementById('skills-universe');
  const orbitEl = document.getElementById('skills-orbit');
  if (!stage || !orbitEl) return;

  const cards = Array.from(orbitEl.querySelectorAll('.orbit-skill-card'));
  if (!cards.length) return;

  // Background stardust is handled natively by unified #dev-backdrop-canvas (eliminates duplicate 1440x900 canvas work)

  // Periodic radial crimson shockwave pulse
  const pulseRing = stage.querySelector('.universe-pulse-ring');
  let pulseTl = null;
  if (pulseRing) {
    pulseTl = gsap.timeline({ repeat: -1, repeatDelay: 1.6, paused: true });
    pulseTl.fromTo(
      pulseRing,
      { scale: 0.35, opacity: 0.65 },
      { scale: 1.85, opacity: 0, duration: 2.2, ease: 'power2.out' }
    );
  }

  let isVisible = false;
  let rafId = null;
  let orbitTime = 0;
  let lastNow = performance.now();
  let pointerX = 0;
  let pointerY = 0;

  let stageW = stage.offsetWidth || 1200;
  let stageH = stage.offsetHeight || 720;
  let isMobileStage = window.innerWidth <= 768;
  let stageRect = null;

  stage.addEventListener('pointerenter', () => {
    stageRect = stage.getBoundingClientRect();
  }, { passive: true });
  stage.addEventListener('pointermove', (e) => {
    const rect = stageRect || stage.getBoundingClientRect();
    stageRect = rect;
    pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
  }, { passive: true });

  stage.addEventListener('pointerleave', () => {
    pointerX = 0;
    pointerY = 0;
    stageRect = null;
  }, { passive: true });

  const layoutOrbit = (dt) => {
    const rx = isMobileStage ? stageW * 0.40 : Math.min(stageW * 0.42, 580);
    const ry = isMobileStage ? stageH * 0.16 : stageH * 0.21;

    orbitTime += dt * 0.28;

    const total = cards.length;
    for (let i = 0; i < total; i++) {
      const card = cards[i];
      const baseAngle = (i / total) * Math.PI * 2;
      const angle = baseAngle + orbitTime;
      const depth = Math.sin(angle); // -1 back -> +1 front

      const x = Math.cos(angle) * rx + pointerX * depth * 22;
      const y = depth * ry - Math.cos(angle) * (isMobileStage ? 28 : 68) + pointerY * depth * 14 + (isMobileStage ? 20 : 34);
      const scale = 0.65 + (depth + 1) * 0.24;
      const opacity = depth < -0.15
        ? Math.max(0.24, 0.46 + depth * 0.22)
        : 0.48 + (depth + 1) * 0.26;
      const nextZ = depth > 0.05 ? '6' : '2';

      card.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), 0) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
      if (card._lastZ !== nextZ) {
        card._lastZ = nextZ;
        card.style.zIndex = nextZ;
      }
    }
  };

  layoutOrbit(0);

  const tick = (now) => {
    if (!isVisible) {
      rafId = null;
      return;
    }
    const elapsed = now - lastNow;
    if (elapsed < 15.5) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min(elapsed / 1000, 0.05) || 0.016;
    lastNow = now;
    layoutOrbit(dt);
    rafId = requestAnimationFrame(tick);
  };

  window.addEventListener('resize', () => {
    stageW = stage.offsetWidth || 1200;
    stageH = stage.offsetHeight || 720;
    isMobileStage = window.innerWidth <= 768;
    stageRect = null;
    layoutOrbit(0);
  }, { passive: true });

  observeVisibility(
    stage,
    () => {
      isVisible = true;
      lastNow = performance.now();
      if (pulseTl) pulseTl.play();
      if (!rafId) rafId = requestAnimationFrame(tick);
    },
    () => {
      isVisible = false;
      if (pulseTl) pulseTl.pause();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  );
}

// ═══════════════════════════════════════════════════════════════
// SCENE 2: "A JOURNEY THROUGH TIME" — Curved Scroll Ribbon
// ═══════════════════════════════════════════════════════════════
export function initJourneyTimeline() {
  const section = document.getElementById('experience');
  const ribbonWrap = document.getElementById('journey-ribbon-wrap');
  const path = document.getElementById('journey-arc-path');
  const auraPath = document.getElementById('journey-arc-aura');
  const cometDot = document.getElementById('journey-comet-dot');
  if (!section || !ribbonWrap || !path) return;

  const length = path.getTotalLength();
  gsap.set(path, {
    strokeDasharray: length,
    strokeDashoffset: length
  });
  if (auraPath) {
    gsap.set(auraPath, {
      strokeDasharray: length,
      strokeDashoffset: length
    });
  }

  // Scrub glowing ribbon + volumetric aura + live tracing comet smoothly across scroll
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top 78%',
      end: 'center 48%',
      scrub: 0.55,
      onUpdate: (self) => {
        if (!cometDot) return;
        const pt = path.getPointAtLength(length * self.progress);
        cometDot.setAttribute('cx', pt.x.toFixed(1));
        cometDot.setAttribute('cy', pt.y.toFixed(1));
      }
    }
  });
  tl.to(path, { strokeDashoffset: 0, ease: 'none' }, 0);
  if (auraPath) {
    tl.to(auraPath, { strokeDashoffset: 0, ease: 'none' }, 0);
  }

  // Position year nodes right along the SVG curve
  const nodes = Array.from(ribbonWrap.querySelectorAll('.journey-node'));
  const fractions = [0.14, 0.50, 0.86];
  nodes.forEach((node, idx) => {
    const pt = path.getPointAtLength(length * (fractions[idx] ?? 0.5));
    node.style.left = `${(pt.x / 1200) * 100}%`;
    node.style.top = `${(pt.y / 220) * 100}%`;

    gsap.fromTo(
      node,
      { scale: 0, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.80,
        delay: idx * 0.14,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: ribbonWrap,
          start: 'top 84%',
          once: true
        }
      }
    );
  });
}

// ═══════════════════════════════════════════════════════════════
// SCENE 3: "THE VAULT" — 3D Doors + Hanging Pull-Cord + Fullscreen Portal Popup
// ═══════════════════════════════════════════════════════════════
export function initProjectsVault(lenisInstance) {
  const section = document.getElementById('projects');
  const doorsStage = document.getElementById('vault-doors-stage');
  const pullRope = document.getElementById('vault-pull-rope');
  const portalOverlay = document.getElementById('vault-portal-overlay');
  const portalVoid = document.getElementById('vault-portal-void');
  const popupDialog = document.getElementById('vault-popup-dialog');
  const popupScroll = document.getElementById('vault-popup-scroll');
  const backBtn = document.getElementById('vault-back-btn');
  const closeXBtn = document.getElementById('vault-close-x');
  const websitesGrid = document.getElementById('websites-vault-grid');
  const certDotStrip = document.getElementById('cert-dot-strip');
  if (!section || !doorsStage || !portalOverlay || !portalVoid || !popupDialog) return;

  const doorCards = Array.from(doorsStage.querySelectorAll('.vault-door-card'));
  const roomTabs = Array.from(portalOverlay.querySelectorAll('.vault-room-tab'));
  const roomPanels = Array.from(portalOverlay.querySelectorAll('.workshop-panel'));

  // Workshop 01 Interactive React Bits <Folder /> State & Hosts
  const projectsPanel = document.getElementById('workshop-panel-projects');
  const projectsListStack = document.getElementById('workshop-projects-list');
  const folderHostMain = document.getElementById('folder-host-main');
  const folderHostMl = document.getElementById('folder-host-ml');
  const projectGroupStatusLabel = document.getElementById('project-group-status-label');
  const projectFolderCards = Array.from(portalOverlay.querySelectorAll('.project-folder-card'));
  const projectGroupPills = Array.from(portalOverlay.querySelectorAll('.project-group-pill'));

  let activeProjectGroup = 'none';
  let mainFolderCtrl = null;
  let mlFolderCtrl = null;

  // Shared FlexCarousel stages (Projects & Websites WebGL2 liquid lens showcase)
  const projectsFlexStage = document.getElementById('projects-flex-stage');
  const projectsFlexHost = document.getElementById('projects-flex-carousel-host');
  const projectsFlexPrev = document.getElementById('projects-flex-prev');
  const projectsFlexNext = document.getElementById('projects-flex-next');
  const projectsFlexLive = document.getElementById('projects-flex-live');
  const projectsFlexGithub = document.getElementById('projects-flex-github');
  const projectsFlexJump = document.getElementById('projects-flex-jump');

  const websitesFlexHost = document.getElementById('websites-flex-carousel-host');
  const websitesFlexPrev = document.getElementById('websites-flex-prev');
  const websitesFlexNext = document.getElementById('websites-flex-next');
  const websitesFlexInspect = document.getElementById('websites-flex-inspect');
  const websitesFlexVisit = document.getElementById('websites-flex-visit');

  let projectsFlexCtrl = null;
  let websitesFlexCtrl = null;
  let cachedProjectItems = null;
  let cachedWebsiteItems = null;

  const resolveProjectCarouselItems = (group = 'all') => {
    if (!cachedProjectItems) {
      cachedProjectItems = PROJECT_SHOWCASE_DATA.map((item) => ({
        ...item,
        src: item.src || buildPosterDataUrl(item.poster)
      }));
    }
    if (group === 'main' || group === 'ml') {
      return cachedProjectItems.filter((item) => item.group === group);
    }
    return cachedProjectItems;
  };

  const resolveWebsiteCarouselItems = () => {
    if (!cachedWebsiteItems) {
      cachedWebsiteItems = WEBSITE_SHOWCASE_DATA.map((site) => ({
        ...site,
        subtitle: `${site.badge} · ${site.domain}`,
        alt: `${site.title} — ${site.blurb}`,
        src:
          site.screenshot ||
          buildPosterDataUrl({
            badge: site.badge,
            headline: site.title,
            subline: site.domain,
            bgStops: ['#1b0316', '#4d0723', '#0a010d'],
            accent: site.accent || '#ff2d55',
            motif: 'eq'
          })
      }));
    }
    return cachedWebsiteItems;
  };

  const syncProjectsFlexActions = (item) => {
    if (projectsFlexGithub) {
      if (item?.githubUrl) {
        projectsFlexGithub.href = item.githubUrl;
        projectsFlexGithub.hidden = false;
      } else {
        projectsFlexGithub.hidden = true;
      }
    }
    if (projectsFlexLive) {
      if (item?.liveUrl) {
        projectsFlexLive.href = item.liveUrl;
        projectsFlexLive.hidden = false;
      } else {
        projectsFlexLive.removeAttribute('href');
        projectsFlexLive.hidden = true;
      }
    }
  };

  const syncWebsitesFlexActions = (site) => {
    if (websitesFlexVisit && site?.url) {
      websitesFlexVisit.href = site.url;
    }
  };

  const updatePopupLayoutAfterFilter = () => {
    requestAnimationFrame(() => {
      syncPopupScrollProgress?.();
    });
  };

  const focusProjectCard = (projectId) => {
    if (!projectsPanel || !projectId) return;
    const card = projectsPanel.querySelector(`.workshop-row[data-project-id="${projectId}"]`);
    if (!card || card.dataset.hiddenGroup === 'true') return;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.remove('folder-spotlight');
    void card.offsetWidth;
    card.classList.add('folder-spotlight');
    window.setTimeout(() => card.classList.remove('folder-spotlight'), 1700);
  };

  const animateVisibleProjectRows = () => {
    if (!projectsPanel) return;
    const visibleRows = Array.from(projectsPanel.querySelectorAll('.workshop-row:not([data-hidden-group="true"])'));
    if (!visibleRows.length) return;
    visibleRows.forEach((row) => row.classList.add('in-view'));
    gsap.fromTo(
      visibleRows,
      { opacity: 0, y: 18, scale: 0.98 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.36,
        stagger: 0.045,
        ease: 'power3.out',
        clearProps: 'transform,opacity'
      }
    );
  };

  const syncProjectGroupUI = (nextGroup) => {
    projectFolderCards.forEach((card) => {
      const key = card.dataset.folderKey;
      const isSelected = nextGroup === 'all' || nextGroup === key;
      card.dataset.active = isSelected ? 'true' : 'false';
      const btn = card.querySelector('.project-folder-toggle-btn');
      if (btn) {
        btn.textContent = isSelected
          ? `Opened \u00B7 ${key === 'main' ? 'Main Folder' : 'ML Folder'}`
          : `Open ${key === 'main' ? 'Main' : 'ML'} Folder \u2192`;
      }
    });

    projectGroupPills.forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.projectFilter === nextGroup);
    });

    if (projectGroupStatusLabel) {
      if (nextGroup === 'main') {
        projectGroupStatusLabel.textContent = 'Folder Open: Main Projects (5) \u2014 click any folder page to jump to its card';
      } else if (nextGroup === 'ml') {
        projectGroupStatusLabel.textContent = 'Folder Open: ML & Streamlit (5) \u2014 live Streamlit Cloud apps & repos below';
      } else if (nextGroup === 'all') {
        projectGroupStatusLabel.textContent = 'Showing All Projects (10) \u2014 both folders unpacked';
      } else {
        projectGroupStatusLabel.textContent = 'Click either interactive folder above to open it and reveal its projects';
      }
    }
  };

  // Helper to open existing #project-modal cleanly (splitLayout renders framed image alongside full info)
  const openLightboxModal = ({
    title,
    linkUrl,
    linkLabel,
    tags = [],
    blurb = '',
    desc = '',
    mediaHtml = '',
    infoOnly = false,
    splitLayout = false,
    metaBadge = '',
    metaDomain = '',
    metaLogo = ''
  }) => {
    const backdrop = document.getElementById('project-modal-backdrop');
    const modal = document.getElementById('project-modal');
    if (!backdrop || !modal) return;

    const modalTitle = document.getElementById('modal-title');
    const modalLiveLink = document.getElementById('modal-live-link');
    const modalLink = document.getElementById('modal-link');
    const modalTags = document.getElementById('modal-tags');
    const modalBlurb = document.getElementById('modal-blurb');
    const modalDesc = document.getElementById('modal-desc');
    const modalSlider = document.getElementById('modal-slider');
    const modalSiteMeta = document.getElementById('modal-site-meta');
    const prevBtn = document.getElementById('modal-prev');
    const nextBtn = document.getElementById('modal-next');

    modal.classList.toggle('modal-info-only', Boolean(infoOnly));
    modal.classList.toggle('modal-website-split', Boolean(splitLayout));

    if (modalSiteMeta) {
      if ((infoOnly || splitLayout) && (metaBadge || metaDomain)) {
        modalSiteMeta.hidden = false;
        modalSiteMeta.innerHTML = `
          ${metaLogo ? `<img src="${metaLogo}" alt="" class="modal-site-logo" />` : ''}
          <div class="modal-site-meta-text">
            ${metaBadge ? `<span class="modal-site-badge">${metaBadge}</span>` : ''}
            ${metaDomain ? `<span class="modal-site-domain">${metaDomain}</span>` : ''}
          </div>
        `;
      } else {
        modalSiteMeta.hidden = true;
        modalSiteMeta.innerHTML = '';
      }
    }

    if (modalTitle) modalTitle.textContent = title;
    if (modalLiveLink) {
      modalLiveLink.removeAttribute('href');
      modalLiveLink.hidden = true;
    }
    if (modalLink) {
      if (linkUrl) {
        modalLink.href = linkUrl;
        modalLink.rel = 'noopener noreferrer';
        modalLink.textContent = linkLabel || 'Open \u2197';
        modalLink.hidden = false;
        modalLink.style.display = 'inline-flex';
      } else {
        modalLink.hidden = true;
        modalLink.style.display = 'none';
      }
    }
    if (modalTags) modalTags.innerHTML = tags.map((t) => `<span>${t}</span>`).join('');
    if (modalBlurb) modalBlurb.textContent = blurb;
    if (modalDesc) modalDesc.textContent = desc;
    if (modalSlider) modalSlider.innerHTML = infoOnly ? '' : mediaHtml;
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';

    backdrop.classList.add('active');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  const openWebsiteInfoModal = (site) => {
    if (!site) return;
    const modalMediaHtml = site.screenshot
      ? `<img src="${site.screenshot}" alt="${site.title} live website screenshot" class="slide-item active" />`
      : `
        <div class="project-visual-cover cover-sur-vibe active">
          <div class="cover-glow"></div>
          <div class="cover-eq" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
          ${site.logo ? `<img src="${site.logo}" alt="${site.title} logo" style="width: 56px; height: 56px; border-radius: 12px; margin-bottom: 12px; object-fit: contain; position: relative; z-index: 1;" />` : ''}
          <span class="cover-badge">${site.badge}</span>
          <h4>${site.title.toUpperCase()}</h4>
          <p>${site.domain}</p>
        </div>
      `;
    openLightboxModal({
      title: site.title,
      linkUrl: site.url,
      linkLabel: 'Visit Live \u2197',
      tags: site.tags || [],
      blurb: site.blurb || '',
      desc: site.description || '',
      mediaHtml: modalMediaHtml,
      infoOnly: false,
      splitLayout: true,
      metaBadge: site.badge || 'LIVE WEBSITE',
      metaDomain: site.domain || '',
      metaLogo: site.logo || ''
    });
  };

  // Populate Door 2 lazily when Websites panel is opened (zero startup DOM cost)
  let websitesGridBuilt = false;
  const ensureWebsitesGrid = () => {
    if (websitesGridBuilt || !websitesGrid || websitesGrid.childElementCount) {
      websitesGridBuilt = true;
      return;
    }
    websitesGridBuilt = true;
    websitesGrid.innerHTML = WEBSITE_SHOWCASE_DATA.map((site) => {
      const mediaPreview = site.screenshot
        ? `
          <div class="website-shot-frame">
            <img src="${site.screenshot}" alt="${site.title} website preview" class="website-shot-img" loading="lazy" decoding="async" />
            <div class="website-shot-vignette" aria-hidden="true"></div>
            <span class="website-shot-hint">View Info &nearr;</span>
          </div>
        `
        : `
          <div class="website-shot-frame website-equalizer-stage">
            <div class="eq-glow-backdrop" aria-hidden="true"></div>
            <img src="${site.logo}" alt="${site.title} logo" class="eq-center-logo" loading="lazy" decoding="async" />
            <div class="eq-bars" aria-hidden="true">
              <span></span><span></span><span></span><span></span><span></span><span></span><span></span>
            </div>
            <span class="website-shot-badge-note">STREAMING PLATFORM &middot; ${site.domain}</span>
          </div>
        `;

      const brandBadgeHtml = site.logo
        ? `<img src="${site.logo}" alt="${site.title} logo" class="website-brand-logo" loading="lazy" decoding="async" />`
        : site.iconSvg;

      return `
      <article class="website-vault-card" data-site-id="${site.id}">
        <div class="website-browser-bar">
          <span class="browser-dots" aria-hidden="true"><span></span><span></span><span></span></span>
          <span class="browser-domain-wrap">
            ${site.logo ? `<img src="${site.logo}" alt="" class="browser-mini-logo" loading="lazy" decoding="async" />` : ''}
            <span class="browser-domain">${site.domain}</span>
          </span>
          <span class="website-live-pill"><span class="avail-dot"></span>Live</span>
        </div>
        ${mediaPreview}
        <div class="website-card-body">
          <div class="website-title-row">
            <span class="website-brand-badge">${brandBadgeHtml}</span>
            <div>
              <div class="website-kicker">${site.badge}</div>
              <h4 class="website-title">${site.title}</h4>
            </div>
          </div>
          <p class="website-desc">${site.description}</p>
          <div class="website-card-foot">
            <div class="website-tags">${site.tags.map((t) => `<span>${t}</span>`).join('')}</div>
            <a href="${site.url}" target="_blank" rel="noopener noreferrer" class="project-link-btn">Visit Live &nearr;</a>
          </div>
        </div>
      </article>
      `;
    }).join('');

    websitesGrid.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const card = e.target.closest('.website-vault-card');
      if (!card) return;
      const site = WEBSITE_SHOWCASE_DATA.find((s) => s.id === card.dataset.siteId);
      openWebsiteInfoModal(site);
    });
  };

  const ensureProjectsFlex = () => {
    if (projectsFlexCtrl || !projectsFlexHost) return;
    const initialProjects = resolveProjectCarouselItems(activeProjectGroup === 'none' ? 'all' : activeProjectGroup);
    projectsFlexCtrl = mountFlexCarousel(projectsFlexHost, {
      items: initialProjects,
      preset: 'liquid',
      intro: 'rise',
      cardHeight: 0.54,
      gap: 16,
      radius: 14,
      squeeze: 0.22,
      focusOnClick: true,
      captureWheel: false,
      captions: true,
      ariaLabel: 'Projects lens carousel showcase',
      onChange: (_, item) => syncProjectsFlexActions(item)
    });
    syncProjectsFlexActions(initialProjects[0]);
  };

  const ensureWebsitesFlex = () => {
    if (websitesFlexCtrl || !websitesFlexHost) return;
    const websiteItems = resolveWebsiteCarouselItems();
    websitesFlexCtrl = mountFlexCarousel(websitesFlexHost, {
      items: websiteItems,
      preset: 'liquid',
      intro: 'rise',
      cardHeight: 0.56,
      gap: 16,
      radius: 14,
      squeeze: 0.22,
      focusOnClick: false,
      captureWheel: false,
      captions: true,
      ariaLabel: 'Live websites lens carousel showcase',
      onChange: (_, site) => syncWebsitesFlexActions(site),
      onSelect: (_, site) => openWebsiteInfoModal(site)
    });
    syncWebsitesFlexActions(websiteItems[0]);
  };

  // Door 3: Exact Original WebGL RippleSlider Effect (lazy-init inside open popup so WebGL gets exact dims)
  let certSlider = null;
  let certSliderLoading = false;
  let activeCertIdx = 0;

  const updateCertMeta = (idx) => {
    const cCur = document.getElementById('c3d-cur');
    const cTot = document.getElementById('c3d-tot');
    const cTag = document.getElementById('c3d-tag');
    const cTitle = document.getElementById('c3d-title');
    const cDesc = document.getElementById('c3d-desc');
    const btnPrev = document.getElementById('c3d-prev');
    const btnNext = document.getElementById('c3d-next');

    if (cTot) cTot.textContent = CERT_DATA.length;
    if (cCur) cCur.textContent = idx + 1;
    if (cTag) cTag.textContent = CERT_DATA[idx].tag;
    if (cTitle) cTitle.textContent = CERT_DATA[idx].title;
    if (cDesc) cDesc.textContent = `${CERT_DATA[idx].issuer} \u00B7 ${CERT_DATA[idx].date}`;
    gsap.fromTo('#c3d-text-area', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.35 });

    if (btnPrev) btnPrev.disabled = idx === 0;
    if (btnNext) btnNext.disabled = idx === CERT_DATA.length - 1;

    if (certDotStrip) {
      certDotStrip.querySelectorAll('.cert-dot-chip').forEach((chip, i) => {
        chip.classList.toggle('active', i === idx);
      });
    }
  };

  const initCertQuickStrip = () => {
    if (!certDotStrip || certDotStrip.childElementCount) return;
    certDotStrip.innerHTML = CERT_DATA.map((c, idx) => `
      <button type="button" class="cert-dot-chip cursor-target ${idx === 0 ? 'active' : ''}" data-cert-idx="${idx}" title="${c.title}">
        ${String(idx + 1).padStart(2, '0')} &middot; ${c.issuer.split(' ')[0]}
      </button>
    `).join('');

    certDotStrip.addEventListener('click', (e) => {
      const chip = e.target.closest('.cert-dot-chip');
      if (!chip || !certSlider || certSlider.isAnimating) return;
      const nextIdx = parseInt(chip.dataset.certIdx || '0', 10);
      if (nextIdx === activeCertIdx) return;
      activeCertIdx = nextIdx;
      certSlider.transitionTo(activeCertIdx);
      updateCertMeta(activeCertIdx);
    });
  };

  const ensureCertRippleSlider = async () => {
    initCertQuickStrip();
    const container = document.getElementById('ripple-slider-container');
    if (!container) return;

    if (!certSlider) {
      if (certSliderLoading) return;
      certSliderLoading = true;
      try {
        const { default: RippleSlider } = await import('./RippleSlider.js');
        if (certSlider || !document.body.contains(container)) return;
        const imageUrls = CERT_DATA.map((c) => c.img);
        certSlider = new RippleSlider('ripple-slider-container', imageUrls, () => {
          if (certSlider.isAnimating) return;
          activeCertIdx = (activeCertIdx + 1) % CERT_DATA.length;
          certSlider.transitionTo(activeCertIdx);
          updateCertMeta(activeCertIdx);
        });
        updateCertMeta(activeCertIdx);

        document.getElementById('c3d-next')?.addEventListener('click', () => {
          if (!certSlider || certSlider.isAnimating) return;
          if (activeCertIdx < CERT_DATA.length - 1) {
            activeCertIdx++;
            certSlider.transitionTo(activeCertIdx);
            updateCertMeta(activeCertIdx);
          }
        });

        document.getElementById('c3d-prev')?.addEventListener('click', () => {
          if (!certSlider || certSlider.isAnimating) return;
          if (activeCertIdx > 0) {
            activeCertIdx--;
            certSlider.transitionTo(activeCertIdx);
            updateCertMeta(activeCertIdx);
          }
        });
      } finally {
        certSliderLoading = false;
      }
    } else {
      requestAnimationFrame(() => certSlider.onResize());
    }
  };

  // ─── Scroll-Choreographed 3D Vault Entrance & Parallax (video/project.mp4 feel) ───
  if (doorCards.length) {
    doorCards.forEach((card, i) => {
      const startAngle = i === 0 ? 12 : i === 2 ? -12 : 0;
      const startX = i === 0 ? -24 : i === 2 ? 24 : 0;
      gsap.fromTo(card,
        { opacity: 0, y: 24, x: startX, rotateY: startAngle, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          x: 0,
          rotateY: 0,
          scale: 1,
          duration: 0.88,
          delay: i * 0.09,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: doorsStage,
            start: 'top 90%',
            once: true
          }
        }
      );
    });
  }

  if (pullRope) {
    gsap.fromTo(pullRope,
      { y: -28, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.85,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: doorsStage,
          start: 'top 88%',
          once: true
        }
      }
    );
  }

  // Subtle responsive scroll depth across all 3 Vault Doors
  gsap.to(doorsStage, {
    y: -14,
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top bottom',
      end: 'bottom top',
      scrub: 0.55
    }
  });

  // Popup scroll progress bar & card glide-wave inside #vault-popup-scroll
  const scrollProgBar = document.getElementById('vault-scroll-progress');
  const syncPopupScrollProgress = () => {
    if (!popupScroll || !scrollProgBar) return;
    const maxScroll = Math.max(1, popupScroll.scrollHeight - popupScroll.clientHeight);
    const ratio = popupScroll.scrollHeight <= popupScroll.clientHeight + 2
      ? 0
      : Math.min(Math.max(popupScroll.scrollTop / maxScroll, 0), 1);
    scrollProgBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };
  popupScroll?.addEventListener('scroll', syncPopupScrollProgress, { passive: true });

  // Inside-popup scroll reveal wave for cards below the fold of popup viewport
  let popupRowObserver = null;
  const setupPopupScrollReveals = (doorKey) => {
    if (popupRowObserver) {
      popupRowObserver.disconnect();
      popupRowObserver = null;
    }
    if (!popupScroll) return;
    const selector = doorKey === 'projects'
      ? '.workshop-row:not([data-hidden-group="true"])'
      : doorKey === 'websites'
        ? '.website-vault-card'
        : null;
    if (!selector) return;
    const panel = portalOverlay.querySelector(`[data-panel="${doorKey}"]`);
    if (!panel) return;
    const items = Array.from(panel.querySelectorAll(selector));
    if (!items.length) return;
    popupRowObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            popupRowObserver?.unobserve(entry.target);
          }
        });
      },
      { root: popupScroll, threshold: 0.12 }
    );
    items.forEach((item) => {
      item.classList.remove('in-view');
      popupRowObserver.observe(item);
    });
  };

  let projectGroupDeferTimer = null;

  function selectProjectGroup(nextGroup, { syncFolders = true, animateRows = true, deferHeavy = false } = {}) {
    if (projectGroupDeferTimer) {
      clearTimeout(projectGroupDeferTimer);
      projectGroupDeferTimer = null;
    }
    activeProjectGroup = nextGroup || 'none';
    if (projectsListStack) {
      projectsListStack.dataset.activeGroup = activeProjectGroup;
    }

    syncProjectGroupUI(activeProjectGroup);

    if (syncFolders) {
      if (activeProjectGroup === 'main') {
        mainFolderCtrl?.setOpen(true, false);
        mlFolderCtrl?.setOpen(false, false);
      } else if (activeProjectGroup === 'ml') {
        mlFolderCtrl?.setOpen(true, false);
        mainFolderCtrl?.setOpen(false, false);
      } else if (activeProjectGroup === 'all') {
        mainFolderCtrl?.setOpen(true, false);
        mlFolderCtrl?.setOpen(true, false);
      } else {
        mainFolderCtrl?.setOpen(false, false);
        mlFolderCtrl?.setOpen(false, false);
      }
    }

    const applyRowVisibility = () => {
      if (!projectsPanel) return;
      projectsPanel.querySelectorAll('.workshop-row').forEach((row) => {
        const group = row.dataset.projectGroup;
        const hidden = activeProjectGroup === 'none' || (activeProjectGroup !== 'all' && group !== activeProjectGroup);
        row.dataset.hiddenGroup = hidden ? 'true' : 'false';
      });
    };

    const applyHeavyUpdates = () => {
      projectGroupDeferTimer = null;
      applyRowVisibility();
      setupPopupScrollReveals('projects');
      if (projectsFlexStage) {
        const hasActive = activeProjectGroup !== 'none';
        projectsFlexStage.dataset.active = hasActive ? 'true' : 'false';
        if (hasActive) {
          ensureProjectsFlex();
          if (projectsFlexCtrl) {
            const subset = resolveProjectCarouselItems(activeProjectGroup);
            projectsFlexCtrl.setItems(subset, { resetIntro: true });
            syncProjectsFlexActions(subset[0]);
            requestAnimationFrame(() => projectsFlexCtrl?.replayIntro?.());
          }
        }
      }
      if (animateRows && activeProjectGroup !== 'none') {
        animateVisibleProjectRows();
      }
      updatePopupLayoutAfterFilter();
    };

    if (deferHeavy) {
      // Keep Folder spring opening & settling frames (0-560ms) 100% free from WebGL/DOM layout work
      projectGroupDeferTimer = window.setTimeout(applyHeavyUpdates, 560);
    } else {
      applyHeavyUpdates();
    }
  }

  if (folderHostMain) {
    mainFolderCtrl = mountFolder(folderHostMain, {
      items: MAIN_PROJECTS_FOLDER_ITEMS,
      label: 'Main Projects',
      mode: 'flap',
      variant: 'solid',
      layout: 'spread',
      color: '#ff2d55',
      paperColor: '#fff5f7',
      tabPosition: 'left',
      size: 0.88,
      openOn: 'click',
      defaultOpen: false,
      closeOnOutsideClick: false,
      zoomOnClick: false,
      draggable: true,
      theme: 'dark',
      onOpenChange: (isOpen) => {
        if (isOpen) {
          mlFolderCtrl?.setOpen(false, false);
          selectProjectGroup('main', { syncFolders: false, deferHeavy: true });
        } else if (activeProjectGroup === 'main' || activeProjectGroup === 'all') {
          selectProjectGroup(mlFolderCtrl?.isOpen() ? 'ml' : 'none', { syncFolders: false, deferHeavy: true });
        }
      },
      onItemClick: (item) => {
        if (item?.id) {
          const list = resolveProjectCarouselItems(activeProjectGroup);
          const idx = list.findIndex((p) => p.id === item.id);
          if (idx >= 0) projectsFlexCtrl?.goTo(idx);
          focusProjectCard(item.id);
        }
      }
    });
  }

  if (folderHostMl) {
    mlFolderCtrl = mountFolder(folderHostMl, {
      items: ML_PROJECTS_FOLDER_ITEMS,
      label: 'ML & Streamlit',
      mode: 'flap',
      variant: 'solid',
      layout: 'spread',
      color: '#ff4b4b',
      paperColor: '#fff7f7',
      tabPosition: 'right',
      size: 0.88,
      openOn: 'click',
      defaultOpen: false,
      closeOnOutsideClick: false,
      zoomOnClick: false,
      draggable: true,
      theme: 'dark',
      onOpenChange: (isOpen) => {
        if (isOpen) {
          mainFolderCtrl?.setOpen(false, false);
          selectProjectGroup('ml', { syncFolders: false, deferHeavy: true });
        } else if (activeProjectGroup === 'ml' || activeProjectGroup === 'all') {
          selectProjectGroup(mainFolderCtrl?.isOpen() ? 'main' : 'none', { syncFolders: false, deferHeavy: true });
        }
      },
      onItemClick: (item) => {
        if (item?.id) {
          const list = resolveProjectCarouselItems(activeProjectGroup);
          const idx = list.findIndex((p) => p.id === item.id);
          if (idx >= 0) projectsFlexCtrl?.goTo(idx);
          focusProjectCard(item.id);
        }
      }
    });
  }

  projectsFlexPrev?.addEventListener('click', () => projectsFlexCtrl?.step(-1));
  projectsFlexNext?.addEventListener('click', () => projectsFlexCtrl?.step(1));
  projectsFlexJump?.addEventListener('click', () => {
    const item = projectsFlexCtrl?.getActiveItem?.();
    if (item?.id) focusProjectCard(item.id);
  });

  websitesFlexPrev?.addEventListener('click', () => websitesFlexCtrl?.step(-1));
  websitesFlexNext?.addEventListener('click', () => websitesFlexCtrl?.step(1));
  websitesFlexInspect?.addEventListener('click', () => {
    const site = websitesFlexCtrl?.getActiveItem?.();
    openWebsiteInfoModal(site);
  });

  portalOverlay.querySelectorAll('.flex-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetKey = btn.dataset.carouselTarget;
      const presetName = btn.dataset.flexPreset || 'liquid';
      portalOverlay
        .querySelectorAll(`.flex-preset-btn[data-carousel-target="${targetKey}"]`)
        .forEach((b) => b.classList.toggle('active', b === btn));
      if (targetKey === 'projects') projectsFlexCtrl?.setPreset(presetName);
      else if (targetKey === 'websites') websitesFlexCtrl?.setPreset(presetName);
    });
  });

  projectFolderCards.forEach((card) => {
    const key = card.dataset.folderKey;
    card.addEventListener('click', (e) => {
      if (e.target.closest('.project-folder-host')) return;
      if (!key) return;
      const next = activeProjectGroup === key ? 'none' : key;
      selectProjectGroup(next, { syncFolders: true });
    });
  });

  projectGroupPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const targetGroup = pill.dataset.projectFilter || 'none';
      const next = activeProjectGroup === targetGroup ? 'none' : targetGroup;
      selectProjectGroup(next, { syncFolders: true });
    });
  });

  // Switch active panel & run spread-out entrance inside popup
  let activeDoor = null;
  let isTransitioning = false;
  let lastPortalOrigin = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

  let foldersIntroPlayed = false;

  const animateRoomSpread = (doorKey) => {
    const panel = portalOverlay.querySelector(`[data-panel="${doorKey}"]`);
    if (!panel) return;

    const head = panel.querySelector('.workshop-panel-head');
    if (head) {
      gsap.fromTo(head, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out' });
    }

    setupPopupScrollReveals(doorKey);

    if (doorKey === 'projects') {
      if (projectFolderCards.length) {
        gsap.fromTo(
          projectFolderCards,
          { opacity: 0, y: 20, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.46, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }
        );
      }
      if (!foldersIntroPlayed) {
        foldersIntroPlayed = true;
        requestAnimationFrame(() => {
          mainFolderCtrl?.replayIntro?.();
          mlFolderCtrl?.replayIntro?.();
        });
      }
      if (activeProjectGroup !== 'none') {
        requestAnimationFrame(() => projectsFlexCtrl?.replayIntro?.());
        animateVisibleProjectRows();
      }
    } else if (doorKey === 'websites') {
      ensureWebsitesGrid();
      ensureWebsitesFlex();
      requestAnimationFrame(() => websitesFlexCtrl?.replayIntro?.());
      const sites = Array.from(panel.querySelectorAll('.website-vault-card'));
      sites.forEach((s) => s.classList.add('in-view'));
      gsap.fromTo(sites.slice(0, 6),
        { opacity: 0, y: 24, scale: 0.94 },
        {
          opacity: 1, y: 0, scale: 1, duration: 0.42,
          stagger: { amount: 0.22, from: 'center' },
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        }
      );
    } else if (doorKey === 'certificates') {
      const wrap = panel.querySelector('.cert-3d-wrapper');
      if (wrap) {
        gsap.fromTo(wrap,
          { opacity: 0, scale: 0.9 },
          { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out', clearProps: 'transform' }
        );
      }
      requestAnimationFrame(() => ensureCertRippleSlider());
    }
    requestAnimationFrame(syncPopupScrollProgress);
  };

  const activatePanel = (doorKey) => {
    activeDoor = doorKey;
    roomTabs.forEach((t) => t.classList.toggle('active', t.dataset.door === doorKey));
    roomPanels.forEach((p) => {
      p.hidden = p.dataset.panel !== doorKey;
    });
    if (doorKey === 'websites') {
      ensureWebsitesGrid();
      ensureWebsitesFlex();
    }
    if (popupScroll) popupScroll.scrollTop = 0;
  };

  const openDoor = (doorKey, shouldScrollToSection = false) => {
    if (!doorKey || isTransitioning) return;

    // If popup already open, switch workshop room cleanly with spread
    if (section.dataset.vaultState === 'open') {
      if (activeDoor !== doorKey) {
        activatePanel(doorKey);
        animateRoomSpread(doorKey);
      }
      return;
    }

    const chosenDoor = doorCards.find((d) => d.dataset.door === doorKey);
    if (!chosenDoor) return;

    isTransitioning = true;

    const launchPortalDive = () => {
      const archRect = (chosenDoor.querySelector('.vault-arch-outer') || chosenDoor).getBoundingClientRect();
      const cx = Math.round(archRect.left + archRect.width / 2);
      const cy = Math.round(archRect.top + archRect.height / 2);
      lastPortalOrigin = { x: cx, y: cy };

      portalOverlay.style.setProperty('--portal-x', `${cx}px`);
      portalOverlay.style.setProperty('--portal-y', `${cy}px`);

      const siblings = doorCards.filter((d) => d !== chosenDoor);
      const chosenLeaf = chosenDoor.querySelector('.vault-door-leaf');
      const chosenPortal = chosenDoor.querySelector('.vault-portal-core');

      activatePanel(doorKey);
      section.dataset.vaultState = 'open';
      portalOverlay.hidden = false;
      document.body.style.overflow = 'hidden';
      lenisInstance?.stop?.();
      window.dispatchEvent(new CustomEvent('vault:state', { detail: { open: true } }));

      gsap.set(portalVoid, {
        transformOrigin: `${cx}px ${cy}px`,
        scale: 0.16,
        opacity: 0
      });
      gsap.set(popupDialog, { opacity: 0, scale: 0.68, y: 24 });

      const tl = gsap.timeline({
        onComplete: () => {
          animateRoomSpread(doorKey);
          gsap.set([chosenDoor, ...siblings, chosenLeaf, chosenPortal].filter(Boolean), { clearProps: 'transform,opacity' });
          isTransitioning = false;
        }
      });

      // Video sequence: sibling fade -> door swings open -> camera flies into portal void -> popup expands & spreads
      tl.to(siblings, { opacity: 0.14, scale: 0.92, duration: 0.24, ease: 'power2.in' }, 0)
        .to(chosenLeaf, { rotateY: -112, duration: 0.44, ease: 'power3.inOut' }, 0.03)
        .to(chosenPortal, { scale: 1.08, duration: 0.36, ease: 'power2.out' }, 0.06)
        .to(portalVoid, { opacity: 1, scale: 1, duration: 0.42, ease: 'power3.inOut' }, 0.22)
        .to(popupDialog, { opacity: 1, scale: 1, y: 0, duration: 0.44, ease: 'power3.out' }, 0.42);
    };

    if (shouldScrollToSection) {
      if (lenisInstance) lenisInstance.scrollTo(section, { offset: -72, immediate: true });
      else section.scrollIntoView({ behavior: 'instant', block: 'center' });
      requestAnimationFrame(launchPortalDive);
    } else {
      launchPortalDive();
    }
  };

  const closeDoor = () => {
    if (section.dataset.vaultState !== 'open' || isTransitioning) return;
    isTransitioning = true;

    const closingDoor = doorCards.find((d) => d.dataset.door === activeDoor) || doorCards[0];
    const closingLeaf = closingDoor?.querySelector('.vault-door-leaf');
    const siblings = doorCards.filter((d) => d !== closingDoor);

    if (closingLeaf) gsap.set(closingLeaf, { rotateY: -108 });
    gsap.set(siblings, { opacity: 0.2, scale: 0.92 });

    const outTl = gsap.timeline({
      onComplete: () => {
        portalOverlay.hidden = true;
        section.dataset.vaultState = 'closed';
        document.body.style.overflow = '';
        lenisInstance?.start?.();
        lenisInstance?.resize?.();
        window.dispatchEvent(new CustomEvent('vault:state', { detail: { open: false } }));
        gsap.set([portalVoid, popupDialog, closingDoor, ...siblings, closingLeaf].filter(Boolean), { clearProps: 'transform,opacity' });
        activeDoor = null;
        isTransitioning = false;
      }
    });

    outTl.to(popupDialog, { opacity: 0, scale: 0.72, y: 20, duration: 0.26, ease: 'power2.in' }, 0)
      .to(portalVoid, {
        transformOrigin: `${lastPortalOrigin.x}px ${lastPortalOrigin.y}px`,
        scale: 0.16,
        opacity: 0,
        duration: 0.32,
        ease: 'power2.inOut'
      }, 0.12)
      .to(closingLeaf, { rotateY: 0, duration: 0.44, ease: 'power3.out' }, 0.22)
      .to(siblings, { opacity: 1, scale: 1, duration: 0.34, stagger: 0.04, ease: 'power2.out' }, 0.26);
  };

  // Hanging Pull-Cord interaction: tug spring + enter next door
  const ropeOrder = ['projects', 'websites', 'certificates'];
  let ropeIdx = 0;
  pullRope?.addEventListener('click', () => {
    if (isTransitioning) return;
    const targetDoor = ropeOrder[ropeIdx % ropeOrder.length];
    ropeIdx++;
    gsap.timeline()
      .to(pullRope, { y: 34, scaleY: 1.14, duration: 0.14, ease: 'power2.out' })
      .to(pullRope, { y: 0, scaleY: 1, duration: 0.45, ease: 'elastic.out(1.2, 0.35)' });
    openDoor(targetDoor, false);
  });

  doorCards.forEach((btn) => {
    btn.addEventListener('click', () => openDoor(btn.dataset.door, false));
  });

  roomTabs.forEach((tab) => {
    tab.addEventListener('click', () => openDoor(tab.dataset.door, false));
  });

  backBtn?.addEventListener('click', closeDoor);
  closeXBtn?.addEventListener('click', closeDoor);
  portalVoid.addEventListener('click', closeDoor);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && section.dataset.vaultState === 'open') {
      const modalOpen = document.getElementById('project-modal')?.classList.contains('active');
      if (!modalOpen) closeDoor();
    }
  });

  window.__openVaultDoor = (key, scrollTo = true) => openDoor(key, scrollTo);
  window.__closeVaultDoor = closeDoor;
}

// ═══════════════════════════════════════════════════════════════
// SCENE 4: MONUMENTAL TYPOGRAPHIC SMOKE CURTAIN (#finale)
// ═══════════════════════════════════════════════════════════════
export function initFinaleCurtain() {
  const section = document.getElementById('finale');
  const canvas = document.getElementById('finale-smoke-canvas');
  const portrait = section?.querySelector('.finale-portrait');
  if (!section || !canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  let width = 0;
  let height = 0;
  let isVisible = false;
  let rafId = null;
  let lastNow = performance.now();

  // Pre-rendered volumetric crimson + silver smoke cloud sprites (0 shadowBlur)
  const buildSprite = (rgbaStops) => {
    const size = 240;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d');
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.48);
    rgbaStops.forEach(([pos, col]) => g.addColorStop(pos, col));
    c.fillStyle = g;
    c.beginPath();
    c.arc(size / 2, size / 2, size * 0.48, 0, Math.PI * 2);
    c.fill();
    return off;
  };

  const crimsonSprite = buildSprite([
    [0, 'rgba(255, 45, 85, 0.28)'],
    [0.45, 'rgba(139, 0, 0, 0.16)'],
    [1, 'rgba(0, 0, 0, 0)']
  ]);
  const mistSprite = buildSprite([
    [0, 'rgba(220, 210, 230, 0.18)'],
    [0.5, 'rgba(130, 110, 140, 0.08)'],
    [1, 'rgba(0, 0, 0, 0)']
  ]);

  let puffs = [];
  let pointerDrift = 0;
  section.addEventListener('pointermove', (e) => {
    const r = section.getBoundingClientRect();
    pointerDrift = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 28;
  }, { passive: true });
  section.addEventListener('pointerleave', () => { pointerDrift = 0; }, { passive: true });

  const SMOKE_SCALE = 0.6;
  const initPuffs = () => {
    width = section.offsetWidth || window.innerWidth;
    height = section.offsetHeight || 620;
    canvas.width = Math.max(1, Math.round(width * SMOKE_SCALE));
    canvas.height = Math.max(1, Math.round(height * SMOKE_SCALE));
    ctx.setTransform(SMOKE_SCALE, 0, 0, SMOKE_SCALE, 0, 0);
    puffs = [];
    for (let i = 0; i < 16; i++) {
      puffs.push({
        x: Math.random() * width,
        y: height * (0.42 + Math.random() * 0.55),
        vx: (Math.random() - 0.5) * 26,
        vy: -(Math.random() * 20 + 12),
        r: Math.random() * 170 + 145,
        alpha: Math.random() * 0.42 + 0.18,
        phase: Math.random() * Math.PI * 2,
        crimson: i % 2 === 0
      });
    }
  };
  initPuffs();

  if (portrait) {
    gsap.fromTo(
      portrait,
      { scale: 0.97, y: 12 },
      {
        scale: 1.02,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.2
        }
      }
    );
  }

  let simTime = 0;
  const renderSmoke = (now) => {
    if (!isVisible) {
      rafId = null;
      return;
    }
    const dt = Math.min((now - lastNow) / 1000, 0.05) || 0.016;
    lastNow = now;
    simTime += dt;

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      p.x += (p.vx + Math.sin(simTime * 0.7 + p.phase) * 14 + pointerDrift * 0.15) * dt;
      p.y += p.vy * dt;
      if (p.y < height * 0.12) {
        p.y = height * 0.96;
        p.x = Math.random() * width;
      }
      if (p.x < -p.r) p.x = width + p.r;
      if (p.x > width + p.r) p.x = -p.r;

      ctx.globalAlpha = p.alpha;
      const sprite = p.crimson ? crimsonSprite : mistSprite;
      ctx.drawImage(sprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(renderSmoke);
  };

  window.addEventListener('resize', initPuffs, { passive: true });

  observeVisibility(
    section,
    () => {
      isVisible = true;
      lastNow = performance.now();
      if (!rafId) rafId = requestAnimationFrame(renderSmoke);
    },
    () => {
      isVisible = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  );
}

// ═══════════════════════════════════════════════════════════════
// PRO DEVELOPER FEATURES: Cursor Card Spotlight, Ctrl+K Palette & Copy Toast
// ═══════════════════════════════════════════════════════════════
export function initDevFeatures(lenisInstance) {
  // 1. Delegated Linear/Raycast-style radial spotlight on developer cards (rAF throttled + cached rect)
  const spotSelector = '.fact-card, .focus-card, .current-card, .timeline-content, .tool-card';
  let spotCard = null;
  let spotRect = null;
  let spotX = 0;
  let spotY = 0;
  let spotRaf = false;

  const flushSpot = () => {
    spotRaf = false;
    if (!spotCard || !spotRect) return;
    spotCard.style.setProperty('--spot-x', `${(spotX - spotRect.left).toFixed(1)}px`);
    spotCard.style.setProperty('--spot-y', `${(spotY - spotRect.top).toFixed(1)}px`);
  };

  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.(spotSelector);
    if (!card) {
      spotCard = null;
      spotRect = null;
      return;
    }
    if (card !== spotCard || !spotRect) {
      spotCard = card;
      spotRect = card.getBoundingClientRect();
    }
    spotX = e.clientX;
    spotY = e.clientY;
    if (!spotRaf) {
      spotRaf = true;
      requestAnimationFrame(flushSpot);
    }
  }, { passive: true });
  window.addEventListener('scroll', () => {
    if (spotCard) spotRect = spotCard.getBoundingClientRect();
  }, { passive: true });

  // 2. Crisp ephemeral developer toast
  const toastEl = document.getElementById('dev-toast');
  let toastTimer = null;
  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };

  const copyEmail = async () => {
    const email = 'aniketsingh4500@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = email;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(`Copied ${email}`);
  };

  document.getElementById('contact-copy-btn')?.addEventListener('click', copyEmail);

  // 2b. Interactive Holographic LinkedIn Connect Pass (Tilt + Shockwave + Copy)
  const liCard = document.getElementById('linkedin-connect-card');
  const liWave = document.getElementById('li-pulse-shockwave');
  const liCta = document.getElementById('linkedin-connect-cta');
  const liCopyBtn = document.getElementById('li-copy-url-btn');
  if (liCard) {
    let liRect = null;
    let liRaf = false;
    let liPx = 0;
    let liPy = 0;

    const flushLiTilt = () => {
      liRaf = false;
      if (!liRect) return;
      const nx = (liPx - liRect.left) / Math.max(1, liRect.width) - 0.5;
      const ny = (liPy - liRect.top) / Math.max(1, liRect.height) - 0.5;
      liCard.style.setProperty('--li-rx', `${(-ny * 9).toFixed(2)}deg`);
      liCard.style.setProperty('--li-ry', `${(nx * 11).toFixed(2)}deg`);
      liCard.style.setProperty('--li-mx', `${((nx + 0.5) * 100).toFixed(1)}%`);
      liCard.style.setProperty('--li-my', `${((ny + 0.5) * 100).toFixed(1)}%`);
    };

    liCard.addEventListener('pointerenter', () => {
      liRect = liCard.getBoundingClientRect();
    }, { passive: true });
    liCard.addEventListener('pointermove', (e) => {
      if (!liRect) liRect = liCard.getBoundingClientRect();
      liPx = e.clientX;
      liPy = e.clientY;
      if (!liRaf) {
        liRaf = true;
        requestAnimationFrame(flushLiTilt);
      }
    }, { passive: true });
    liCard.addEventListener('pointerleave', () => {
      liRect = null;
      liCard.style.setProperty('--li-rx', '0deg');
      liCard.style.setProperty('--li-ry', '0deg');
    }, { passive: true });

    liCta?.addEventListener('click', () => {
      if (liWave) {
        liWave.classList.remove('burst');
        void liWave.offsetWidth;
        liWave.classList.add('burst');
      }
      showToast('Signal dispatched -> Opening LinkedIn');
    });

    liCopyBtn?.addEventListener('click', async () => {
      const liUrl = 'https://www.linkedin.com/in/aniketsingh45/';
      try {
        await navigator.clipboard.writeText(liUrl);
      } catch {
        // Clipboard API blocked in restricted contexts
      }
      if (liWave) {
        liWave.classList.remove('burst');
        void liWave.offsetWidth;
        liWave.classList.add('burst');
      }
      showToast('Copied LinkedIn profile link');
    });
  }

  // 2c. Smooth Animated Resume Viewer & Download Modal
  const resumeBackdrop = document.getElementById('resume-modal-backdrop');
  const resumeDialog = document.getElementById('resume-modal');
  const resumeCloseBtn = document.getElementById('resume-modal-close');
  const resumeFrame = document.getElementById('resume-pdf-frame');
  const resumeSheen = document.getElementById('resume-loading-sheen');
  const resumeDownloadBtn = document.getElementById('resume-download-btn');
  const RESUME_PDF_URL = './Resume/AniketMain.pdf';
  let isResumeOpen = false;
  let isResumeAnimating = false;
  let resumeLoaded = false;

  if (resumeFrame) {
    resumeFrame.addEventListener('load', () => {
      resumeLoaded = true;
      resumeSheen?.classList.add('is-loaded');
      resumeFrame.classList.add('is-ready');
    });
  }

  const openResumeModal = (triggerEl = null) => {
    if (!resumeBackdrop || !resumeDialog || isResumeOpen || isResumeAnimating) return;
    isResumeAnimating = true;
    isResumeOpen = true;

    let originOffsetX = 0;
    let originOffsetY = 24;
    if (triggerEl && typeof triggerEl.getBoundingClientRect === 'function') {
      const r = triggerEl.getBoundingClientRect();
      originOffsetX = Math.max(-280, Math.min(280, (r.left + r.width / 2 - window.innerWidth / 2) * 0.35));
      originOffsetY = Math.max(-220, Math.min(220, (r.top + r.height / 2 - window.innerHeight / 2) * 0.35));
    }

    resumeBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    lenisInstance?.stop?.();
    window.dispatchEvent(new CustomEvent('vault:state', { detail: { open: true } }));

    if (resumeFrame && !resumeFrame.getAttribute('src')) {
      resumeSheen?.classList.remove('is-loaded');
      resumeFrame.classList.remove('is-ready');
      resumeFrame.setAttribute('src', `${RESUME_PDF_URL}#view=FitH`);
      // Fallback readiness reveal in case PDF plugin omits load event
      setTimeout(() => {
        if (!resumeLoaded) {
          resumeSheen?.classList.add('is-loaded');
          resumeFrame.classList.add('is-ready');
        }
      }, 900);
    } else if (resumeLoaded) {
      resumeSheen?.classList.add('is-loaded');
      resumeFrame?.classList.add('is-ready');
    }

    gsap.killTweensOf([resumeBackdrop, resumeDialog]);
    gsap.fromTo(resumeBackdrop, { opacity: 0 }, { opacity: 1, duration: 0.28, ease: 'power2.out' });
    gsap.fromTo(
      resumeDialog,
      { opacity: 0, x: originOffsetX, y: originOffsetY, scale: 0.86 },
      {
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        duration: 0.46,
        ease: 'power3.out',
        clearProps: 'transform',
        onComplete: () => {
          isResumeAnimating = false;
        }
      }
    );
  };

  const closeResumeModal = () => {
    if (!resumeBackdrop || !resumeDialog || !isResumeOpen || isResumeAnimating) return;
    isResumeAnimating = true;

    gsap.killTweensOf([resumeBackdrop, resumeDialog]);
    gsap.to(resumeDialog, {
      opacity: 0,
      y: 22,
      scale: 0.9,
      duration: 0.26,
      ease: 'power2.in'
    });
    gsap.to(resumeBackdrop, {
      opacity: 0,
      duration: 0.26,
      ease: 'power2.in',
      onComplete: () => {
        resumeBackdrop.hidden = true;
        isResumeOpen = false;
        isResumeAnimating = false;
        const vaultOpen = document.getElementById('projects')?.dataset.vaultState === 'open';
        if (!vaultOpen) {
          document.body.style.overflow = '';
          lenisInstance?.start?.();
          window.dispatchEvent(new CustomEvent('vault:state', { detail: { open: false } }));
        }
        gsap.set([resumeBackdrop, resumeDialog], { clearProps: 'transform,opacity' });
      }
    });
  };

  document.querySelectorAll('[data-open-resume="true"]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      openResumeModal(trigger);
    });
  });

  resumeCloseBtn?.addEventListener('click', closeResumeModal);
  resumeBackdrop?.addEventListener('click', (e) => {
    if (e.target === resumeBackdrop) closeResumeModal();
  });
  resumeDownloadBtn?.addEventListener('click', () => {
    showToast('Downloading Aniket_Singh_Resume.pdf...');
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isResumeOpen) closeResumeModal();
  });
  window.__openResumeModal = openResumeModal;

  // 3. Ctrl+K / Cmd+K Developer Command Palette
  const palette = document.getElementById('cmd-palette');
  const backdrop = document.getElementById('cmd-palette-backdrop');
  const triggerBtn = document.getElementById('cmd-trigger-btn');
  const input = document.getElementById('cmd-input');
  const itemsWrap = document.getElementById('cmd-list');
  if (!palette || !backdrop || !input || !itemsWrap) return;

  const commands = [
    { label: 'Go to About', hint: '01', keywords: 'about bio education beu', run: () => scrollToSec('#about') },
    { label: 'Go to Current Doing', hint: '01.5', keywords: 'current doing 3rd year btech cse dsa genai', run: () => scrollToSec('#current-doing') },
    { label: 'Go to Experience', hint: '02', keywords: 'experience cdac bmsk rpsit journey', run: () => scrollToSec('#experience') },
    { label: 'Go to Creative Universe (Skills)', hint: '03', keywords: 'skills python react tensorflow docker universe', run: () => scrollToSec('#skills') },
    { label: 'Go to How I Work', hint: '04', keywords: 'workflow how i work pipeline tools vscode docker', run: () => scrollToSec('#workflow') },
    { label: 'Go to Interactive Vault (All 3 Doors)', hint: '05', keywords: 'vault doors showcase projects websites certificates', run: () => { window.__closeVaultDoor?.(); scrollToSec('#projects'); } },
    { label: 'Open Door 1: Engineering Projects', hint: 'DOOR 01', keywords: 'projects resusmart aapda freshguard ml', run: () => window.__openVaultDoor?.('projects', true) },
    { label: 'Open Door 2: Live Websites (11)', hint: 'DOOR 02', keywords: 'websites showcase survibe auraroutine bella cafe', run: () => window.__openVaultDoor?.('websites', true) },
    { label: 'Open Door 3: Certificates (19)', hint: 'DOOR 03', keywords: 'certifications cdac google anthropic cisco', run: () => window.__openVaultDoor?.('certificates', true) },
    { label: 'Go to GitHub Stats', hint: '06', keywords: 'github repos open source', run: () => scrollToSec('#github') },
    { label: 'Go to Contact', hint: '07', keywords: 'contact email hire message', run: () => scrollToSec('#contact') },
    { label: 'Copy Email (aniketsingh4500@gmail.com)', hint: 'COPY', keywords: 'copy email mail clipboard', run: copyEmail },
    { label: 'View Resume PDF (Popup)', hint: 'VIEW', keywords: 'resume cv pdf preview open modal', run: () => openResumeModal() },
    { label: 'Download Resume PDF', hint: 'PDF', keywords: 'resume cv pdf download', run: () => {
      const a = document.createElement('a');
      a.href = './Resume/AniketMain.pdf';
      a.download = 'Aniket_Singh_Resume.pdf';
      a.click();
      showToast('Downloading Aniket_Singh_Resume.pdf...');
    }},
    { label: 'Open GitHub Profile', hint: 'EXT', keywords: 'github external link', run: () => window.open('https://github.com/Aniketsingh-45', '_blank', 'noopener') },
    { label: 'Open LinkedIn Profile', hint: 'EXT', keywords: 'linkedin external link', run: () => window.open('https://www.linkedin.com/in/aniketsingh45/', '_blank', 'noopener') }
  ];

  function scrollToSec(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    if (lenisInstance) lenisInstance.scrollTo(target, { offset: -64 });
    else target.scrollIntoView({ behavior: 'smooth' });
  }

  let filtered = [...commands];
  let selectedIdx = 0;

  const renderList = () => {
    const q = input.value.trim().toLowerCase();
    filtered = commands.filter(
      (c) => !q || c.label.toLowerCase().includes(q) || c.keywords.includes(q)
    );
    selectedIdx = Math.min(selectedIdx, Math.max(0, filtered.length - 1));
    itemsWrap.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'cmd-empty';
      empty.textContent = 'No matching commands.';
      itemsWrap.appendChild(empty);
      return;
    }
    filtered.forEach((cmd, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cmd-item${i === selectedIdx ? ' active' : ''}`;
      btn.innerHTML = `<span class="cmd-item-label">${cmd.label}</span><span class="cmd-item-hint">${cmd.hint}</span>`;
      btn.addEventListener('mouseenter', () => {
        selectedIdx = i;
        Array.from(itemsWrap.children).forEach((el, idx) => el.classList.toggle('active', idx === selectedIdx));
      });
      btn.addEventListener('click', () => {
        closePalette();
        cmd.run();
      });
      itemsWrap.appendChild(btn);
    });
  };

  const openPalette = () => {
    palette.classList.add('active');
    backdrop.classList.add('active');
    input.value = '';
    selectedIdx = 0;
    renderList();
    setTimeout(() => input.focus(), 20);
  };

  const closePalette = () => {
    palette.classList.remove('active');
    backdrop.classList.remove('active');
  };

  triggerBtn?.addEventListener('click', openPalette);
  backdrop.addEventListener('click', closePalette);
  document.getElementById('cmd-close-btn')?.addEventListener('click', closePalette);

  input.addEventListener('input', () => {
    selectedIdx = 0;
    renderList();
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette.classList.contains('active')) closePalette();
      else openPalette();
      return;
    }
    if (!palette.classList.contains('active')) return;
    if (e.key === 'Escape') {
      closePalette();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length) {
        selectedIdx = (selectedIdx + 1) % filtered.length;
        renderList();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length) {
        selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
        renderList();
      }
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      const chosen = filtered[selectedIdx];
      closePalette();
      chosen.run();
    }
  });
}

// ═══════════════════════════════════════════════════════════════
// INTERACTIVE 2D PHYSICS SKILL PILE (video/skill.mp4 in Crimson Theme)
// ═══════════════════════════════════════════════════════════════
export async function initSkillPhysicsPile() {
  const stage = document.getElementById('skill-pile-stage');
  if (!stage) return;

  const allBricks = Array.from(stage.querySelectorAll('.skill-pile-brick'));
  const filterBtns = Array.from(document.querySelectorAll('.skill-filter-btn'));
  const dropBtn = document.getElementById('skill-drop-btn');
  const alignBtn = document.getElementById('skill-align-btn');
  const shuffleBtn = document.getElementById('skill-shuffle-btn');
  const zeroGBtn = document.getElementById('skill-zerog-btn');
  const blaster = document.getElementById('skill-blaster');
  const muzzleEl = document.getElementById('skill-muzzle');
  const flashEl = document.getElementById('blaster-flash');
  const fxCanvas = document.getElementById('blaster-fx-canvas');
  const fxCtx = fxCanvas ? fxCanvas.getContext('2d', { alpha: true }) : null;
  if (!allBricks.length) return;

  const { default: Matter } = await import('matter-js');
  const { Engine, World, Bodies, Body, Mouse, MouseConstraint } = Matter;
  let engine = null;
  let world = null;
  let mouseConstraint = null;
  let boundaries = [];
  let activePairs = []; // { brick, body, bw, bh, x, y, angle, tx, ty }
  let fireTimers = [];
  let alignTimer = null;
  let sparks = [];
  let blastWaves = [];
  let fxDirty = false;
  let currentFilter = 'all';
  let mode = 'aligned'; // 'firing' | 'aligning' | 'aligned' | 'freePhysics'
  let isZeroG = false;
  let isVisible = false;
  let hasFiredOnce = false;
  let volleyComplete = false;
  let aimDeg = -10;
  let recoilX = 0;
  let recoilRot = 0;
  let flashAlpha = 0;
  let cachedMuzzle = { mx: 790, my: 98 };
  let rafId = null;
  let lastNow = performance.now();
  let calmFrames = 0;

  const isDesktopPhysics = () => window.innerWidth > 768;

  const updateCachedMuzzle = () => {
    const sRect = stage.getBoundingClientRect();
    if (muzzleEl && sRect.width > 0) {
      const mRect = muzzleEl.getBoundingClientRect();
      cachedMuzzle = {
        mx: mRect.left - sRect.left + mRect.width / 2,
        my: mRect.top - sRect.top + mRect.height / 2
      };
    } else {
      cachedMuzzle = { mx: (stage.clientWidth || 1000) - 205, my: 96 };
    }
  };

  const sizeFxCanvas = () => {
    if (!fxCanvas) return;
    fxCanvas.width = stage.clientWidth || 1000;
    fxCanvas.height = stage.clientHeight || 500;
  };
  sizeFxCanvas();

  // Measure each pill naturally once while static (batched write -> read -> write = 1 layout instead of 30)
  const sizes = new Map();
  const measureBricks = () => {
    const prev = allBricks.map((b) => ({ disp: b.style.display, tr: b.style.transform }));
    allBricks.forEach((b) => {
      b.style.display = 'inline-flex';
      b.style.transform = 'none';
    });
    allBricks.forEach((b) => {
      sizes.set(b, {
        bw: Math.max(88, b.offsetWidth || 128),
        bh: Math.max(38, b.offsetHeight || 44)
      });
    });
    allBricks.forEach((b, i) => {
      b.style.transform = prev[i].tr;
      b.style.display = prev[i].disp;
    });
  };
  measureBricks();

  const buildBoundaries = () => {
    if (!world) return;
    if (boundaries.length) {
      World.remove(world, boundaries);
      boundaries = [];
    }
    const w = stage.clientWidth || 1000;
    const h = stage.clientHeight || 500;
    const t = 120;
    const pad = 8;
    const wallOpts = { isStatic: true, restitution: 0.42, friction: 0.35, label: 'wall' };
    boundaries = [
      Bodies.rectangle(w / 2, h + t / 2 - pad, w + 240, t, wallOpts), // Floor inside frame
      Bodies.rectangle(-t / 2 + pad, h / 2, t, h + 240, wallOpts),    // Left wall inside frame
      Bodies.rectangle(w + t / 2 - pad, h / 2, t, h + 240, wallOpts), // Right wall inside frame
      Bodies.rectangle(w / 2, -t / 2 + pad, w + 240, t, wallOpts)     // Ceiling strictly at top border
    ];
    World.add(world, boundaries);
  };

  const ensureEngine = () => {
    if (engine) return;
    engine = Engine.create({ gravity: { x: 0, y: 1.05, scale: 0.001 } });
    world = engine.world;
    buildBoundaries();

    const mouse = Mouse.create(stage);
    // Keep normal page wheel scrolling completely unblocked over the arena
    if (mouse.mousewheel) {
      stage.removeEventListener('wheel', mouse.mousewheel);
      stage.removeEventListener('mousewheel', mouse.mousewheel);
      stage.removeEventListener('DOMMouseScroll', mouse.mousewheel);
    }
    mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.22, render: { visible: false } }
    });
    World.add(world, mouseConstraint);
  };

  const cancelFireQueue = () => {
    while (fireTimers.length) clearTimeout(fireTimers.pop());
    if (alignTimer) {
      clearTimeout(alignTimer);
      alignTimer = null;
    }
  };

  const applyBlasterTransform = () => {
    if (blaster) {
      blaster.style.transform = `translate3d(${recoilX.toFixed(1)}px, 0, 0) rotate(${(aimDeg + recoilRot).toFixed(2)}deg)`;
    }
    if (flashEl) {
      flashEl.style.opacity = flashAlpha.toFixed(2);
      flashEl.style.transform = `translate(-50%, -50%) scale(${(0.35 + (1 - flashAlpha) * 1.45).toFixed(2)})`;
    }
  };

  const emitMuzzleBlast = (angleRad) => {
    recoilX = 14;
    recoilRot = 7;
    flashAlpha = 0.95;

    const { mx, my } = cachedMuzzle;
    blastWaves.push({ x: mx, y: my, r: 6, maxR: 52, alpha: 0.65 });

    const colors = ['#ffd23f', '#ff6b35', '#ff2d55', '#ffffff'];
    for (let i = 0; i < 6; i++) {
      const spread = (Math.random() - 0.5) * 0.62;
      const a = angleRad + spread;
      const spd = Math.random() * 300 + 180;
      sparks.push({
        x: mx,
        y: my,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: Math.random() * 2.2 + 1.4,
        life: Math.random() * 0.20 + 0.14,
        maxLife: 0.34,
        color: colors[i % colors.length]
      });
    }
  };

  // Compute symmetrical centered readable grid rows respecting top-right blaster space
  const computeAlignedTargets = () => {
    const w = stage.clientWidth || 1000;
    const h = stage.clientHeight || 500;
    const gapX = 12;
    const gapY = 14;
    const leftMargin = 28;
    const rightMargin = 28;
    const blasterSafeRight = 258; // reserve top-right corner for cannon silhouette

    // Order pairs cleanly in DOM category order (Core -> AI -> Web -> Tools)
    const orderedPairs = [...activePairs].sort(
      (a, b) => allBricks.indexOf(a.brick) - allBricks.indexOf(b.brick)
    );

    const rows = [];
    let currentRow = [];
    let rowW = 0;
    let estY = 44;

    orderedPairs.forEach((p) => {
      const maxRowWidth = (estY < 180 ? w - leftMargin - blasterSafeRight : w - leftMargin - rightMargin);
      const nextW = currentRow.length === 0 ? p.bw : rowW + gapX + p.bw;
      if (currentRow.length > 0 && nextW > maxRowWidth) {
        rows.push({ items: currentRow, width: rowW, estY });
        estY += (currentRow[0]?.bh || 44) + gapY;
        currentRow = [p];
        rowW = p.bw;
      } else {
        currentRow.push(p);
        rowW = nextW;
      }
    });
    if (currentRow.length) rows.push({ items: currentRow, width: rowW, estY });

    const totalGridH = rows.length * 44 + Math.max(0, rows.length - 1) * gapY;
    const startY = Math.max(40, Math.min(h - totalGridH - 24, (h - totalGridH) * 0.56));

    rows.forEach((row, rIdx) => {
      const y = startY + rIdx * (44 + gapY);
      const safeRight = y < 180 ? blasterSafeRight : rightMargin;
      const availW = Math.max(200, w - leftMargin - safeRight);
      let cursorX = leftMargin + Math.max(0, (availW - row.width) / 2);
      row.items.forEach((p) => {
        p.tx = cursorX;
        p.ty = y;
        cursorX += p.bw + gapX;
      });
    });
  };

  const kickLoop = () => {
    calmFrames = 0;
    if (isVisible && !rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  const startAlignSequence = () => {
    if (!isDesktopPhysics() || !activePairs.length || isZeroG) return;
    computeAlignedTargets();
    // Copy exact current Matter poses so lerp starts seamlessly without jump
    for (let i = 0; i < activePairs.length; i++) {
      const p = activePairs[i];
      p.x = p.body.position.x - p.bw / 2;
      p.y = p.body.position.y - p.bh / 2;
      // Shortest equivalent angle in [-PI, PI]
      let a = p.body.angle % (Math.PI * 2);
      if (a > Math.PI) a -= Math.PI * 2;
      if (a < -Math.PI) a += Math.PI * 2;
      p.angle = a;
    }
    mode = 'aligning';
    alignBtn?.classList.add('active');
    kickLoop();
  };

  let cachedArenaW = stage.clientWidth || 1000;
  let cachedArenaH = stage.clientHeight || 500;

  const syncDomFromPhysics = () => {
    const w = cachedArenaW;
    const h = cachedArenaH;
    const pad = 8;
    for (let i = 0; i < activePairs.length; i++) {
      const p = activePairs[i];
      const ang = p.body.angle;
      const cosA = Math.abs(Math.cos(ang));
      const sinA = Math.abs(Math.sin(ang));
      // Exact rotated half-extents so tilted wide bricks never clip stage borders
      const extX = (cosA * p.bw + sinA * p.bh) * 0.5;
      const extY = (sinA * p.bw + cosA * p.bh) * 0.5;

      const minX = extX + pad;
      const maxX = Math.max(minX, w - extX - pad);
      const minY = extY + pad;
      const maxY = Math.max(minY, h - extY - pad);

      let bx = p.body.position.x;
      let by = p.body.position.y;
      let clamped = false;
      if (bx < minX) { bx = minX; clamped = true; }
      else if (bx > maxX) { bx = maxX; clamped = true; }
      if (by < minY) { by = minY; clamped = true; }
      else if (by > maxY) { by = maxY; clamped = true; }
      if (clamped) {
        Body.setPosition(p.body, { x: bx, y: by });
        if (by <= minY && p.body.velocity.y < 0) {
          Body.setVelocity(p.body, { x: p.body.velocity.x * 0.85, y: Math.abs(p.body.velocity.y) * 0.45 });
        }
      }

      const x = bx - p.bw / 2;
      const y = by - p.bh / 2;
      p.x = x;
      p.y = y;
      p.angle = ang;
      p.brick.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${ang.toFixed(3)}rad)`;
    }
  };

  const fireOneBrick = (brick, shotIdx, totalShots) => {
    if (!engine || !world || !isDesktopPhysics()) return;
    const { bw, bh } = sizes.get(brick) || { bw: 128, bh: 44 };
    const w = stage.clientWidth || 1000;
    const h = stage.clientHeight || 500;
    const { mx, my } = cachedMuzzle;

    const minX = bw / 2 + 18;
    const maxX = Math.max(minX, w - bw / 2 - 18);
    const minY = bh / 2 + 24;
    const maxY = Math.max(minY, h - bh / 2 - 20);
    const yFan = ((shotIdx % 3) - 1) * 16;
    const spawnX = Math.max(minX, Math.min(maxX, mx - bw / 2 - 14));
    const spawnY = Math.max(minY, Math.min(maxY, my + yFan));

    const spreadFrac = totalShots > 1 ? shotIdx / (totalShots - 1) : 0.5;
    const speedX = -(9.5 + spreadFrac * 9.0 + (Math.random() - 0.5) * 2.0);
    const velY = 1.4 + (shotIdx % 3) * 0.9 + Math.random() * 1.4;

    const body = Bodies.rectangle(spawnX, spawnY, bw, bh, {
      chamfer: { radius: 12 },
      restitution: 0.42,
      friction: 0.25,
      frictionAir: 0.012,
      density: 0.0018,
      angle: ((aimDeg - 8 + (Math.random() - 0.5) * 20) * Math.PI) / 180
    });
    Body.setVelocity(body, { x: speedX, y: velY });
    Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.14);

    brick.style.visibility = 'visible';
    activePairs.push({
      brick,
      body,
      bw,
      bh,
      x: spawnX - bw / 2,
      y: spawnY - bh / 2,
      angle: body.angle,
      tx: 0,
      ty: 0
    });
    World.add(world, body);

    emitMuzzleBlast(Math.PI + (aimDeg * Math.PI) / 180);
  };

  const spawnFiltered = (filterKey) => {
    currentFilter = filterKey;
    volleyComplete = false;
    cancelFireQueue();

    const matching = allBricks.filter((b) => filterKey === 'all' || b.dataset.cat === filterKey);
    const hidden = allBricks.filter((b) => !(filterKey === 'all' || b.dataset.cat === filterKey));

    hidden.forEach((b) => {
      b.style.display = 'none';
      b.style.visibility = 'hidden';
    });

    if (!isDesktopPhysics()) {
      stage.classList.remove('physics-active');
      matching.forEach((b) => {
        b.style.display = 'inline-flex';
        b.style.visibility = 'visible';
        b.style.transform = '';
      });
      volleyComplete = true;
      return;
    }

    stage.classList.add('physics-active');
    ensureEngine();
    updateCachedMuzzle();

    if (activePairs.length) {
      World.remove(world, activePairs.map((p) => p.body));
      activePairs = [];
    }

    matching.forEach((b) => {
      b.style.display = 'inline-flex';
      b.style.visibility = 'hidden';
    });

    alignBtn?.classList.remove('active');
    mode = 'firing';

    const ordered = [...matching].sort(() => Math.random() - 0.5);
    const delayPerShot = ordered.length <= 8 ? 70 : 45;

    ordered.forEach((brick, idx) => {
      const t = setTimeout(() => {
        fireOneBrick(brick, idx, ordered.length);
        if (idx === ordered.length - 1) volleyComplete = true;
      }, idx * delayPerShot);
      fireTimers.push(t);
    });

    // Smoothly organize into crisp readable rows once volley settles (if not in Zero-G)
    if (!isZeroG) {
      alignTimer = setTimeout(startAlignSequence, ordered.length * delayPerShot + 950);
    }

    hasFiredOnce = true;
    kickLoop();
  };

  // Wake free-physics when user grabs or throws any aligned brick
  stage.addEventListener('pointerdown', (e) => {
    if (!isDesktopPhysics() || e.target.closest('button')) return;
    if (e.target.closest('.skill-pile-brick') && (mode === 'aligned' || mode === 'aligning')) {
      cancelFireQueue();
      alignBtn?.classList.remove('active');
      mode = 'freePhysics';
      kickLoop();
    }
  });

  // Cursor sweep repulsion (active only during freePhysics / firing) + cannon aim
  let lastPointer = null;
  stage.addEventListener('pointermove', (e) => {
    if (!isDesktopPhysics() || !isVisible) return;

    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (blaster) {
      const targetDeg = -18 + (py / Math.max(1, rect.height)) * 18;
      aimDeg = Math.max(-22, Math.min(2, targetDeg));
      if (mode === 'aligned' && !rafId) applyBlasterTransform();
    }

    if ((mode !== 'freePhysics' && mode !== 'firing') || !activePairs.length || (mouseConstraint && mouseConstraint.body)) {
      lastPointer = { x: px, y: py };
      return;
    }

    const vx = lastPointer ? px - lastPointer.x : 0;
    const vy = lastPointer ? py - lastPointer.y : 0;
    lastPointer = { x: px, y: py };

    const speed = Math.hypot(vx, vy);
    if (speed < 1.5) return;
    kickLoop();

    const pushScale = Math.min(speed * 0.0022, 0.045);
    for (let i = 0; i < activePairs.length; i++) {
      const { body } = activePairs[i];
      const dx = body.position.x - px;
      const dy = body.position.y - py;
      const dist = Math.hypot(dx, dy);
      if (dist > 4 && dist < 96) {
        const falloff = 1 - dist / 96;
        Body.applyForce(body, body.position, {
          x: (dx / dist) * pushScale * falloff + vx * 0.00055 * falloff,
          y: (dy / dist) * pushScale * falloff + vy * 0.00055 * falloff - 0.004 * falloff
        });
      }
    }
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { lastPointer = null; }, { passive: true });

  // Blaster & Toolbar Controls
  blaster?.addEventListener('click', (e) => {
    e.stopPropagation();
    updateCachedMuzzle();
    spawnFiltered(currentFilter);
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      spawnFiltered(btn.dataset.filter || 'all');
    });
  });

  dropBtn?.addEventListener('click', () => spawnFiltered(currentFilter));

  alignBtn?.addEventListener('click', () => {
    cancelFireQueue();
    isZeroG = false;
    zeroGBtn?.classList.remove('active');
    zeroGBtn?.setAttribute('aria-pressed', 'false');
    if (engine) engine.gravity.y = 1.05;
    startAlignSequence();
  });

  shuffleBtn?.addEventListener('click', () => {
    if (!isDesktopPhysics() || !activePairs.length) return;
    cancelFireQueue();
    alignBtn?.classList.remove('active');
    mode = 'freePhysics';
    updateCachedMuzzle();
    emitMuzzleBlast(Math.PI + (aimDeg * Math.PI) / 180);
    activePairs.forEach(({ body }) => {
      Body.setVelocity(body, {
        x: (Math.random() - 0.5) * 16,
        y: -(Math.random() * 11 + 6)
      });
      Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.18);
    });
    kickLoop();
  });

  zeroGBtn?.addEventListener('click', () => {
    isZeroG = !isZeroG;
    zeroGBtn.classList.toggle('active', isZeroG);
    zeroGBtn.setAttribute('aria-pressed', String(isZeroG));
    if (isZeroG) {
      cancelFireQueue();
      alignBtn?.classList.remove('active');
      mode = 'freePhysics';
    }
    if (engine) {
      engine.gravity.y = isZeroG ? -0.02 : 1.05;
      if (isZeroG) {
        activePairs.forEach(({ body }) => {
          Body.setVelocity(body, {
            x: (Math.random() - 0.5) * 3.5,
            y: -(Math.random() * 3.2 + 1.2)
          });
          Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.04);
        });
      } else {
        alignTimer = setTimeout(startAlignSequence, 850);
      }
    }
    kickLoop();
  });

  const renderFx = (dtSec) => {
    if (!fxCtx || !fxCanvas) return;
    if (!sparks.length && !blastWaves.length) {
      if (fxDirty) {
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        fxDirty = false;
      }
      return;
    }
    fxDirty = true;
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

    for (let i = blastWaves.length - 1; i >= 0; i--) {
      const bwv = blastWaves[i];
      bwv.r += 260 * dtSec;
      bwv.alpha -= 4.2 * dtSec;
      if (bwv.alpha <= 0 || bwv.r >= bwv.maxR) {
        blastWaves.splice(i, 1);
        continue;
      }
      fxCtx.globalAlpha = bwv.alpha;
      fxCtx.strokeStyle = '#ff6b35';
      fxCtx.lineWidth = 2;
      fxCtx.beginPath();
      fxCtx.arc(bwv.x, bwv.y, bwv.r, 0, Math.PI * 2);
      fxCtx.stroke();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life -= dtSec;
      if (sp.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dtSec;
      sp.y += sp.vy * dtSec;
      sp.vy += 280 * dtSec;
      fxCtx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      fxCtx.fillStyle = sp.color;
      fxCtx.fillRect(sp.x, sp.y, sp.size, sp.size);
    }
    fxCtx.globalAlpha = 1;
  };

  function tick(now) {
    if (!isVisible) {
      rafId = null;
      return;
    }
    const dtMs = Math.min(now - lastNow, 22) || 16.67;
    const dtSec = dtMs / 1000;
    lastNow = now;

    // Damped barrel recoil & flash decay (zero GSAP churn during volley)
    if (recoilX > 0.05 || recoilRot > 0.05 || flashAlpha > 0.01) {
      recoilX *= 0.78;
      recoilRot *= 0.78;
      flashAlpha *= 0.72;
      if (recoilX <= 0.05) recoilX = 0;
      if (recoilRot <= 0.05) recoilRot = 0;
      if (flashAlpha <= 0.01) flashAlpha = 0;
      applyBlasterTransform();
    }

    if (isDesktopPhysics() && activePairs.length) {
      if (mode === 'firing' || mode === 'freePhysics') {
        if (engine) Engine.update(engine, dtMs);
        syncDomFromPhysics();
        if (mode === 'freePhysics' && !isZeroG && !(mouseConstraint && mouseConstraint.body)) {
          let totalSpeed = 0;
          for (let i = 0; i < activePairs.length; i++) {
            const b = activePairs[i].body;
            totalSpeed += Math.abs(b.velocity.x) + Math.abs(b.velocity.y) + Math.abs(b.angularVelocity) * 12;
          }
          calmFrames = totalSpeed < 0.08 ? calmFrames + 1 : 0;
        } else {
          calmFrames = 0;
        }
      } else if (mode === 'aligning') {
        calmFrames = 0;
        const lerp = Math.min(1, dtSec * 8.2);
        let settledCount = 0;
        for (let i = 0; i < activePairs.length; i++) {
          const p = activePairs[i];
          const dx = p.tx - p.x;
          const dy = p.ty - p.y;
          p.x += dx * lerp;
          p.y += dy * lerp;
          p.angle *= (1 - lerp);

          if (Math.abs(dx) < 0.35 && Math.abs(dy) < 0.35 && Math.abs(p.angle) < 0.004) {
            p.x = p.tx;
            p.y = p.ty;
            p.angle = 0;
            settledCount++;
          }
          p.brick.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.angle.toFixed(4)}rad)`;
          Body.setPosition(p.body, { x: p.x + p.bw / 2, y: p.y + p.bh / 2 });
          Body.setAngle(p.body, p.angle);
          Body.setVelocity(p.body, { x: 0, y: 0 });
          Body.setAngularVelocity(p.body, 0);
        }
        if (settledCount === activePairs.length && !sparks.length && !blastWaves.length && flashAlpha === 0) {
          mode = 'aligned';
        }
      }
    }

    renderFx(dtSec);

    if ((mode === 'aligned' || (mode === 'freePhysics' && calmFrames >= 24)) && !sparks.length && !blastWaves.length && recoilX === 0 && flashAlpha === 0) {
      rafId = null; // 0% CPU idle once settled
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('resize', () => {
    cachedArenaW = stage.clientWidth || 1000;
    cachedArenaH = stage.clientHeight || 500;
    sizeFxCanvas();
    updateCachedMuzzle();
    if (isDesktopPhysics()) {
      measureBricks();
      buildBoundaries();
      if (mode === 'aligned' && activePairs.length) {
        startAlignSequence();
      } else if (!stage.classList.contains('physics-active') && hasFiredOnce) {
        spawnFiltered(currentFilter);
      }
    } else {
      cancelFireQueue();
      stage.classList.remove('physics-active');
      allBricks.forEach((b) => {
        b.style.visibility = 'visible';
        b.style.transform = '';
      });
    }
  }, { passive: true });

  observeVisibility(
    stage,
    () => {
      isVisible = true;
      updateCachedMuzzle();
      lastNow = performance.now();
      if (!hasFiredOnce || !volleyComplete) {
        spawnFiltered(currentFilter);
      } else {
        kickLoop();
      }
    },
    () => {
      isVisible = false;
      if (!volleyComplete) {
        cancelFireQueue();
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  );
}
