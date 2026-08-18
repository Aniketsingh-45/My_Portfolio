export default class InteractiveParticles {
  constructor(containerId, imageSrc, options = {}) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;
    
    this.imageSrc = imageSrc;
    this.options = {
      particleSize: 2,
      particleSpacing: 2, // 2 = extremely dense, very clear image
      mouseRadius: 80,
      repelForce: 0.15,
      springForce: 0.08,
      friction: 0.9,
      ...options
    };

    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.container.appendChild(this.canvas);
    
    this.particles = [];
    this.mouse = { x: -1000, y: -1000, radius: this.options.mouseRadius };
    
    this.init();
  }

  async init() {
    // Mouse events
    this.container.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      // Adjust for possible CSS scaling
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.mouse.x = (e.clientX - rect.left) * scaleX;
      this.mouse.y = (e.clientY - rect.top) * scaleY;
    });
    this.container.addEventListener('mouseleave', () => {
      this.mouse.x = -1000;
      this.mouse.y = -1000;
    });
    
    // Touch events for mobile
    this.container.addEventListener('touchmove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      if(e.touches.length > 0) {
        this.mouse.x = (e.touches[0].clientX - rect.left) * scaleX;
        this.mouse.y = (e.touches[0].clientY - rect.top) * scaleY;
      }
    }, {passive: true});
    this.container.addEventListener('touchend', () => {
      this.mouse.x = -1000;
      this.mouse.y = -1000;
    });

    await this.loadImage();
    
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
        if (alpha > 10) { 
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
    if (!this.isVisible) {
      this.animationId = null;
      return;
    }
    
    this.animationId = requestAnimationFrame(this.animate.bind(this));
    
    this.ctx.clearRect(0, 0, this.width, this.height);
    
    for (let i = 0; i < this.particles.length; i++) {
      let p = this.particles[i];
      
      let dx = this.mouse.x - p.x;
      let dy = this.mouse.y - p.y;
      let distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < this.mouse.radius) {
        let forceDirectionX = dx / distance;
        let forceDirectionY = dy / distance;
        let force = (this.mouse.radius - distance) / this.mouse.radius;
        
        let directionX = forceDirectionX * force * this.options.repelForce * 100;
        let directionY = forceDirectionY * force * this.options.repelForce * 100;
        
        p.vx -= directionX;
        p.vy -= directionY;
      }
      
      p.vx += (p.baseX - p.x) * this.options.springForce;
      p.vy += (p.baseY - p.y) * this.options.springForce;
      
      p.vx *= this.options.friction;
      p.vy *= this.options.friction;
      
      p.x += p.vx;
      p.y += p.vy;
      
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(Math.round(p.x), Math.round(p.y), this.options.particleSize, this.options.particleSize);
    }
  }
}
