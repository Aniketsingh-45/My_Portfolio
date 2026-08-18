export function initBorderGlow() {
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
  const easeInCubic = (x) => x * x * x;

  const animateValue = ({ start = 0, end = 100, duration = 1000, delay = 0, ease = easeOutCubic, onUpdate, onEnd }) => {
    const t0 = performance.now() + delay;
    const tick = () => {
      const elapsed = performance.now() - t0;
      if (elapsed < 0) {
        requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(elapsed / duration, 1);
      onUpdate(start + (end - start) * ease(t));
      if (t < 1) requestAnimationFrame(tick);
      else if (onEnd) onEnd();
    };
    requestAnimationFrame(tick);
  };

  const getCenterOfElement = (el) => {
    const rect = el.getBoundingClientRect();
    return [rect.width / 2, rect.height / 2];
  };

  const getEdgeProximity = (el, x, y) => {
    const [cx, cy] = getCenterOfElement(el);
    const dx = x - cx;
    const dy = y - cy;
    let kx = Infinity;
    let ky = Infinity;
    if (dx !== 0) kx = cx / Math.abs(dx);
    if (dy !== 0) ky = cy / Math.abs(dy);
    return Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
  };

  const getCursorAngle = (el, x, y) => {
    const [cx, cy] = getCenterOfElement(el);
    const dx = x - cx;
    const dy = y - cy;
    if (dx === 0 && dy === 0) return 0;
    const radians = Math.atan2(dy, dx);
    let degrees = radians * (180 / Math.PI) + 90;
    if (degrees < 0) degrees += 360;
    return degrees;
  };

  // Target these cards
  const cards = document.querySelectorAll('.fact-card, .focus-card, .current-card, .tool-card, .project-card, .github-stat-card, .beyond-card, .github-profile-card');

  cards.forEach(card => {
    // Check if already initialized
    if (card.classList.contains('border-glow-card')) return;

    // Wrap contents
    const inner = document.createElement('div');
    inner.className = 'border-glow-inner';
    while (card.firstChild) {
      inner.appendChild(card.firstChild);
    }
    
    const edgeLight = document.createElement('span');
    edgeLight.className = 'edge-light';

    card.appendChild(edgeLight);
    card.appendChild(inner);
    card.classList.add('border-glow-card');

    // Make sure card handles hover correctly
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const edge = getEdgeProximity(card, x, y);
      const angle = getCursorAngle(card, x, y);

      card.style.setProperty('--edge-proximity', `${(edge * 100).toFixed(3)}`);
      card.style.setProperty('--cursor-angle', `${angle.toFixed(3)}deg`);
    });

    // Intro animation (Sweep) removed to prevent loading lag/stutter on many elements
  });
}
