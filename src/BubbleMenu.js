import gsap from 'gsap';
import './BubbleMenu.css';

export default class BubbleMenu {
  constructor(options = {}) {
    this.logo = options.logo || 'Logo';
    this.items = options.items || [];
    this.menuBg = options.menuBg || '#fff';
    this.menuContentColor = options.menuContentColor || '#111';
    this.useFixedPosition = options.useFixedPosition !== false;
    this.animationEase = options.animationEase || 'back.out(1.5)';
    this.animationDuration = options.animationDuration || 0.5;
    this.staggerDelay = options.staggerDelay || 0.12;

    this.isMenuOpen = false;
    this.showOverlay = false;

    this.bubbles = [];
    this.labels = [];

    this.createDOM();
    this.bindEvents();
  }

  createDOM() {
    this.container = document.createElement('div');
    this.container.className = 'bubble-menu-container';
    
    // Main Nav
    this.nav = document.createElement('nav');
    this.nav.className = `bubble-menu ${this.useFixedPosition ? 'fixed' : 'absolute'}`;
    this.nav.setAttribute('aria-label', 'Main navigation');

    this.logoBubble = document.createElement('div');
    this.logoBubble.className = 'bubble logo-bubble cursor-target';
    this.logoBubble.style.background = this.menuBg;
    this.logoBubble.innerHTML = `<span class="logo-content" style="color:${this.menuContentColor};font-weight:700;">${this.logo}</span>`;
    
    // Append children to nav
    this.nav.appendChild(this.logoBubble);

    this.toggleBtn = document.createElement('button');
    this.toggleBtn.type = 'button';
    this.toggleBtn.className = 'bubble toggle-bubble menu-btn cursor-target';
    this.toggleBtn.style.background = this.menuBg;
    this.toggleBtn.innerHTML = `
      <span class="menu-line" style="background: ${this.menuContentColor}"></span>
      <span class="menu-line short" style="background: ${this.menuContentColor}"></span>
    `;
    this.nav.appendChild(this.toggleBtn);
    this.container.appendChild(this.nav);

    // Overlay
    this.overlay = document.createElement('div');
    this.overlay.className = `bubble-menu-items ${this.useFixedPosition ? 'fixed' : 'absolute'}`;
    this.overlay.style.display = 'none';

    this.pillList = document.createElement('ul');
    this.pillList.className = 'pill-list';
    
    this.items.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'pill-col';

      const a = document.createElement('a');
      a.className = 'pill-link cursor-target';
      a.href = item.href;
      a.style.setProperty('--item-rot', `${item.rotation || 0}deg`);
      a.style.setProperty('--pill-bg', this.menuBg);
      a.style.setProperty('--pill-color', this.menuContentColor);
      a.style.setProperty('--hover-bg', item.hoverStyles?.bgColor || '#f3f4f6');
      a.style.setProperty('--hover-color', item.hoverStyles?.textColor || this.menuContentColor);

      const span = document.createElement('span');
      span.className = 'pill-label';
      span.textContent = item.label;

      a.appendChild(span);
      li.appendChild(a);
      this.pillList.appendChild(li);

      this.bubbles[idx] = a;
      this.labels[idx] = span;
    });

    this.overlay.appendChild(this.pillList);
    this.container.appendChild(this.overlay);
    
    document.body.appendChild(this.container);
  }

  bindEvents() {
    this.toggleBtn.addEventListener('click', () => this.handleToggle());
    
    this.resizeHandler = () => {
      if (this.isMenuOpen) {
        const isDesktop = window.innerWidth >= 900;
        this.bubbles.forEach((bubble, i) => {
          const item = this.items[i];
          if (bubble && item) {
            const rotation = isDesktop ? (item.rotation || 0) : 0;
            gsap.set(bubble, { rotation });
          }
        });
      }
    };
    window.addEventListener('resize', this.resizeHandler);
    
    this.bubbles.forEach(bubble => {
      bubble.addEventListener('click', () => {
        if (this.isMenuOpen) this.handleToggle();
      });
    });
  }

  handleToggle() {
    this.isMenuOpen = !this.isMenuOpen;
    this.toggleBtn.classList.toggle('open', this.isMenuOpen);
    this.nav.classList.toggle('menu-open', this.isMenuOpen);

    if (this.isMenuOpen) {
      this.showOverlay = true;
      gsap.set(this.overlay, { display: 'flex' });
      gsap.killTweensOf([...this.bubbles, ...this.labels]);
      gsap.set(this.bubbles, { scale: 0, transformOrigin: '50% 50%' });
      gsap.set(this.labels, { y: 24, autoAlpha: 0 });

      this.bubbles.forEach((bubble, i) => {
        const delay = i * this.staggerDelay + gsap.utils.random(-0.05, 0.05);
        const tl = gsap.timeline({ delay });

        tl.to(bubble, { scale: 1, duration: this.animationDuration, ease: this.animationEase });
        tl.to(this.labels[i], { y: 0, autoAlpha: 1, duration: this.animationDuration, ease: 'power3.out' }, `-=${this.animationDuration * 0.9}`);
      });
      document.body.style.overflow = 'hidden';
    } else {
      gsap.killTweensOf([...this.bubbles, ...this.labels]);
      gsap.to(this.labels, { y: 24, autoAlpha: 0, duration: 0.2, ease: 'power3.in' });
      gsap.to(this.bubbles, { scale: 0, duration: 0.2, ease: 'power3.in', onComplete: () => {
        gsap.set(this.overlay, { display: 'none' });
        this.showOverlay = false;
        document.body.style.overflow = '';
      }});
    }
  }
}
