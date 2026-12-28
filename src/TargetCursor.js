import gsap from 'gsap';
import './TargetCursor.css';

const getContainingBlock = element => {
  let node = element?.parentElement;
  while (node && node !== document.documentElement) {
    const style = getComputedStyle(node);
    if (
      style.transform !== 'none' ||
      style.perspective !== 'none' ||
      style.filter !== 'none' ||
      style.willChange.includes('transform') ||
      style.willChange.includes('perspective') ||
      style.willChange.includes('filter') ||
      /paint|layout|strict|content/.test(style.contain)
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
};

const getContainingBlockOffset = block => {
  if (!block) return { x: 0, y: 0 };
  const rect = block.getBoundingClientRect();
  return { x: rect.left + block.clientLeft, y: rect.top + block.clientTop };
};

export default class TargetCursor {
  constructor(options = {}) {
    this.targetSelector = options.targetSelector || 'a, button, .cursor-target';
    this.spinDuration = options.spinDuration || 3;
    this.hideDefaultCursor = options.hideDefaultCursor !== false;
    this.hoverDuration = options.hoverDuration || 0.2;
    this.cursorColor = options.cursorColor || '#00ffff';
    this.cursorColorOnTarget = options.cursorColorOnTarget || '#ff2d55';

    this.constants = { borderWidth: 3, cornerSize: 12 };

    this.isMobile = this.checkMobile();
    if (this.isMobile) return;

    this.isActive = false;
    this.hasMoved = false;
    this.activeStrength = { current: 0 };
    this.targetCornerPositions = null;
    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;
    this.cachedOffset = { x: 0, y: 0 };
    this.cornerPos = [
      { x: -18, y: -18 },
      { x: 6, y: -18 },
      { x: 6, y: 6 },
      { x: -18, y: 6 }
    ];

    this.createElements();
    this.init();
  }

  checkMobile() {
    if (typeof window === 'undefined') return false;
    const hasTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isCoarsePointer = window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false;
    const isSmallScreen = window.innerWidth <= 900;
    const userAgent = navigator.userAgent || navigator.vendor || window.opera;
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    const isMobileUserAgent = mobileRegex.test(userAgent.toLowerCase());
    return isCoarsePointer || (hasTouchScreen && isSmallScreen) || isMobileUserAgent;
  }

  createElements() {
    this.wrapper = document.createElement('div');
    this.wrapper.className = 'target-cursor-wrapper';

    this.dot = document.createElement('div');
    this.dot.className = 'target-cursor-dot';
    this.dot.style.backgroundColor = this.cursorColor;

    this.corners = [];
    ['tl', 'tr', 'br', 'bl'].forEach(pos => {
      const corner = document.createElement('div');
      corner.className = `target-cursor-corner corner-${pos}`;
      corner.style.borderColor = this.cursorColor;
      this.corners.push(corner);
      this.wrapper.appendChild(corner);
    });

    this.wrapper.appendChild(this.dot);
    document.body.appendChild(this.wrapper);
  }

  isPreloaderActive() {
    const preloader = document.getElementById('preloader');
    return Boolean(preloader && preloader.style.display !== 'none' && preloader.style.pointerEvents !== 'none');
  }

  syncReadyState() {
    if (!this.wrapper) return;
    if (this.isPreloaderActive()) {
      this.wrapper.style.opacity = '0';
      if (this.hideDefaultCursor && document.body.style.cursor === 'none') {
        document.body.style.cursor = this.originalCursor || '';
      }
      return;
    }

    if (this.hideDefaultCursor && document.body.style.cursor !== 'none') {
      document.body.style.cursor = 'none';
    }

    const { x: offsetX, y: offsetY } = this.cachedOffset || { x: 0, y: 0 };
    if (this.quickX && this.quickY) {
      this.quickX(this.mouseX - offsetX);
      this.quickY(this.mouseY - offsetY);
    }
    this.hasMoved = true;
    this.wrapper.style.opacity = '1';
  }

  moveCursor(x, y) {
    if (!this.wrapper) return;
    this.mouseX = x;
    this.mouseY = y;

    if (this.isPreloaderActive()) {
      this.wrapper.style.opacity = '0';
      return;
    }

    if (this.hideDefaultCursor && document.body.style.cursor !== 'none') {
      document.body.style.cursor = 'none';
    }

    if (!this.hasMoved) {
      this.hasMoved = true;
      this.wrapper.style.opacity = '1';
    } else if (this.wrapper.style.opacity === '0') {
      this.wrapper.style.opacity = '1';
    }

    const { x: offsetX, y: offsetY } = this.cachedOffset || { x: 0, y: 0 };

    // Instant zero-lag tracking via GSAP quickSetter (no object allocation, preserves scale/rotation)
    if (this.quickX && this.quickY) {
      this.quickX(x - offsetX);
      this.quickY(y - offsetY);
    } else {
      gsap.set(this.wrapper, { x: x - offsetX, y: y - offsetY });
    }

    // Active target boundary check using cached rect (refreshed on scroll/enter)
    if (this.activeTarget && this.activeTargetRect) {
      const rect = this.activeTargetRect;
      const margin = 8;
      if (
        x < rect.left - margin ||
        x > rect.right + margin ||
        y < rect.top - margin ||
        y > rect.bottom + margin
      ) {
        if (this.currentLeaveHandler) {
          this.currentLeaveHandler();
        }
      }
    }
  }

  updateCornerPositions(rect, offsetX, offsetY) {
    const { borderWidth, cornerSize } = this.constants;
    this.targetCornerPositions = [
      { x: rect.left - borderWidth - offsetX, y: rect.top - borderWidth - offsetY },
      { x: rect.right + borderWidth - cornerSize - offsetX, y: rect.top - borderWidth - offsetY },
      { x: rect.right + borderWidth - cornerSize - offsetX, y: rect.bottom + borderWidth - cornerSize - offsetY },
      { x: rect.left - borderWidth - offsetX, y: rect.bottom + borderWidth - cornerSize - offsetY }
    ];
  }

  init() {
    this.originalCursor = document.body.style.cursor;
    if (this.hideDefaultCursor && !this.isPreloaderActive()) {
      document.body.style.cursor = 'none';
    }
    window.__syncTargetCursor = () => this.syncReadyState();

    this.containingBlock = getContainingBlock(this.wrapper);
    this.cachedOffset = getContainingBlockOffset(this.containingBlock);
    const getOffset = () => this.cachedOffset;

    this.activeTarget = null;
    this.currentLeaveHandler = null;
    this.resumeTimeout = null;

    const initialOffset = getOffset();
    gsap.set(this.wrapper, {
      xPercent: -50,
      yPercent: -50,
      x: this.mouseX - initialOffset.x,
      y: this.mouseY - initialOffset.y
    });
    this.quickX = gsap.quickSetter(this.wrapper, 'x', 'px');
    this.quickY = gsap.quickSetter(this.wrapper, 'y', 'px');
    this.cornerSetters = this.corners.map(c => ({
      x: gsap.quickSetter(c, 'x', 'px'),
      y: gsap.quickSetter(c, 'y', 'px')
    }));
    this.activeTargetRect = null;

    this.startSpin();

    // 60fps corner position update when hovering over target (numeric state, 0 getProperty reads)
    this.tickerFn = () => {
      if (!this.targetCornerPositions || !this.wrapper || !this.corners.length) return;
      const strength = this.activeStrength.current;
      if (strength === 0) return;

      const cursorX = this.mouseX - this.cachedOffset.x;
      const cursorY = this.mouseY - this.cachedOffset.y;

      for (let i = 0; i < this.corners.length; i++) {
        const cur = this.cornerPos[i];
        const targetX = this.targetCornerPositions[i].x - cursorX;
        const targetY = this.targetCornerPositions[i].y - cursorY;
        const dx = targetX - cur.x;
        const dy = targetY - cur.y;
        if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) continue;

        cur.x += dx * strength;
        cur.y += dy * strength;

        this.cornerSetters[i].x(cur.x);
        this.cornerSetters[i].y(cur.y);
      }
    };

    this.moveHandler = e => this.moveCursor(e.clientX, e.clientY);
    window.addEventListener('mousemove', this.moveHandler, { passive: true });

    this.scrollHandler = () => {
      if (!this.activeTarget || !this.wrapper) return;
      const { x: offsetX, y: offsetY } = getOffset();
      const rect = this.activeTarget.getBoundingClientRect();
      this.activeTargetRect = rect;
      const isStillOver =
        this.mouseX >= rect.left && this.mouseX <= rect.right &&
        this.mouseY >= rect.top && this.mouseY <= rect.bottom;
      if (!isStillOver && this.currentLeaveHandler) {
        this.currentLeaveHandler();
      } else if (isStillOver) {
        this.updateCornerPositions(rect, offsetX, offsetY);
      }
    };
    window.addEventListener('scroll', this.scrollHandler, { passive: true });

    this.mouseDownHandler = () => {
      if (!this.wrapper) return;
      gsap.to(this.wrapper, { scale: 0.85, duration: 0.12, ease: 'power2.out' });
      if (this.dot) gsap.to(this.dot, { scale: 0.7, duration: 0.12 });
    };

    this.mouseUpHandler = () => {
      if (!this.wrapper) return;
      gsap.to(this.wrapper, { scale: 1, duration: 0.2, ease: 'back.out(2)' });
      if (this.dot) gsap.to(this.dot, { scale: 1, duration: 0.2 });
    };

    window.addEventListener('mousedown', this.mouseDownHandler);
    window.addEventListener('mouseup', this.mouseUpHandler);

    this.enterHandler = e => {
      let current = e.target;
      let target = null;
      while (current && current !== document.body) {
        if (current.matches && current.matches(this.targetSelector)) {
          target = current;
          break;
        }
        current = current.parentElement;
      }

      if (!target || !this.wrapper || !this.corners.length) return;
      if (this.activeTarget === target) return;
      if (this.activeTarget) this.cleanupTarget(this.activeTarget);

      this.activeTarget = target;
      this.corners.forEach(corner => gsap.killTweensOf(corner, 'x,y'));

      if (this.spinTl) this.spinTl.pause();
      gsap.to(this.wrapper, { rotation: 0, duration: 0.15, ease: 'power2.out' });

      if (this.cursorColorOnTarget) {
        gsap.to(this.corners, { borderColor: this.cursorColorOnTarget, duration: 0.15 });
        gsap.to(this.dot, { backgroundColor: this.cursorColorOnTarget, duration: 0.15 });
      }

      const rect = target.getBoundingClientRect();
      this.activeTargetRect = rect;
      const { x: offsetX, y: offsetY } = getOffset();
      this.updateCornerPositions(rect, offsetX, offsetY);

      this.isActive = true;
      gsap.ticker.add(this.tickerFn);

      gsap.to(this.activeStrength, {
        current: 1,
        duration: this.hoverDuration,
        ease: 'power2.out'
      });

      const leaveHandler = () => {
        gsap.ticker.remove(this.tickerFn);
        this.isActive = false;
        this.targetCornerPositions = null;
        gsap.set(this.activeStrength, { current: 0, overwrite: true });

        if (this.cursorColorOnTarget) {
          gsap.to(this.corners, { borderColor: this.cursorColor, duration: 0.15 });
          gsap.to(this.dot, { backgroundColor: this.cursorColor, duration: 0.15 });
        }

        const { cornerSize } = this.constants;
        const positions = [
          { x: -cornerSize * 1.5, y: -cornerSize * 1.5 },
          { x: cornerSize * 0.5, y: -cornerSize * 1.5 },
          { x: cornerSize * 0.5, y: cornerSize * 0.5 },
          { x: -cornerSize * 1.5, y: cornerSize * 0.5 }
        ];

        this.corners.forEach((corner, index) => {
          this.cornerPos[index] = { x: positions[index].x, y: positions[index].y };
          gsap.to(corner, {
            x: positions[index].x,
            y: positions[index].y,
            duration: 0.25,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        });

        this.startSpin();
        this.cleanupTarget(target);
        this.activeTarget = null;
        this.activeTargetRect = null;
      };

      this.currentLeaveHandler = leaveHandler;
      target.addEventListener('mouseleave', leaveHandler, { once: true });
    };

    window.addEventListener('mouseover', this.enterHandler, { passive: true });

    this.resizeHandler = () => {
      this.containingBlock = getContainingBlock(this.wrapper);
      this.cachedOffset = getContainingBlockOffset(this.containingBlock);
    };
    window.addEventListener('resize', this.resizeHandler, { passive: true });
  }

  startSpin() {
    if (this.spinTl) this.spinTl.kill();
    this.spinTl = gsap.timeline({ repeat: -1 }).to(this.wrapper, {
      rotation: '+=360',
      duration: this.spinDuration,
      ease: 'none'
    });
  }

  cleanupTarget(target) {
    if (this.currentLeaveHandler && target) {
      target.removeEventListener('mouseleave', this.currentLeaveHandler);
    }
    this.currentLeaveHandler = null;
  }

  destroy() {
    if (this.tickerFn) gsap.ticker.remove(this.tickerFn);
    window.removeEventListener('mousemove', this.moveHandler);
    window.removeEventListener('mouseover', this.enterHandler);
    window.removeEventListener('scroll', this.scrollHandler);
    window.removeEventListener('resize', this.resizeHandler);
    window.removeEventListener('mousedown', this.mouseDownHandler);
    window.removeEventListener('mouseup', this.mouseUpHandler);
    if (this.activeTarget) this.cleanupTarget(this.activeTarget);
    if (this.spinTl) this.spinTl.kill();
    document.body.style.cursor = this.originalCursor;
    if (this.wrapper) this.wrapper.remove();
  }
}
