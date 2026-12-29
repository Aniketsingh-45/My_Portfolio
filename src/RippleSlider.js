import * as THREE from 'three';
import gsap from 'gsap';

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
uniform sampler2D texture1;
uniform sampler2D texture2;
uniform float progress;
varying vec2 vUv;

void main() {
  vec2 p = vUv;
  float dist = distance(p, vec2(0.5));
  float frequency = 40.0;
  float speed = 10.0;
  float amplitude = 0.1;
  float envelope = sin(progress * 3.14159265359);
  vec2 offset = normalize(p - 0.5) * sin(dist * frequency - progress * speed) * amplitude * envelope;

  vec4 color1 = texture2D(texture1, p + offset);
  vec4 color2 = texture2D(texture2, p - offset);

  gl_FragColor = mix(color1, color2, progress);
}
`;

export default class RippleSlider {
  constructor(containerId, imageUrls, onClickCallback) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.imageUrls = imageUrls;
    this.currentIndex = 0;
    this.textures = new Array(imageUrls.length).fill(null);
    this.isAnimating = false;
    this.onClickCallback = onClickCallback;
    this._boundResize = this.onResize.bind(this);
    this._boundRender = this.render.bind(this);

    this.init();
  }

  loadTexture(url) {
    return new Promise((resolve) => {
      this.loader.load(
        url,
        (texture) => {
          texture.minFilter = THREE.LinearFilter;
          texture.generateMipmaps = false;
          const done = () => resolve(texture);
          if (texture.image && typeof texture.image.decode === 'function') {
            texture.image.decode().then(done).catch(done);
          } else {
            done();
          }
        },
        undefined,
        () => resolve(null)
      );
    });
  }

  init() {
    this.width = this.container.offsetWidth || 600;
    this.height = this.container.offsetHeight || 400;

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(
      this.width / -2, this.width / 2,
      this.height / 2, this.height / -2,
      1, 1000
    );
    this.camera.position.z = 1;

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.style.cursor = 'pointer';
    this.renderer.domElement.addEventListener('click', () => {
      if (this.onClickCallback) this.onClickCallback(this.currentIndex);
    });

    this.loader = new THREE.TextureLoader();

    // Load first 2 textures immediately for instant render, then stream remaining textures lazily
    const initialCount = Math.min(2, this.imageUrls.length);
    Promise.all(
      this.imageUrls.slice(0, initialCount).map((url, idx) =>
        this.loadTexture(url).then((tex) => {
          this.textures[idx] = tex;
        })
      )
    ).then(() => {
      if (this.textures[0]) {
        this.setupMesh();
        this.render();
      }
      // Stream remaining textures sequentially in small pairs
      this.loadRemainingTextures(initialCount);
    });

    this.isVisible = true;
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        this.isVisible = entry.isIntersecting;
        if (this.isVisible && this.mesh) {
          this.render();
        }
      });
    }, { threshold: 0.05 });
    this.observer.observe(this.container);

    window.addEventListener('resize', this._boundResize);
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObs = new ResizeObserver(() => this.onResize());
      this._resizeObs.observe(this.container);
    }
  }

  async loadRemainingTextures(startIdx) {
    for (let i = startIdx; i < this.imageUrls.length; i++) {
      if (!this.textures[i]) {
        const tex = await this.loadTexture(this.imageUrls[i]);
        this.textures[i] = tex;
        if (!this.mesh && tex) {
          this.setupMesh();
          this.render();
        }
        await new Promise((r) => setTimeout(r, 85));
      }
    }
  }

  setupMesh() {
    if (this.mesh) return;
    this.geometry = new THREE.PlaneGeometry(this.width, this.height, 32, 32);

    const firstTex = this.textures.find(Boolean);
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        texture1: { value: firstTex },
        texture2: { value: this.textures[1] || firstTex },
        progress: { value: 0.0 }
      },
      transparent: true
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.scene.add(this.mesh);
  }

  async transitionTo(nextIndex) {
    if (this.isAnimating || nextIndex === this.currentIndex || nextIndex < 0 || nextIndex >= this.imageUrls.length) {
      return false;
    }

    this.isAnimating = true;

    if (!this.textures[nextIndex]) {
      this.textures[nextIndex] = await this.loadTexture(this.imageUrls[nextIndex]);
    }
    if (!this.textures[nextIndex] || !this.material) {
      this.isAnimating = false;
      return false;
    }

    this.material.uniforms.texture1.value = this.textures[this.currentIndex];
    this.material.uniforms.texture2.value = this.textures[nextIndex];
    this.material.uniforms.progress.value = 0;

    gsap.to(this.material.uniforms.progress, {
      value: 1,
      duration: 1.0,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.render();
      },
      onComplete: () => {
        this.currentIndex = nextIndex;
        this.material.uniforms.texture1.value = this.textures[this.currentIndex];
        this.material.uniforms.progress.value = 0;
        this.isAnimating = false;
        this.render();
      }
    });

    return true;
  }

  next() {
    return this.transitionTo((this.currentIndex + 1) % this.imageUrls.length);
  }

  prev() {
    return this.transitionTo((this.currentIndex - 1 + this.imageUrls.length) % this.imageUrls.length);
  }

  onResize() {
    if (!this.container || !this.renderer) return;
    const nextW = this.container.offsetWidth;
    const nextH = this.container.offsetHeight;
    if (!nextW || !nextH) return;
    this.width = nextW;
    this.height = nextH;

    this.renderer.setSize(this.width, this.height, false);

    this.camera.left = this.width / -2;
    this.camera.right = this.width / 2;
    this.camera.top = this.height / 2;
    this.camera.bottom = this.height / -2;
    this.camera.updateProjectionMatrix();

    if (this.geometry && this.mesh) {
      this.geometry.dispose();
      this.geometry = new THREE.PlaneGeometry(this.width, this.height, 32, 32);
      this.mesh.geometry = this.geometry;
    }

    if (this.mesh) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  render() {
    this._rafId = null;
    if (!this.isVisible || !this.mesh) {
      return;
    }
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  destroy() {
    window.removeEventListener('resize', this._boundResize);
    if (this._resizeObs) this._resizeObs.disconnect();
    if (this.observer) this.observer.disconnect();
    if (this._rafId) cancelAnimationFrame(this._rafId);
    if (this.container && this.renderer) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
