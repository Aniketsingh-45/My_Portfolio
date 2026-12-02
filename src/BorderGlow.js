export function initBorderGlow() {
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

  const cards = document.querySelectorAll('.fact-card, .focus-card, .current-card, .tool-card, .project-card, .github-stat-card, .github-profile-card');

  cards.forEach(card => {
    if (card.classList.contains('border-glow-card')) return;

    const inner = document.createElement('div');
    inner.className = 'border-glow-inner';
    const pinnedChildren = [];
    Array.from(card.childNodes).forEach(child => {
      if (child.nodeType === 1 && child.classList.contains('current-scan-beam')) {
        pinnedChildren.push(child);
      } else {
        inner.appendChild(child);
      }
    });

    const edgeLight = document.createElement('span');
    edgeLight.className = 'edge-light';

    card.appendChild(edgeLight);
    card.appendChild(inner);
    pinnedChildren.forEach(c => card.appendChild(c));
    card.classList.add('border-glow-card');

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const edge = getEdgeProximity(card, x, y);
      const angle = getCursorAngle(card, x, y);

      card.style.setProperty('--edge-proximity', `${(edge * 100).toFixed(3)}`);
      card.style.setProperty('--cursor-angle', `${angle.toFixed(3)}deg`);
    });
  });
}
