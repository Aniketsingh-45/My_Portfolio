// ═══════════════════════════════════════════════════════════════
// CINEMATIC PRELOADER — Video-Smooth 60FPS Particle & Fog Engine
// Tight bounding-box sampling + layered depth (backSmoke -> text -> portrait -> foreSmoke)
// High-contrast vibrant particle colors + warm rAF pre-roll
// ═══════════════════════════════════════════════════════════════

import gsap from 'gsap';
import { TIMINGS, PRELOADER_CONFIG } from './introTimeline.js';

const WAVE_LAYERS = [
  { amp1: 15, amp2: 7, freq1: 0.0020, freq2: 0.0044, speed: 0.32, rimColor: 'rgba(255, 255, 255, 0.07)' },
  { amp1: 21, amp2: 11, freq1: 0.0017, freq2: 0.0036, speed: 0.45, rimColor: 'rgba(255, 45, 85, 0.11)' },
  { amp1: 26, amp2: 14, freq1: 0.0013, freq2: 0.0028, speed: 0.56, rimColor: 'rgba(220, 210, 235, 0.08)' }
];

export class CinematicIntro {
  constructor(options = {}) {
    this.container = document.getElementById('preloader');
    this.canvas = document.getElementById('intro-canvas');
    this.fgCanvas = document.getElementById('intro-fg-canvas');
    this.stage = document.getElementById('intro-stage');
    this.portrait = document.getElementById('intro-portrait');
    this.portraitGlow = document.querySelector('.intro-portrait-glow');
    this.skipBtn = document.getElementById('intro-skip-btn');

    this.onBeforeExit = options.onBeforeExit || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.isExiting = false;
    this.isCompleted = false;

    if (!this.container || !this.canvas) return;

    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.fgCtx = this.fgCanvas ? this.fgCanvas.getContext('2d', { alpha: true }) : null;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.width > 900 ? 1.15 : 1.25);

    this.stars = [];
    this.particles = [];
    this.sparkleParticles = [];
    this.backSmokePuffs = [];
    this.foreSmokePuffs = [];
    this._fgDirty = false;
    this._lastSampleW = 0;
    this._lastSampleH = 0;
    this.pointer = { x: -9999, y: -9999, active: false };

    // Deterministic GSAP-driven progress uniforms
    this.assembleProgress = 0; // 0 (scattered) -> 1 (PORTFOLIO locked)
    this.morphProgress = 0;    // 0 (PORTFOLIO) -> 1 (ANIKET SINGH locked)
    this.particleAlpha = 0;
    this.waveTime = 0;
    this.lastFrameTime = 0;
    this.phase = 0;

    this.animId = null;
    this.timeline = null;
    this.timeouts = [];

    this.skyGradient = null;
    this.waveGradients = [];
    this.goldBuckets = null;
    this.nameBuckets = null;
    this.textContrastScrim = null;
    this.sparkleSprites = {};
    this.spriteSmokeLight = null;
    this.spriteSmokeDark = null;
    this.spriteSmokeDense = null;

    this._onResize = () => this.resize();
    this._onWheel = (e) => {
      if (!this.isCompleted && this.waveTime > 1.0 && Math.abs(e.deltaY) > 16) {
        this.exitPreloader();
      }
    };

    this.init();
  }

  fastExit() {
    if (this.container) {
      this.container.style.display = 'none';
      this.container.style.pointerEvents = 'none';
    }
    this.isCompleted = true;
    document.body.style.overflow = '';
    this.onBeforeExit();
    this.onComplete();
  }

  init() {
    document.body.style.overflow = 'hidden';

    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!isLocalhost && sessionStorage.getItem('portfolio_intro_seen') === 'true') {
      this.fastExit();
      return;
    }

    this.createSparkleSprites();
    this.resize();
    this.initStars();
    this.bindEvents();

    // Build crisp 280x280 smoke sprites across 3 calm rAF frames during HOLD_PORTFOLIO
    this.timeouts.push(setTimeout(() => {
      if (this.isCompleted) return;
      this.createSmokeSprites(() => {
        if (!this.isCompleted) this.initSmokePools();
      });
    }, 1020));

    this.timeouts.push(setTimeout(() => {
      if (!this.isCompleted && this.portrait && typeof this.portrait.decode === 'function') {
        this.portrait.decode().catch(() => {});
      }
    }, 1350));

    // Start rendering sky, stars, and waves immediately
    this.lastFrameTime = performance.now();
    this.startLoop();

    // Sample particles once Montserrat 900 is ready, then warm 2 rAF frames before timeline starts
    const launchSequence = () => {
      if (this.isCompleted || this.timeline) return;
      this.sampleParticles();
      requestAnimationFrame(() => {
        if (this.isCompleted || this.timeline) return;
        requestAnimationFrame(() => {
          if (this.isCompleted || this.timeline) return;
          this.playTimeline();
        });
      });
    };

    if (document.fonts && document.fonts.load) {
      Promise.race([
        document.fonts.load('900 96px "Montserrat"'),
        new Promise((resolve) => setTimeout(resolve, 250))
      ]).then(launchSequence).catch(launchSequence);
    } else {
      launchSequence();
    }

    window.addEventListener('resize', this._onResize, { passive: true });
  }

  createSparkleSprites() {
    const palette = {
      white: '#d4d8e2',
      warmWhite: '#e6d3a3',
      gold: '#f59e0b',
      champagne: '#d97706',
      crimson: '#be123c',
      deepRed: '#e11d48'
    };

    const size = 14;
    const half = size / 2;
    Object.entries(palette).forEach(([key, hex]) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const gCtx = c.getContext('2d');
      const grad = gCtx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, hex);
      grad.addColorStop(0.42, hex);
      grad.addColorStop(0.76, `${hex}55`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      gCtx.fillStyle = grad;
      gCtx.fillRect(0, 0, size, size);
      this.sparkleSprites[key] = c;
    });
  }

  createSmokeSprites(onDone = null) {
    const size = 280;

    const buildCloud = (lobes, stopsFn) => {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const c = off.getContext('2d');
      lobes.forEach((l) => {
        const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
        stopsFn(g, l.a);
        c.fillStyle = g;
        c.beginPath();
        c.arc(l.x, l.y, l.r, 0, Math.PI * 2);
        c.fill();
      });
      return off;
    };

    const steps = [
      () => {
        this.spriteSmokeLight = buildCloud(
          [
            { x: size * 0.50, y: size * 0.50, r: size * 0.44, a: 0.36 },
            { x: size * 0.36, y: size * 0.42, r: size * 0.35, a: 0.26 },
            { x: size * 0.64, y: size * 0.40, r: size * 0.36, a: 0.28 },
            { x: size * 0.42, y: size * 0.62, r: size * 0.34, a: 0.22 },
            { x: size * 0.58, y: size * 0.60, r: size * 0.35, a: 0.24 }
          ],
          (g, a) => {
            g.addColorStop(0, `rgba(225, 225, 238, ${a})`);
            g.addColorStop(0.42, `rgba(165, 165, 182, ${a * 0.6})`);
            g.addColorStop(0.76, `rgba(85, 80, 100, ${a * 0.18})`);
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          }
        );
      },
      () => {
        this.spriteSmokeDark = buildCloud(
          [
            { x: size * 0.50, y: size * 0.50, r: size * 0.45, a: 0.34 },
            { x: size * 0.40, y: size * 0.42, r: size * 0.35, a: 0.25 },
            { x: size * 0.60, y: size * 0.45, r: size * 0.36, a: 0.25 }
          ],
          (g, a) => {
            g.addColorStop(0, `rgba(120, 28, 50, ${a})`);
            g.addColorStop(0.45, `rgba(52, 14, 28, ${a * 0.55})`);
            g.addColorStop(0.80, `rgba(12, 6, 14, ${a * 0.16})`);
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          }
        );
      },
      () => {
        this.spriteSmokeDense = buildCloud(
          [{ x: size * 0.5, y: size * 0.5, r: size * 0.46, a: 0.38 }],
          (g, a) => {
            g.addColorStop(0, `rgba(225, 225, 238, ${a})`);
            g.addColorStop(0.40, `rgba(160, 160, 178, ${a * 0.52})`);
            g.addColorStop(0.74, `rgba(80, 75, 95, ${a * 0.20})`);
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          }
        );
      }
    ];

    if (!onDone) {
      steps.forEach((fn) => fn());
      return;
    }

    let idx = 0;
    const nextStep = () => {
      if (this.isCompleted) return;
      steps[idx++]();
      if (idx < steps.length) requestAnimationFrame(nextStep);
      else onDone();
    };
    requestAnimationFrame(nextStep);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.width > 900 ? 1.15 : 1.25);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(this.dpr, this.dpr);

    const grad = this.ctx.createRadialGradient(
      this.width * 0.5, this.height * 0.42, 60,
      this.width * 0.5, this.height * 0.50, Math.max(this.width, this.height) * 0.82
    );
    grad.addColorStop(0, '#14020c');
    grad.addColorStop(0.40, '#050008');
    grad.addColorStop(1, '#020004');
    this.skyGradient = grad;

    // Subtle dark vignette behind the text band (y = 0.44h) so typography stays ultra-contrasty over smoke
    const textCenterY = this.height * 0.44;
    const scrim = this.ctx.createLinearGradient(0, textCenterY - 95, 0, textCenterY + 95);
    scrim.addColorStop(0, 'rgba(5, 0, 8, 0)');
    scrim.addColorStop(0.5, 'rgba(5, 0, 8, 0.58)');
    scrim.addColorStop(1, 'rgba(5, 0, 8, 0)');
    this.textContrastScrim = scrim;

    // Cache horizon wave gradients on resize (eliminates 3 gradient allocations per frame)
    const h = this.height;
    const waveDefs = [
      { baseY: h * 0.58, amp1: 15, fillTop: 'rgba(20, 4, 16, 0.85)', fillBot: 'rgba(6, 0, 10, 0.96)' },
      { baseY: h * 0.70, amp1: 21, fillTop: 'rgba(18, 2, 14, 0.90)', fillBot: 'rgba(5, 0, 8, 0.98)' },
      { baseY: h * 0.82, amp1: 26, fillTop: 'rgba(10, 1, 10, 0.94)', fillBot: 'rgba(3, 0, 5, 1)' }
    ];
    this.waveGradients = waveDefs.map((wDef) => {
      const g = this.ctx.createLinearGradient(0, wDef.baseY - wDef.amp1, 0, h);
      g.addColorStop(0, wDef.fillTop);
      g.addColorStop(1, wDef.fillBot);
      return g;
    });

    if (this.fgCanvas && this.fgCtx) {
      this.fgCanvas.width = Math.floor(this.width * this.dpr);
      this.fgCanvas.height = Math.floor(this.height * this.dpr);
      this.fgCanvas.style.width = `${this.width}px`;
      this.fgCanvas.style.height = `${this.height}px`;
      this.fgCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.fgCtx.scale(this.dpr, this.dpr);
    }

    if (
      this.particles.length > 0 &&
      (Math.abs(this.width - this._lastSampleW) >= 4 || Math.abs(this.height - this._lastSampleH) >= 24)
    ) {
      this.sampleParticles(true);
    }
  }

  initStars() {
    const count = Math.min(200, Math.floor((this.width * this.height) / 6500));
    this.stars = [];
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.height * 0.60),
        size: Math.random() * 1.4 + 0.6,
        baseAlpha: Math.random() * 0.55 + 0.35,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 2.5 + 1.2,
        color: Math.random() > 0.82 ? '#ffd782' : '#ffffff'
      });
    }
  }

  initSmokePools() {
    const w = this.width;
    const h = this.height;
    const isMobile = w < 768;

    this.backSmokePuffs = [];
    const backCount = isMobile ? 11 : 16;
    for (let i = 0; i < backCount; i++) {
      this.backSmokePuffs.push(this.createPuff(w, h, false));
    }

    this.foreSmokePuffs = [];
    const foreCount = isMobile ? 7 : 10;
    for (let i = 0; i < foreCount; i++) {
      this.foreSmokePuffs.push(this.createPuff(w, h, true));
    }
  }

  createPuff(w, h, isForeground = false) {
    const type = Math.random();
    const spriteType = type > 0.45 ? 'light' : (type > 0.20 ? 'dense' : 'dark');
    // Foreground fog hugs bottom shoulders & lower chest so ANIKET SINGH stays crystal clear
    const spawnY = isForeground
      ? h * (0.76 + Math.random() * 0.22)
      : h * (0.64 + Math.random() * 0.28);

    return {
      x: w * 0.5 + (Math.random() - 0.5) * (w * (isForeground ? 0.90 : 0.75)),
      y: spawnY,
      vy: isForeground ? -(Math.random() * 90 + 50) : -(Math.random() * 130 + 75),
      vx: (Math.random() - 0.5) * 85,
      radius: Math.random() * 100 + 90,
      maxRadius: Math.random() * 320 + 230,
      growthRate: Math.random() * 95 + 65,
      alpha: 0,
      maxAlpha: isForeground ? (Math.random() * 0.34 + 0.22) : (Math.random() * 0.34 + 0.20),
      spriteType,
      active: false,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.45,
      isForeground
    };
  }

  recyclePuff(puff, w, h) {
    puff.y = puff.isForeground ? h * (0.78 + Math.random() * 0.20) : h * (0.68 + Math.random() * 0.24);
    puff.x = w * 0.5 + (Math.random() - 0.5) * (w * (puff.isForeground ? 0.90 : 0.75));
    puff.radius = Math.random() * 100 + 90;
    puff.alpha = 0;
    puff.vy = puff.isForeground ? -(Math.random() * 90 + 50) : -(Math.random() * 130 + 75);
    puff.vx = (Math.random() - 0.5) * 85;
    puff.angle = Math.random() * Math.PI * 2;
  }

  // Tight bounding-box offscreen text sampling at full 1:1 resolution
  sampleText(text, fontSize, isPortfolio = false) {
    const w = this.width;
    const isCompact = w < 480;
    const isMobile = w < 768;

    const off = document.createElement('canvas');
    const offCtx = off.getContext('2d');

    let fittedSize = Math.min(fontSize, Math.max(24, this.height * 0.18));
    let spacing = isCompact
      ? (isPortfolio ? 4 : 2.5)
      : isMobile
        ? (isPortfolio ? 8 : 5)
        : (isPortfolio ? 16 : 11);

    const applyFont = () => {
      offCtx.font = `900 ${fittedSize}px "Montserrat", "Arial Black", sans-serif`;
      try {
        offCtx.letterSpacing = `${spacing.toFixed(1)}px`;
      } catch (e) {}
    };

    // Only shrink if text would exceed 90% width (keeps desktop untouched, prevents mobile clipping)
    const maxW = Math.max(180, w * 0.90);
    for (let pass = 0; pass < 3; pass++) {
      applyFont();
      const measured = offCtx.measureText(text).width;
      if (measured <= maxW || measured <= 0) break;
      const ratio = (maxW / measured) * 0.98;
      fittedSize = Math.max(18, fittedSize * ratio);
      spacing *= ratio;
    }

    const bandHeight = Math.ceil(fittedSize * 1.9);
    const centerY = this.height * 0.44;
    const topY = Math.round(centerY - bandHeight / 2);

    off.width = w;
    off.height = bandHeight;

    applyFont();
    offCtx.fillStyle = '#ffffff';
    offCtx.textAlign = 'center';
    offCtx.textBaseline = 'middle';
    offCtx.fillText(text, w / 2, bandHeight / 2);

    const imgData = offCtx.getImageData(0, 0, w, bandHeight).data;
    const coords = [];
    // Crisp, bold sampling step so letterforms stay sharp and high-contrast
    const step = isCompact ? 2.2 : isMobile ? 2.7 : 2.9;

    let splitX = w / 2;
    if (!isPortfolio) {
      const aniketWidth = offCtx.measureText('ANIKET').width;
      const totalWidth = offCtx.measureText('ANIKET SINGH').width;
      const startX = (w - totalWidth) / 2;
      splitX = startX + aniketWidth + (fittedSize * 0.15);
    }

    // Crisp edge precision while preserving starry particle texture
    const jitter = 0.85;
    for (let y = 0; y < bandHeight; y += step) {
      for (let x = 0; x < w; x += step) {
        const idx = (Math.floor(y) * w + Math.floor(x)) * 4;
        if (imgData[idx + 3] > 105) {
          const isSurname = !isPortfolio && x >= splitX;
          coords.push({
            x: x + (Math.random() - 0.5) * jitter,
            y: topY + y + (Math.random() - 0.5) * jitter,
            isSurname
          });
        }
      }
    }

    coords.sort((a, b) => a.x - b.x);
    return coords;
  }

  sampleParticles(resizeOnly = false) {
    this._lastSampleW = this.width;
    this._lastSampleH = this.height;
    const isCompact = this.width < 480;
    const isMobile = this.width < 768;
    const fontPortfolio = isMobile ? Math.min(this.width * 0.16, 72) : Math.min(this.width * 0.10, 114);
    const fontName = isMobile ? Math.min(this.width * 0.14, 58) : Math.min(this.width * 0.086, 96);

    const portfolioPts = this.sampleText('PORTFOLIO', fontPortfolio, true);
    const namePts = this.sampleText(PRELOADER_CONFIG.name, fontName, false);
    const total = Math.max(portfolioPts.length, namePts.length, 950);

    // Deeper, richer high-contrast palettes for both PORTFOLIO and ANIKET SINGH
    const goldPalette = [
      { key: 'warmWhite', hex: '#f3d999' },
      { key: 'gold', hex: '#f5b700' },
      { key: 'gold', hex: '#e09f00' },
      { key: 'champagne', hex: '#c87d04' }
    ];
    const nameWhitePalette = [
      { key: 'white', hex: '#e2e8f0' },
      { key: 'white', hex: '#cbd5e1' },
      { key: 'warmWhite', hex: '#dfd1ad' },
      { key: 'gold', hex: '#d99b16' }
    ];
    const nameCrimsonPalette = [
      { key: 'deepRed', hex: '#e11d48' },
      { key: 'crimson', hex: '#be123c' },
      { key: 'crimson', hex: '#9f1239' },
      { key: 'deepRed', hex: '#d6284d' }
    ];

    const buildBuckets = (colorField) => {
      const map = new Map();
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const col = p[colorField];
        if (!map.has(col)) map.set(col, []);
        map.get(col).push(p);
      }
      return Array.from(map.entries());
    };

    if (resizeOnly && this.particles.length > 0) {
      this.particles.forEach((p, i) => {
        const p1 = portfolioPts[i % portfolioPts.length] || { x: this.width / 2, y: this.height * 0.44 };
        const p2 = namePts[i % namePts.length] || { x: this.width / 2, y: this.height * 0.44, isSurname: false };
        p.pX = p1.x; p.pY = p1.y;
        p.nX = p2.x; p.nY = p2.y;
        p.isSurname = p2.isSurname || false;
        const nc = p.isSurname
          ? nameCrimsonPalette[i % nameCrimsonPalette.length]
          : nameWhitePalette[i % nameWhitePalette.length];
        p.nameColor = nc.hex;
        p.nameKey = nc.key;
      });
      this.nameBuckets = buildBuckets('nameColor');
      return;
    }

    this.particles = [];
    const cx = this.width / 2;
    const cy = this.height * 0.44;

    for (let i = 0; i < total; i++) {
      const p1 = portfolioPts[i % portfolioPts.length] || { x: cx, y: cy };
      const p2 = namePts[i % namePts.length] || { x: cx, y: cy, isSurname: false };

      // Tighter organic scatter radius (45-145px) for instant, silky assembly without erratic leaps
      const angle = Math.random() * Math.PI * 2;
      const radius = 45 + Math.random() * 105;
      const startX = p1.x + Math.cos(angle) * radius;
      const startY = p1.y + Math.sin(angle) * radius * 0.65;

      const arcAngle = Math.random() * Math.PI * 2;
      const arcDist = 28 + Math.random() * 75;

      const gc = goldPalette[Math.floor(Math.random() * goldPalette.length)];
      const nc = p2.isSurname
        ? nameCrimsonPalette[Math.floor(Math.random() * nameCrimsonPalette.length)]
        : nameWhitePalette[Math.floor(Math.random() * nameWhitePalette.length)];

      const hasSparkleHalo = (i % 7 === 0);

      this.particles.push({
        sX: startX,
        sY: startY,
        swirlDir: (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.45),
        pX: p1.x,
        pY: p1.y,
        nX: p2.x,
        nY: p2.y,
        arcX: Math.cos(arcAngle) * arcDist,
        arcY: Math.sin(arcAngle) * arcDist * 0.65 - 12,
        isSurname: p2.isSurname || false,
        goldColor: gc.hex,
        goldKey: gc.key,
        nameColor: nc.hex,
        nameKey: nc.key,
        dotSize: isCompact ? (Math.random() * 0.55 + 1.85) : (Math.random() * 0.75 + 2.55),
        haloSize: isCompact ? (Math.random() * 2 + 4.8) : (Math.random() * 3 + 6),
        hasSparkleHalo,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: Math.random() * 4.0 + 2.5,
        driftPhase: Math.random() * Math.PI * 2,
        driftFreq: Math.random() * 1.4 + 0.9,
        driftAmp: Math.random() * 0.65 + 0.35,
        cx: 0,
        cy: 0
      });
    }

    this.goldBuckets = buildBuckets('goldColor');
    this.nameBuckets = buildBuckets('nameColor');
    this.sparkleParticles = this.particles.filter((p) => p.hasSparkleHalo);
  }

  playTimeline() {
    const tl = gsap.timeline();
    this.timeline = tl;

    // 0.00 - 0.18s: Quick crisp fade-in
    tl.to(this, {
      particleAlpha: 0.98,
      duration: TIMINGS.FADE_IN_END,
      ease: 'power2.out',
      onStart: () => { this.phase = 0; }
    }, TIMINGS.FADE_IN_START);

    // 0.15 - 0.95s: Silky spiral assembly into bold "PORTFOLIO"
    tl.to(this, {
      assembleProgress: 1.0,
      duration: TIMINGS.ASSEMBLE_PORTFOLIO_END - TIMINGS.ASSEMBLE_PORTFOLIO_START,
      ease: 'power3.out',
      onStart: () => { this.phase = 1; }
    }, TIMINGS.ASSEMBLE_PORTFOLIO_START);

    // 1.95 - 2.65s: Smooth curved morph into high-contrast "ANIKET SINGH"
    tl.to(this, {
      morphProgress: 1.0,
      duration: TIMINGS.MORPH_NAME_END - TIMINGS.MORPH_NAME_START,
      ease: 'power2.inOut',
      onStart: () => { this.phase = 2; }
    }, TIMINGS.MORPH_NAME_START);

    // 2.35 - 5.20s: Stage smoke gently begins rising from horizon behind ANIKET SINGH
    tl.to({}, {
      duration: TIMINGS.SMOKE_BURST_END - TIMINGS.SMOKE_BURST_START,
      onStart: () => {
        this.phase = 4;
        this.backSmokePuffs.forEach((puff, idx) => {
          this.timeouts.push(setTimeout(() => { puff.active = true; }, idx * 24));
        });
        this.foreSmokePuffs.forEach((puff, idx) => {
          this.timeouts.push(setTimeout(() => { puff.active = true; }, idx * 28));
        });
      }
    }, TIMINGS.SMOKE_BURST_START);

    // 3.65 - 4.55s: After brief clean pause on "ANIKET SINGH", portrait (me.png) smoothly emerges
    tl.to({}, {
      duration: TIMINGS.PORTRAIT_EMERGE_END - TIMINGS.PORTRAIT_EMERGE_START,
      onStart: () => {
        this.phase = 5;
        if (this.stage && this.portrait) {
          this.stage.style.display = 'flex';
          gsap.fromTo(this.portrait, {
            opacity: 0,
            scale: 0.94
          }, {
            opacity: 1,
            scale: 1.02,
            duration: 0.85,
            ease: 'power2.out'
          });

          if (this.portraitGlow) {
            gsap.fromTo(this.portraitGlow, {
              opacity: 0,
              scale: 0.8
            }, {
              opacity: 0.88,
              scale: 1.18,
              duration: 0.95,
              ease: 'power2.out'
            });
          }
        }
      }
    }, TIMINGS.PORTRAIT_EMERGE_START);

    // 5.35s: Smooth exit dissolve into ready main page
    tl.call(() => {
      this.exitPreloader();
    }, null, TIMINGS.EXIT_START);
  }

  bindEvents() {
    if (this.skipBtn) {
      this.timeouts.push(setTimeout(() => {
        if (!this.isCompleted) {
          this.skipBtn.style.opacity = '1';
          this.skipBtn.style.pointerEvents = 'auto';
        }
      }, 750));

      this.skipBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.exitPreloader();
      });
    }

    this._onKeyDown = this._onKeyDown || ((e) => {
      if ((e.code === 'Escape' || e.code === 'Space') && !this.isCompleted) {
        e.preventDefault();
        this.exitPreloader();
      }
    });
    this._onPointerMove = (e) => {
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      this.pointer.active = true;
    };
    this._onPointerLeave = () => {
      this.pointer.active = false;
    };
    this.canvas.addEventListener('pointermove', this._onPointerMove, { passive: true });
    this.canvas.addEventListener('pointerleave', this._onPointerLeave, { passive: true });

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('wheel', this._onWheel, { passive: true });
  }

  exitPreloader() {
    if (this.isExiting || this.isCompleted) return;
    this.isExiting = true;

    this.timeouts.forEach(clearTimeout);
    this.timeouts = [];
    if (this.timeline) this.timeline.kill();

    this.canvas?.removeEventListener('pointermove', this._onPointerMove);
    this.canvas?.removeEventListener('pointerleave', this._onPointerLeave);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('wheel', this._onWheel);

    if (this.container) {
      this.container.style.pointerEvents = 'none';
    }
    window.__syncTargetCursor?.();

    sessionStorage.setItem('portfolio_intro_seen', 'true');

    this.onBeforeExit();
    document.body.style.overflow = '';

    // Let particle stardust & horizon keep breathing while container dissolves cleanly
    gsap.to(this, { particleAlpha: 0, duration: 0.35, ease: 'power2.out' });
    gsap.to(this.container, {
      opacity: 0,
      duration: 0.45,
      ease: 'power2.inOut',
      onComplete: () => {
        this.isCompleted = true;
        if (this.animId) cancelAnimationFrame(this.animId);
        if (this.container) this.container.style.display = 'none';
        // Release intro GPU canvas buffers & particle pools once hidden
        if (this.canvas) { this.canvas.width = 0; this.canvas.height = 0; }
        if (this.fgCanvas) { this.fgCanvas.width = 0; this.fgCanvas.height = 0; }
        this.particles = [];
        this.sparkleParticles = [];
        this.backSmokePuffs = [];
        this.foreSmokePuffs = [];
        this.goldBuckets = null;
        this.nameBuckets = null;
        window.__syncTargetCursor?.();
        this.onComplete();
      }
    });
  }

  startLoop() {
    const render = (now) => {
      if (this.isCompleted) return;

      const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05) || 0.016;
      this.lastFrameTime = now;
      this.waveTime += dt;

      const w = this.width;
      const h = this.height;

      // 1. Sky background
      this.ctx.fillStyle = this.skyGradient || '#06000a';
      this.ctx.fillRect(0, 0, w, h);

      // 2. Stars
      this.renderStars(this.waveTime);

      // 3. Horizon waves
      this.renderHorizonWaves();

      // 4. Back stage smoke BEHIND particle text (never washes out letters!)
      this.renderSmokeLayer(this.ctx, this.backSmokePuffs, false, dt);

      // 5. Subtle contrast scrim behind text line when smoke is active
      if (this.phase >= 4 && this.textContrastScrim) {
        const textCenterY = h * 0.44;
        this.ctx.fillStyle = this.textContrastScrim;
        this.ctx.fillRect(0, textCenterY - 95, w, 190);
      }

      // 6. Crisp high-contrast particle typography ABOVE back smoke
      this.renderParticles(this.waveTime);

      // 7. Foreground rolling mist across lower portrait/shoulders
      this.renderSmokeLayer(this.fgCtx, this.foreSmokePuffs, true, dt);

      this.animId = requestAnimationFrame(render);
    };
    this.animId = requestAnimationFrame(render);
  }

  renderStars(timeSec) {
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const twinkle = 0.65 + 0.35 * Math.sin(timeSec * s.speed + s.phase);
      this.ctx.globalAlpha = s.baseAlpha * twinkle;
      this.ctx.fillStyle = s.color;
      this.ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    this.ctx.globalAlpha = 1.0;
  }

  renderHorizonWaves() {
    const w = this.width;
    const h = this.height;
    const t = this.waveTime;
    const baseHeights = [h * 0.58, h * 0.70, h * 0.82];
    const step = 28;

    for (let idx = 0; idx < WAVE_LAYERS.length; idx++) {
      const layer = WAVE_LAYERS[idx];
      const baseY = baseHeights[idx];

      this.ctx.fillStyle = (this.waveGradients && this.waveGradients[idx]) || '#050008';

      this.ctx.beginPath();
      this.ctx.moveTo(0, h);
      for (let x = 0; x <= w + step; x += step) {
        const y = baseY +
          Math.sin(x * layer.freq1 + t * layer.speed + idx * 1.6) * layer.amp1 +
          Math.sin(x * layer.freq2 - t * layer.speed * 0.7) * layer.amp2;
        this.ctx.lineTo(x, y);
      }
      this.ctx.lineTo(w, h);
      this.ctx.closePath();
      this.ctx.fill();

      this.ctx.strokeStyle = layer.rimColor;
      this.ctx.lineWidth = 1.1;
      this.ctx.beginPath();
      for (let x = 0; x <= w + step; x += step) {
        const y = baseY +
          Math.sin(x * layer.freq1 + t * layer.speed + idx * 1.6) * layer.amp1 +
          Math.sin(x * layer.freq2 - t * layer.speed * 0.7) * layer.amp2;
        if (x === 0) this.ctx.moveTo(0, y);
        else this.ctx.lineTo(x, y);
      }
      this.ctx.stroke();
    }
  }

  getSmokeSprite(type) {
    if (type === 'dark') return this.spriteSmokeDark;
    if (type === 'dense') return this.spriteSmokeDense;
    return this.spriteSmokeLight;
  }

  renderSmokeLayer(targetCtx, puffs, isForeground, dt) {
    if (!targetCtx || this.phase < 4) {
      if (isForeground && targetCtx && this._fgDirty) {
        targetCtx.clearRect(0, 0, this.width, this.height);
        this._fgDirty = false;
      }
      return;
    }

    if (isForeground) {
      targetCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      targetCtx.clearRect(0, 0, this.width, this.height);
      this._fgDirty = true;
    }

    targetCtx.globalCompositeOperation = 'screen';

    const w = this.width;
    const h = this.height;
    const dpr = this.dpr;

    for (let i = 0; i < puffs.length; i++) {
      const puff = puffs[i];
      if (!puff.active) continue;

      puff.y += puff.vy * dt;
      puff.x += puff.vx * dt;
      puff.angle += puff.spin * dt;
      puff.radius += puff.growthRate * dt;

      if (puff.radius < puff.maxRadius * 0.55) {
        puff.alpha = Math.min(puff.maxAlpha, puff.alpha + 1.8 * dt);
      } else {
        puff.alpha = Math.max(0, puff.alpha - 0.25 * dt);
        if (puff.alpha <= 0.01 && this.phase >= 4 && this.phase < 6) {
          this.recyclePuff(puff, w, h);
        }
      }

      if (puff.alpha > 0.015) {
        const sprite = this.getSmokeSprite(puff.spriteType);
        if (sprite) {
          const c = Math.cos(puff.angle) * dpr;
          const s = Math.sin(puff.angle) * dpr;
          targetCtx.globalAlpha = puff.alpha;
          targetCtx.setTransform(c, s, -s, c, puff.x * dpr, puff.y * dpr);
          targetCtx.drawImage(sprite, -puff.radius, -puff.radius, puff.radius * 2, puff.radius * 2);
        }
      }
    }

    targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    targetCtx.globalAlpha = 1.0;
    targetCtx.globalCompositeOperation = 'source-over';
  }

  renderParticles(timeSec) {
    if (this.particleAlpha <= 0 || this.particles.length === 0) return;

    const aProg = this.assembleProgress;
    const mProg = this.morphProgress;
    const swirlAmt = (1 - aProg) * 0.55;
    const scatterArc = Math.sin(mProg * Math.PI);
    const cosS = Math.cos(swirlAmt);
    const sinS = Math.sin(swirlAmt);
    const isMorphColorSwitched = mProg > 0.35;

    this.ctx.globalAlpha = this.particleAlpha;

    const count = this.particles.length;
    const hasPointer = this.pointer.active;
    const px = this.pointer.x;
    const py = this.pointer.y;
    const repelRadius = 92;
    const repelRadiusSq = repelRadius * repelRadius;

    for (let i = 0; i < count; i++) {
      const p = this.particles[i];

      let x1, y1;
      if (aProg >= 0.999) {
        x1 = p.pX;
        y1 = p.pY;
      } else {
        const dx = p.sX - p.pX;
        const dy = p.sY - p.pY;
        const rx = dx * cosS - dy * sinS * p.swirlDir;
        const ry = dx * sinS * p.swirlDir + dy * cosS;
        x1 = p.pX + rx * (1 - aProg);
        y1 = p.pY + ry * (1 - aProg);
      }

      let x, y;
      if (mProg <= 0.001) {
        x = x1;
        y = y1;
      } else if (mProg >= 0.999) {
        x = p.nX;
        y = p.nY;
      } else {
        x = x1 + (p.nX - x1) * mProg + p.arcX * scatterArc;
        y = y1 + (p.nY - y1) * mProg + p.arcY * scatterArc;
      }

      const driftScale = aProg > 0.7 ? p.driftAmp * 0.85 : 0;
      if (driftScale > 0) {
        const phase = timeSec * p.driftFreq + p.driftPhase;
        x += Math.cos(phase) * driftScale;
        y += Math.sin(phase * 1.18) * driftScale;
      }

      if (hasPointer) {
        const dx = x - px;
        const dy = y - py;
        const distSq = dx * dx + dy * dy;
        if (distSq > 0.01 && distSq < repelRadiusSq) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / repelRadius) * 26;
          x += (dx / dist) * force;
          y += (dy / dist) * force;
        }
      }

      p.cx = x;
      p.cy = y;
    }

    // Batch draw by color bucket cleanly
    const buckets = isMorphColorSwitched ? this.nameBuckets : this.goldBuckets;
    if (buckets) {
      for (let b = 0; b < buckets.length; b++) {
        const [color, list] = buckets[b];
        this.ctx.fillStyle = color;
        for (let j = 0; j < list.length; j++) {
          const p = list[j];
          const d = p.dotSize;
          this.ctx.fillRect(p.cx - d * 0.5, p.cy - d * 0.5, d, d);
        }
      }
    }

    const sparkles = this.sparkleParticles;
    for (let i = 0; i < sparkles.length; i++) {
      const p = sparkles[i];
      const shimmer = 0.60 + 0.40 * Math.sin(timeSec * p.twinkleSpeed + p.twinklePhase);
      this.ctx.globalAlpha = shimmer * this.particleAlpha;
      const key = isMorphColorSwitched ? p.nameKey : p.goldKey;
      const hs = p.haloSize;
      this.ctx.drawImage(this.sparkleSprites[key], p.cx - hs * 0.5, p.cy - hs * 0.5, hs, hs);
    }

    this.ctx.globalAlpha = 1.0;
  }
}
