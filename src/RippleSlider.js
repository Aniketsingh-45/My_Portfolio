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
  
  // Calculate distance from center for ripple effect
  float dist = distance(p, vec2(0.5));
  
  // Ripple parameters
  float frequency = 40.0;
  float speed = 10.0;
  float amplitude = 0.1;
  
  // Create an envelope so distortion is max at progress=0.5 and 0 at ends
  float envelope = sin(progress * 3.14159265359);
  
  // Calculate displacement
  vec2 offset = normalize(p - 0.5) * sin(dist * frequency - progress * speed) * amplitude * envelope;
  
  // Fetch colors with opposing displacement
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
    this.textures = [];
    this.isAnimating = false;
    this.onClickCallback = onClickCallback;

    this.init();
  }

  init() {
    this.width = this.container.offsetWidth;
    this.height = this.container.offsetHeight || 400; // default height if 0

    this.scene = new THREE.Scene();
    
    this.camera = new THREE.OrthographicCamera(
      this.width / -2, this.width / 2, 
      this.height / 2, this.height / -2, 
      1, 1000
    );
    this.camera.position.z = 1;

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.container.appendChild(this.renderer.domElement);

    // Make canvas clickable
    this.renderer.domElement.style.cursor = 'pointer';
    this.renderer.domElement.addEventListener('click', () => {
      if (this.onClickCallback) this.onClickCallback(this.currentIndex);
    });

    const loader = new THREE.TextureLoader();
    
    // Load all textures
    Promise.all(this.imageUrls.map(url => {
      return new Promise((resolve) => {
        loader.load(url, (texture) => {
          texture.minFilter = THREE.LinearFilter;
          texture.generateMipmaps = false;
          resolve(texture);
        });
      });
    })).then(textures => {
      this.textures = textures;
      this.setupMesh();
      this.render();
    });

    // Pause rendering when off-screen to save GPU
    this.isVisible = true;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        this.isVisible = entry.isIntersecting;
        if (this.isVisible && !this._rafId) {
          this.render();
        }
      });
    }, { threshold: 0.05 });
    observer.observe(this.container);

    window.addEventListener('resize', this.onResize.bind(this));
  }

  setupMesh() {
    // Fill the Orthographic view perfectly
    this.geometry = new THREE.PlaneGeometry(this.width, this.height, 32, 32);

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        texture1: { value: this.textures[0] },
        texture2: { value: this.textures[1] || this.textures[0] },
        progress: { value: 0.0 }
      },
      transparent: true
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.scene.add(this.mesh);
  }

  transitionTo(nextIndex) {
    if (this.isAnimating || nextIndex === this.currentIndex || nextIndex < 0 || nextIndex >= this.textures.length) {
      return false;
    }
    
    this.isAnimating = true;
    
    // Set up textures for transition
    this.material.uniforms.texture1.value = this.textures[this.currentIndex];
    this.material.uniforms.texture2.value = this.textures[nextIndex];
    this.material.uniforms.progress.value = 0;

    gsap.to(this.material.uniforms.progress, {
      value: 1,
      duration: 1.2,
      ease: "power2.inOut",
      onComplete: () => {
        this.currentIndex = nextIndex;
        this.material.uniforms.texture1.value = this.textures[this.currentIndex];
        this.material.uniforms.progress.value = 0;
        this.isAnimating = false;
      }
    });

    return true; // Successfully started transition
  }

  next() {
    return this.transitionTo((this.currentIndex + 1) % this.textures.length);
  }

  prev() {
    return this.transitionTo((this.currentIndex - 1 + this.textures.length) % this.textures.length);
  }

  onResize() {
    if (!this.container || !this.renderer) return;
    this.width = this.container.offsetWidth;
    this.height = this.container.offsetHeight;
    
    this.renderer.setSize(this.width, this.height);
    
    this.camera.left = this.width / -2;
    this.camera.right = this.width / 2;
    this.camera.top = this.height / 2;
    this.camera.bottom = this.height / -2;
    this.camera.updateProjectionMatrix();

    if (this.geometry) {
      this.geometry.dispose();
      this.geometry = new THREE.PlaneGeometry(this.width, this.height, 32, 32);
      this.mesh.geometry = this.geometry;
    }
    
    this.render();
  }

  render() {
    if (!this.isVisible) {
      this._rafId = null;
      return;
    }
    this._rafId = requestAnimationFrame(this.render.bind(this));
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
  
  destroy() {
    window.removeEventListener('resize', this.onResize.bind(this));
    if (this.container && this.renderer) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
