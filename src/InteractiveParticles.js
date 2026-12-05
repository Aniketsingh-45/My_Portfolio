export default class InteractiveParticles {
  constructor(containerId, imageSrc, options = {}) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;
    
    this.imageSrc = imageSrc;
    this.options = {
      particleSize: 3,
      particleSpacing: 6, // Lightweight spacing (~2.25x fewer particles, smooth 60fps)
      mouseRadius: 80,
      repelForce: 0.15,
      springForce: 0.08,
      friction: 0.88,
      ...options
    };

    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.ctx = this.canvas.getContext('2d');
    this.container.appendChild(this.canvas);
    
    this.particles = [];
    this.mouse = { x: -1000, y: -1000, radius: this.options.mouseRadius };
    this.isSettled = false;
    this.cachedRect = null;
    
    this.init();
  }

  wake() {
    this.isSettled = false;
    if (this.isVisible && !this.animationId) {
      this.animate();
    }
  }

  async init() {
    this.container.addEventListener('pointerenter', () => {
      this.cachedRect = this.canvas.getBoundingClientRect();
      this.wake();
    }, { passive: true });
    this.container.addEventListener('mousemove', (e) => {
      if (!this.cachedRect) this.cachedRect = this.canvas.getBoundingClientRect();
      const rect = this.cachedRect;
      const scaleX = this.canvas.width / Math.max(1, rect.width);
      const scaleY = this.canvas.height / Math.max(1, rect.height);
      this.mouse.x = (e.clientX - rect.left) * scaleX;
      this.mouse.y = (e.clientY - rect.top) * scaleY;
      this.wake();
    }, { passive: true });
    this.container.addEventListener('mouseleave', () => {
      this.mouse.x = -1000;
      this.mouse.y = -1000;
      this.cachedRect = null;
      this.wake();
    }, { passive: true });

    this.container.addEventListener('touchmove', (e) => {
      const rect = this.cachedRect || this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / Math.max(1, rect.width);
      const scaleY = this.canvas.height / Math.max(1, rect.height);
      if (e.touches.length > 0) {
        this.mouse.x = (e.touches[0].clientX - rect.left) * scaleX;
        this.mouse.y = (e.touches[0].clientY - rect.top) * scaleY;
        this.wake();
      }
    }, { passive: true });
    this.container.addEventListener('touchend', () => {
      this.mouse.x = -1000;
      this.mouse.y = -1000;
      this.wake();
    }, { passive: true });
    window.addEventListener('scroll', () => {
      this.cachedRect = null;
    }, { passive: true });

    await this.loadImage();
    if (this.image?.decode) {
      await this.image.decode().catch(() => {});
    }
    
    this.resize();
    window.addEventListener('resize', () => {
      // Debounce resize
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => this.resize(), 200);
    });

    this.isVisible = true;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        this.isVisible = entry.isIntersecting;
        if (this.isVisible && !this.animationId) {
          this.animate();
        }
      });
    }, { threshold: 0.1 });
    observer.observe(this.container);

    if (this.isVisible) {
      this.animate();
    }
  }

  resize() {
    if (!this.container || !this.image) return;
    this.width = this.container.offsetWidth;
    this.height = this.container.offsetHeight || 300;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    
    this.createParticles();
  }

  loadImage() {
    return new Promise((resolve, reject) => {
      this.image = new Image();
      this.image.crossOrigin = "Anonymous"; // Useful if image is hosted elsewhere
      this.image.onload = () => resolve();
      this.image.onerror = reject;
      this.image.src = this.imageSrc;
    });
  }

  createParticles() {
    this.particles = [];
    
    // Scale image to fit container
    const imgRatio = this.image.width / this.image.height;
    const canvasRatio = this.width / this.height;
    
    let drawWidth, drawHeight, offsetX, offsetY;
    
    if (canvasRatio > imgRatio) {
      // Cover logic: fit to width, crop height
      drawWidth = this.width;
      drawHeight = drawWidth / imgRatio;
      offsetX = 0;
      offsetY = (this.height - drawHeight) / 2;
    } else {
      // Cover logic: fit to height, crop width
      drawHeight = this.height;
      drawWidth = drawHeight * imgRatio;
      offsetX = (this.width - drawWidth) / 2;
      offsetY = 0;
    }

    const offscreen = document.createElement('canvas');
    offscreen.width = this.width;
    offscreen.height = this.height;
    const offCtx = offscreen.getContext('2d');
    
    // Draw image centered
    offCtx.drawImage(this.image, offsetX, offsetY, drawWidth, drawHeight);
    
    const imgData = offCtx.getImageData(0, 0, this.width, this.height);
    const data = imgData.data;

    const spacing = this.options.particleSpacing;
    
    for (let y = 0; y < this.height; y += spacing) {
      for (let x = 0; x < this.width; x += spacing) {
        const index = (y * this.width + x) * 4;
        const alpha = data[index + 3];
        
        // Dark theme background typically hides very dark pixels, but we check alpha
        if (alpha > 10 && (data[index] + data[index + 1] + data[index + 2]) > 24) {
          const r = data[index];
          const g = data[index + 1];
          const b = data[index + 2];
          
          this.particles.push({
            x: x + (Math.random() - 0.5) * 50, // Initial scatter
            y: y + (Math.random() - 0.5) * 50,
            baseX: x,
            baseY: y,
            vx: 0,
            vy: 0,
            color: `rgba(${r}, ${g}, ${b}, ${alpha / 255})`
          });
        }
      }
    }
  }

  animate() {
    if (!this.isVisible || this.isSettled) {
      this.animationId = null;
      return;
    }

    this.animationId = requestAnimationFrame(this.animate.bind(this));
    this.ctx.clearRect(0, 0, this.width, this.height);

    const mx = this.mouse.x;
    const my = this.mouse.y;
    const rad = this.mouse.radius;
    const radSq = rad * rad;
    const pointerActive = mx > -500 && my > -500;
    let totalMotion = 0;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (pointerActive) {
        const dx = mx - p.x;
        const dy = my - p.y;
        const distSq = dx * dx + dy * dy;
        if (distSq > 0.01 && distSq < radSq) {
          const distance = Math.sqrt(distSq);
          const force = (rad - distance) / rad;
          const push = force * this.options.repelForce * 100;
          p.vx -= (dx / distance) * push;
          p.vy -= (dy / distance) * push;
        }
      }

      p.vx = (p.vx + (p.baseX - p.x) * this.options.springForce) * this.options.friction;
      p.vy = (p.vy + (p.baseY - p.y) * this.options.springForce) * this.options.friction;
      p.x += p.vx;
      p.y += p.vy;

      totalMotion += Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.baseX - p.x) + Math.abs(p.baseY - p.y);

      this.ctx.fillStyle = p.color;
      this.ctx.fillRect((p.x + 0.5) | 0, (p.y + 0.5) | 0, this.options.particleSize, this.options.particleSize);
    }

    if (!pointerActive && totalMotion < this.particles.length * 0.08) {
      this.isSettled = true;
    }
  }
}
