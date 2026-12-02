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
import Matter from 'matter-js';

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
  let rafId = null;
  let lastNow = performance.now();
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

  const setup = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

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

    const count = w <= 768 ? 36 : 64;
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
    const top = shellEl.getBoundingClientRect().top;
    const vh = window.innerHeight || 900;
    // Fade in smoothly as .post-hero-shell rises over Hero, staying 1.0 everywhere below Hero
    const reveal = Math.min(Math.max((vh - top) / (vh * 0.55), 0), 1);
    canvas.style.opacity = reveal.toFixed(3);
    canvas.style.visibility = reveal > 0.01 ? 'visible' : 'hidden';
  };
  syncBackdropReveal();

  const render = (now) => {
    syncBackdropReveal();
    if (!isVisible) {
      rafId = null;
      return;
    }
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

    // Neural constellation lines strictly inside pointer interaction zone
    if (activeNearMouse.length > 0) {
      ctx.lineWidth = 1;
      for (let i = 0; i < activeNearMouse.length; i++) {
        const a = activeNearMouse[i];
        ctx.globalAlpha = (1 - a.dist / 150) * 0.28;
        ctx.strokeStyle = '#ff2d55';
        ctx.beginPath();
        ctx.moveTo(a.s.x, a.s.y);
        ctx.lineTo(mouseX, mouseY);
        ctx.stroke();

        for (let j = i + 1; j < activeNearMouse.length; j++) {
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

  observeVisibility(
    shellEl,
    () => {
      isVisible = true;
      lastNow = performance.now();
      lastScrollY = window.scrollY;
      syncBackdropReveal();
      if (!rafId) rafId = requestAnimationFrame(render);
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

  stage.addEventListener('pointermove', (e) => {
    const rect = stage.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  }, { passive: true });

  stage.addEventListener('pointerleave', () => {
    pointerX = 0;
    pointerY = 0;
  }, { passive: true });

  const layoutOrbit = (dt) => {
    const w = stage.offsetWidth || 1200;
    const h = stage.offsetHeight || 720;
    const isMobile = window.innerWidth <= 768;
    const rx = isMobile ? w * 0.40 : Math.min(w * 0.42, 580);
    const ry = isMobile ? h * 0.16 : h * 0.21;

    orbitTime += dt * 0.28;

    const total = cards.length;
    for (let i = 0; i < total; i++) {
      const card = cards[i];
      const baseAngle = (i / total) * Math.PI * 2;
      const angle = baseAngle + orbitTime;
      const depth = Math.sin(angle); // -1 back -> +1 front

      const x = Math.cos(angle) * rx + pointerX * depth * 22;
      const y = depth * ry - Math.cos(angle) * (isMobile ? 28 : 68) + pointerY * depth * 14 + (isMobile ? 20 : 34);
      const scale = 0.65 + (depth + 1) * 0.24;
      // Attenuate rear cards smoothly so behind-portrait cards recede organically in space
      const opacity = depth < -0.15
        ? Math.max(0.24, 0.46 + depth * 0.22)
        : 0.48 + (depth + 1) * 0.26;

      card.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), 0) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = depth > 0.05 ? '6' : '2';
    }
  };

  layoutOrbit(0);

  const tick = (now) => {
    if (!isVisible) {
      rafId = null;
      return;
    }
    const dt = Math.min((now - lastNow) / 1000, 0.05) || 0.016;
    lastNow = now;
    layoutOrbit(dt);
    rafId = requestAnimationFrame(tick);
  };

  window.addEventListener('resize', () => {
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

  // Scrub glowing ribbon + volumetric aura + live tracing comet across scroll
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top 72%',
      end: 'center 52%',
      scrub: 0.9,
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
        duration: 0.5,
        delay: idx * 0.12,
        ease: 'back.out(1.7)',
        scrollTrigger: {
          trigger: ribbonWrap,
          start: 'top 82%',
          once: true
        }
      }
    );
  });
}

// ═══════════════════════════════════════════════════════════════
// SCENE 3: "PROJECTS" — 3D Curved Amphitheater Gallery
// ═══════════════════════════════════════════════════════════════
export function initProjectsAmphitheater() {
  const section = document.getElementById('projects');
  const stage = document.getElementById('projects-arc-stage');
  const ring = document.getElementById('projects-arc-ring');
  const indexItems = Array.from(document.querySelectorAll('.arc-index-item'));
  const prevBtn = document.getElementById('arc-prev');
  const nextBtn = document.getElementById('arc-next');
  const modeToggleBtn = document.getElementById('arc-mode-toggle');
  if (!section || !stage || !ring) return;

  const cards = Array.from(ring.querySelectorAll('.project-card'));
  if (!cards.length) return;

  let activeIdx = 0;
  let currentOffsetDeg = 0;
  let targetOffsetDeg = 0;
  let isArcMode = window.innerWidth > 960;
  let isVisible = false;
  let rafId = null;

  const SPREAD_DEG = 29;

  const setActiveIndex = (idx) => {
    activeIdx = ((idx % cards.length) + cards.length) % cards.length;
    targetOffsetDeg = -activeIdx * SPREAD_DEG;

    indexItems.forEach((btn, i) => {
      btn.classList.toggle('active', i === activeIdx);
    });
    cards.forEach((card, i) => {
      card.classList.toggle('arc-focused', i === activeIdx);
    });
  };

  let hoverPitchX = 0;
  let hoverYawY = 0;
  stage.addEventListener('pointermove', (e) => {
    if (!isArcMode || dragging) return;
    const rect = stage.getBoundingClientRect();
    hoverYawY = ((e.clientX - rect.left) / rect.width - 0.5) * 4.5;
    hoverPitchX = -((e.clientY - rect.top) / rect.height - 0.5) * 3.0;
    ring.style.transform = `rotateX(${hoverPitchX.toFixed(2)}deg) rotateY(${hoverYawY.toFixed(2)}deg)`;
  }, { passive: true });
  stage.addEventListener('pointerleave', () => {
    hoverPitchX = 0;
    hoverYawY = 0;
    ring.style.transform = '';
  }, { passive: true });

  const renderArc = () => {
    if (!isArcMode) {
      ring.style.transform = '';
      cards.forEach((card) => {
        card.style.transform = '';
        card.style.opacity = '';
        card.style.filter = '';
        card.style.zIndex = '';
        card.style.pointerEvents = '';
      });
      return;
    }

    currentOffsetDeg += (targetOffsetDeg - currentOffsetDeg) * 0.14;
    const radius = Math.min(860, Math.max(520, stage.offsetWidth * 0.68));

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      // Shortest circular angular distance for seamless wrap
      let deg = i * SPREAD_DEG + currentOffsetDeg;
      const totalSpan = cards.length * SPREAD_DEG;
      while (deg > totalSpan / 2) deg -= totalSpan;
      while (deg < -totalSpan / 2) deg += totalSpan;

      const absDeg = Math.abs(deg);
      const rad = (deg * Math.PI) / 180;
      const x = Math.sin(rad) * radius;
      const z = Math.cos(rad) * radius - radius; // 0 at center front, negative deeper behind
      const rotY = -deg * 0.78;
      const yOffset = (i % 2 === 0 ? -8 : 12);
      const scale = Math.max(0.66, 1 - (absDeg / 120) * 0.36);
      const visible = absDeg < 92;
      const opacity = visible ? (absDeg < 16 ? 1 : Math.max(0.18, 0.78 - (absDeg / 95) * 0.65)) : 0;

      card.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${yOffset}px), ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = String(Math.round(100 - absDeg));
      card.style.pointerEvents = visible ? 'auto' : 'none';
    }
  };

  const loop = () => {
    if (!isVisible || !isArcMode) {
      rafId = null;
      return;
    }
    renderArc();
    if (Math.abs(targetOffsetDeg - currentOffsetDeg) > 0.05) {
      rafId = requestAnimationFrame(loop);
    } else {
      currentOffsetDeg = targetOffsetDeg;
      renderArc();
      rafId = null;
    }
  };

  const kickLoop = () => {
    if (isArcMode && isVisible && !rafId) {
      rafId = requestAnimationFrame(loop);
    }
  };

  indexItems.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      setActiveIndex(idx);
      kickLoop();
    });
  });

  prevBtn?.addEventListener('click', () => {
    setActiveIndex(activeIdx - 1);
    kickLoop();
  });

  nextBtn?.addEventListener('click', () => {
    setActiveIndex(activeIdx + 1);
    kickLoop();
  });

  if (modeToggleBtn) {
    modeToggleBtn.addEventListener('click', () => {
      isArcMode = !isArcMode;
      section.classList.toggle('projects-grid-mode', !isArcMode);
      modeToggleBtn.textContent = isArcMode ? 'Grid View' : '3D Arc View';
      renderArc();
      kickLoop();
    });
  }

  // Drag-to-rotate inside the 3D arc
  let dragging = false;
  let dragStartX = 0;
  let dragStartTarget = 0;
  let dragDistance = 0;

  stage.addEventListener('pointerdown', (e) => {
    if (!isArcMode || e.target.closest('button, a')) return;
    dragging = true;
    dragStartX = e.clientX;
    dragStartTarget = targetOffsetDeg;
    dragDistance = 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    dragDistance = Math.abs(dx);
    targetOffsetDeg = dragStartTarget + dx * 0.25;
    kickLoop();
  }, { passive: true });

  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    if (dragDistance > 12) {
      const snappedIdx = Math.round(-targetOffsetDeg / SPREAD_DEG);
      setActiveIndex(snappedIdx);
      kickLoop();
    }
  });

  // Prevent modal click from triggering after a horizontal drag
  cards.forEach((card) => {
    card.addEventListener('click', (e) => {
      if (dragDistance > 12) {
        e.stopImmediatePropagation();
      }
    }, true);
  });

  window.addEventListener('resize', () => {
    const shouldBeArc = window.innerWidth > 960 && !section.classList.contains('projects-grid-mode');
    if (shouldBeArc !== isArcMode) {
      isArcMode = shouldBeArc;
      renderArc();
    } else if (isArcMode) {
      renderArc();
    }
  }, { passive: true });

  setActiveIndex(0);
  renderArc();

  observeVisibility(
    section,
    () => {
      isVisible = true;
      renderArc();
      kickLoop();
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
// SCENE 4: MONUMENTAL TYPOGRAPHIC SMOKE CURTAIN (#finale)
// ═══════════════════════════════════════════════════════════════
export function initFinaleCurtain() {
  const section = document.getElementById('finale');
  const canvas = document.getElementById('finale-smoke-canvas');
  const megaText = section?.querySelector('.finale-mega-text');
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
    pointerDrift = ((e.clientX - r.left) / r.width - 0.5) * 28;
  }, { passive: true });
  section.addEventListener('pointerleave', () => { pointerDrift = 0; }, { passive: true });

  const initPuffs = () => {
    width = section.offsetWidth || window.innerWidth;
    height = section.offsetHeight || 620;
    canvas.width = width;
    canvas.height = height;
    puffs = [];
    for (let i = 0; i < 28; i++) {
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

  if (megaText && portrait) {
    gsap.to(megaText, {
      yPercent: -10,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1
      }
    });
    gsap.fromTo(
      portrait,
      { scale: 0.95, y: 24 },
      {
        scale: 1.05,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1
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
  // 1. Delegated Linear/Raycast-style radial spotlight on developer cards
  const spotSelector = '.fact-card, .focus-card, .current-card, .timeline-content, .tool-card, .github-profile-card, .github-stat-card';
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest(spotSelector);
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--spot-x', `${(e.clientX - rect.left).toFixed(1)}px`);
    card.style.setProperty('--spot-y', `${(e.clientY - rect.top).toFixed(1)}px`);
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
    { label: 'Go to Certifications', hint: '05', keywords: 'certifications nvidia ibm', run: () => scrollToSec('#certifications') },
    { label: 'Go to Selected Work (3D Showcase)', hint: '06', keywords: 'projects resusmart survibe aapda freshguard', run: () => scrollToSec('#projects') },
    { label: 'Go to GitHub Stats', hint: '07', keywords: 'github repos open source', run: () => scrollToSec('#github') },
    { label: 'Go to Contact', hint: '08', keywords: 'contact email hire message', run: () => scrollToSec('#contact') },
    { label: 'Toggle Projects View (3D Arc / Grid)', hint: 'UI', keywords: 'toggle grid 3d projects', run: () => document.getElementById('arc-mode-toggle')?.click() },
    { label: 'Copy Email (aniketsingh4500@gmail.com)', hint: 'COPY', keywords: 'copy email mail clipboard', run: copyEmail },
    { label: 'Download Resume PDF', hint: 'PDF', keywords: 'resume cv pdf download', run: () => {
      const a = document.createElement('a');
      a.href = './Resume/aniket (2).pdf';
      a.download = 'Aniket_Singh_Resume.pdf';
      a.click();
      showToast('Downloading Resume PDF...');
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
export function initSkillPhysicsPile() {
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
  let aimDeg = -10;
  let recoilX = 0;
  let recoilRot = 0;
  let flashAlpha = 0;
  let cachedMuzzle = { mx: 790, my: 98 };
  let rafId = null;
  let lastNow = performance.now();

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

  // Measure each pill naturally once while static
  const sizes = new Map();
  const measureBricks = () => {
    allBricks.forEach((b) => {
      const prevDisp = b.style.display;
      const prevTr = b.style.transform;
      b.style.display = 'inline-flex';
      b.style.transform = 'none';
      sizes.set(b, {
        bw: Math.max(88, b.offsetWidth || 128),
        bh: Math.max(38, b.offsetHeight || 44)
      });
      b.style.transform = prevTr;
      b.style.display = prevDisp;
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

  const syncDomFromPhysics = () => {
    const w = stage.clientWidth || 1000;
    const h = stage.clientHeight || 500;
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
      } else if (mode === 'aligning') {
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

    if (mode === 'aligned' && !sparks.length && !blastWaves.length && recoilX === 0 && flashAlpha === 0) {
      rafId = null; // 0% CPU idle once aligned
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('resize', () => {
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
      if (!hasFiredOnce) {
        spawnFiltered(currentFilter);
      } else {
        kickLoop();
      }
    },
    () => {
      isVisible = false;
      cancelFireQueue();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  );
}
