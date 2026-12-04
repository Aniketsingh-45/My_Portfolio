export function initBorderGlow() {
  const computeGlowMetrics = (rect, x, y) => {
    const cx = rect.width * 0.5 || 1;
    const cy = rect.height * 0.5 || 1;
    const dx = x - cx;
    const dy = y - cy;

    let kx = Infinity;
    let ky = Infinity;
    if (dx !== 0) kx = cx / Math.abs(dx);
    if (dy !== 0) ky = cy / Math.abs(dy);
    const edge = Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);

    let degrees = 0;
    if (dx !== 0 || dy !== 0) {
      degrees = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
      if (degrees < 0) degrees += 360;
    }

    return { edge, degrees, pctX: (x / Math.max(1, rect.width)) * 100, pctY: (y / Math.max(1, rect.height)) * 100 };
  };

  const cards = document.querySelectorAll('.fact-card, .focus-card, .current-card, .tool-card, .project-card');

  let activeCard = null;
  let cachedRect = null;
  let pendingClientX = 0;
  let pendingClientY = 0;
  let rafScheduled = false;

  const flushGlowFrame = () => {
    rafScheduled = false;
    if (!activeCard || !cachedRect) return;

    const x = pendingClientX - cachedRect.left;
    const y = pendingClientY - cachedRect.top;
    const { edge, degrees, pctX, pctY } = computeGlowMetrics(cachedRect, x, y);

    activeCard.style.setProperty('--edge-proximity', `${(edge * 100).toFixed(2)}`);
    activeCard.style.setProperty('--cursor-angle', `${degrees.toFixed(2)}deg`);
    activeCard.style.setProperty('--glow-x', `${pctX.toFixed(1)}%`);
    activeCard.style.setProperty('--glow-y', `${pctY.toFixed(1)}%`);
  };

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

    card.addEventListener('pointerenter', () => {
      activeCard = card;
      cachedRect = card.getBoundingClientRect();
    }, { passive: true });

    card.addEventListener('pointermove', (e) => {
      if (activeCard !== card || !cachedRect) {
        activeCard = card;
        cachedRect = card.getBoundingClientRect();
      }
      pendingClientX = e.clientX;
      pendingClientY = e.clientY;
      if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(flushGlowFrame);
      }
    }, { passive: true });

    card.addEventListener('pointerleave', () => {
      if (activeCard === card) {
        activeCard = null;
        cachedRect = null;
      }
    }, { passive: true });
  });

  window.addEventListener('scroll', () => {
    if (activeCard) cachedRect = activeCard.getBoundingClientRect();
  }, { passive: true });
}
