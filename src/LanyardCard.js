// Interactive 3D Hanging Lanyard ID Card powered by Three.js + Verlet rope physics
// Front: Real Portrait ID Card | Back: 3D Cartoon Avatar + Tech Credentials
import * as THREE from 'three';
import './LanyardCard.css';
import { encodeCode128B, encodeQRMatrix } from './passCodes.js';

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawCoverImage(ctx, img, dx, dy, dw, dh, posY = 0.22) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = iw * scale;
  const sh = ih * scale;
  const ox = dx + (dw - sw) * 0.5;
  const oy = dy + (dh - sh) * posY;
  ctx.drawImage(img, ox, oy, sw, sh);
}

function loadImageSafe(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function createCardShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createNormalizedFaceGeometry(w, h, r) {
  const shape = createCardShape(w, h, r);
  const geom = new THREE.ShapeGeometry(shape, 28);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = (x + w * 0.5) / w;
    uvs[i * 2 + 1] = (y + h * 0.5) / h;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geom;
}

function createLanyardTexture(maxAniso = 4) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const ctx = c.getContext('2d');

  // Deep obsidian woven strap base
  ctx.fillStyle = '#0f0a12';
  ctx.fillRect(0, 0, 256, 1024);

  // Subtle fabric weave lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  for (let y = 0; y < 1024; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }

  // Crimson edge racing pinstripes (bolder on wider ribbon)
  ctx.fillStyle = '#ff2d55';
  ctx.fillRect(10, 0, 13, 1024);
  ctx.fillRect(233, 0, 13, 1024);

  // Repeating woven badge text vertically along strap
  ctx.save();
  ctx.translate(128, 512);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(250, 248, 254, 0.88)';
  ctx.font = '700 32px "Space Grotesk", "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let offset = -360; offset <= 360; offset += 240) {
    ctx.fillText('ANIKET SINGH  ·  AI / ML', offset, 0);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1.65);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function drawSlotCutout(ctx, W) {
  const sw = 190;
  const sh = 34;
  const sx = (W - sw) * 0.5;
  const sy = 44;
  roundRectPath(ctx, sx, sy, sw, sh, 17);
  ctx.fillStyle = '#030205';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
  ctx.stroke();
}

function paintFrontTexture(canvas, photoImg, miniImg, opts) {
  const W = 1024;
  const H = 1368;
  const sx = canvas.width / W;
  const sy = canvas.height / H;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(sx, sy);

  // Obsidian metallic gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#120b15');
  bg.addColorStop(0.45, '#09070c');
  bg.addColorStop(1, '#140810');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Radial crimson accent glow top-left & bottom-right
  const glow = ctx.createRadialGradient(W * 0.2, H * 0.14, 20, W * 0.25, H * 0.22, W * 0.72);
  glow.addColorStop(0, 'rgba(255, 45, 85, 0.18)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle geometric dot matrix
  ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
  for (let y = 24; y < H; y += 36) {
    for (let x = 24; x < W; x += 36) {
      ctx.fillRect(x, y, 2.2, 2.2);
    }
  }

  // Top bezel hardware slot + metadata header
  drawSlotCutout(ctx, W);

  ctx.fillStyle = '#ff2d55';
  ctx.beginPath();
  ctx.arc(58, 108, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 29px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ENGINEER ID // AS-045', 82, 108);

  ctx.fillStyle = '#ff9cb0';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('2026', W - 52, 108);

  // Oversized, bright crystal-clear portrait window
  const px = 42;
  const py = 138;
  const pw = W - 84;
  const ph = 950;

  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, 44);
  ctx.clip();
  ctx.fillStyle = '#18101c';
  ctx.fillRect(px, py, pw, ph);
  if (photoImg) {
    drawCoverImage(ctx, photoImg, px, py, pw, ph, 0.14);
  }
  // Keep portrait photo completely natural; minimal lower edge fade only behind name text
  const scrim = ctx.createLinearGradient(0, py + ph * 0.79, 0, py + ph);
  scrim.addColorStop(0, 'rgba(7, 4, 10, 0)');
  scrim.addColorStop(0.50, 'rgba(7, 4, 10, 0.48)');
  scrim.addColorStop(1, 'rgba(7, 4, 10, 0.84)');
  ctx.fillStyle = scrim;
  ctx.fillRect(px, py, pw, ph);

  // Name & role inside bottom of portrait window
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 14;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 72px "Space Grotesk", "Inter", sans-serif';
  ctx.fillText(opts.name, px + 42, py + ph - 96);

  ctx.fillStyle = '#ff91a7';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText(opts.title.toUpperCase(), px + 42, py + ph - 38);
  ctx.restore();
  ctx.restore();

  // Sharp glass rim on portrait window
  roundRectPath(ctx, px, py, pw, ph, 44);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.stroke();

  // Card bottom strip: Mini avatar + Handle + Online badge + Chip
  const fx = 42;
  const fy = 1110;
  const fw = W - 84;
  const fh = 214;

  roundRectPath(ctx, fx, fy, fw, fh, 32);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.stroke();

  // Mini circular avatar
  const mr = 44;
  const mcx = fx + 68;
  const mcy = fy + 76;
  ctx.save();
  ctx.beginPath();
  ctx.arc(mcx, mcy, mr, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#201324';
  ctx.fillRect(mcx - mr, mcy - mr, mr * 2, mr * 2);
  if (miniImg || photoImg) {
    drawCoverImage(ctx, miniImg || photoImg, mcx - mr, mcy - mr, mr * 2, mr * 2, 0.2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(mcx, mcy, mr, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 45, 85, 0.82)';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px "Space Grotesk", "Inter", sans-serif';
  ctx.fillText(`@${opts.handle}`, mcx + 64, mcy - 16);

  // Green online dot
  ctx.fillStyle = opts.statusColor || '#22c55e';
  ctx.beginPath();
  ctx.arc(mcx + 72, mcy + 27, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 29px "JetBrains Mono", monospace';
  ctx.fillText(`${opts.status} · Open for Work`, mcx + 94, mcy + 28);

  // Footer strip divider inside card box
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx + 28, fy + 142);
  ctx.lineTo(fx + fw - 28, fy + 142);
  ctx.stroke();

  ctx.fillStyle = '#eae7f3';
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText('B.TECH CSE · BEU PATNA', fx + 30, fy + 178);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff9a73';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText('TAP OR DRAG TO SPIN ↻', fx + fw - 30, fy + 178);

  // Outer card highlight hairline
  roundRectPath(ctx, 14, 14, W - 28, H - 28, 62);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.stroke();
  ctx.restore();
}

function paintBackTexture(canvas, cartoonImg) {
  const W = 1024;
  const H = 1368;
  const sx = canvas.width / W;
  const sy = canvas.height / H;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(sx, sy);

  // Luxury dark crimson-obsidian cyber pass surface
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0f0610');
  bg.addColorStop(0.5, '#07050a');
  bg.addColorStop(1, '#160711');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft studio crimson aura behind cartoon portrait
  const rad = ctx.createRadialGradient(W * 0.5, 420, 40, W * 0.5, 430, 520);
  rad.addColorStop(0, 'rgba(255, 45, 85, 0.24)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  // Cyber diagonal grid accents
  ctx.strokeStyle = 'rgba(255, 45, 85, 0.055)';
  ctx.lineWidth = 2;
  for (let i = -H; i < W + H; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H * 0.45, H);
    ctx.stroke();
  }

  drawSlotCutout(ctx, W);

  // Clearance header
  ctx.fillStyle = '#00f0ff';
  ctx.beginPath();
  ctx.arc(58, 108, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 29px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('AVATAR // CLEARANCE L5', 82, 108);

  // Holographic emblem pill top-right
  roundRectPath(ctx, W - 208, 83, 156, 48, 24);
  const foil = ctx.createLinearGradient(W - 208, 83, W - 52, 131);
  foil.addColorStop(0, 'rgba(255, 45, 85, 0.36)');
  foil.addColorStop(0.5, 'rgba(0, 240, 255, 0.34)');
  foil.addColorStop(1, 'rgba(255, 107, 53, 0.36)');
  ctx.fillStyle = foil;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 25px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('AI · ML', W - 130, 108);

  // Tall, bright 3D Cartoon Avatar Frame (shows full hair, glasses & shirt cleanly)
  const ax = 42;
  const ay = 136;
  const aw = W - 84;
  const ah = 716;

  ctx.save();
  roundRectPath(ctx, ax, ay, aw, ah, 42);
  ctx.clip();
  ctx.fillStyle = '#140812';
  ctx.fillRect(ax, ay, aw, ah);
  if (cartoonImg) {
    drawCoverImage(ctx, cartoonImg, ax, ay, aw, ah, 0.10);
  }
  const bottomFade = ctx.createLinearGradient(0, ay + ah * 0.80, 0, ay + ah);
  bottomFade.addColorStop(0, 'rgba(7, 4, 10, 0)');
  bottomFade.addColorStop(1, 'rgba(7, 4, 10, 0.82)');
  ctx.fillStyle = bottomFade;
  ctx.fillRect(ax, ay, aw, ah);

  // Avatar corner badge
  roundRectPath(ctx, ax + 24, ay + 22, 276, 46, 23);
  ctx.fillStyle = 'rgba(10, 6, 14, 0.84)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 45, 85, 0.72)';
  ctx.stroke();
  ctx.fillStyle = '#ffd4dd';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('3D PERSONA // V2.6', ax + 162, ay + 45);

  // Identity banner cleanly tucked at bottom of large avatar frame
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 12;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 58px "Space Grotesk", "Inter", sans-serif';
  ctx.fillText('ANIKET SINGH', ax + 34, ay + ah - 62);

  ctx.fillStyle = '#75f8ff';
  ctx.font = '700 27px "JetBrains Mono", monospace';
  ctx.fillText('TECH CREDENTIALS & CLEARANCE', ax + 34, ay + ah - 22);
  ctx.restore();
  ctx.restore();

  roundRectPath(ctx, ax, ay, aw, ah, 42);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 45, 85, 0.54)';
  ctx.stroke();

  // Credentials Matrix Card (high-clarity rows + stack pills)
  const cx = 42;
  const cy = 870;
  const cw = W - 84;
  const ch = 356;

  roundRectPath(ctx, cx, cy, cw, ch, 30);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.stroke();

  const rows = [
    { key: 'EDU', val: 'B.Tech CSE (BEU) · 7.65 CGPA', color: '#ff8da3' },
    { key: 'EXP', val: 'CDAC Patna (AI/ML) · BMSK Dev', color: '#70f7ff' },
    { key: 'SHIP', val: 'AAPDA-MITRA · ResuSmart · FreshGuard', color: '#ffcf8f' }
  ];

  rows.forEach((row, idx) => {
    const ry = cy + 48 + idx * 72;
    roundRectPath(ctx, cx + 26, ry - 23, 106, 46, 12);
    ctx.fillStyle = 'rgba(255, 45, 85, 0.24)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 45, 85, 0.60)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = row.color;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(row.key, cx + 79, ry + 1);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 31px "Space Grotesk", "Inter", sans-serif';
    ctx.fillText(row.val, cx + 150, ry + 1, cw - 176);

    if (idx < rows.length - 1) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 26, ry + 36);
      ctx.lineTo(cx + cw - 26, ry + 36);
      ctx.stroke();
    }
  });

  // Tech Stack Chips inside Credentials Card
  const chips = ['Python', 'TensorFlow', 'NLP', 'React', 'Three.js', 'Docker'];
  const chipGap = 9;
  let curX = cx + 24;
  const curY = cy + 267;
  ctx.font = '700 25px "JetBrains Mono", monospace';
  chips.forEach((chip) => {
    const tw = ctx.measureText(chip).width + 32;
    if (curX + tw > cx + cw - 18) return;
    roundRectPath(ctx, curX, curY, tw, 48, 24);
    ctx.fillStyle = 'rgba(255, 45, 85, 0.20)';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(255, 118, 140, 0.60)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(chip, curX + tw * 0.5, curY + 25);
    curX += tw + chipGap;
  });

  // Scannable Code 128B Barcode Block (AS-045-2026)
  const plateX = 42;
  const plateY = 1244;
  const plateW = 392;
  const plateH = 82;

  roundRectPath(ctx, plateX, plateY, plateW, plateH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.stroke();

  // Authentic Code 128B modules at integer 2px width (156 * 2 = 312px) with 40px quiet zones
  const barcodeUnits = encodeCode128B('AS-045-2026');
  const modPx = 2;
  const totalBarPx = barcodeUnits.reduce((acc, w) => acc + w, 0) * modPx;
  let bx = plateX + Math.round((plateW - totalBarPx) * 0.5);
  const barTop = plateY + 11;
  const barH = 40;
  ctx.fillStyle = '#09070c';
  for (let i = 0; i < barcodeUnits.length; i++) {
    const wPx = barcodeUnits[i] * modPx;
    if (i % 2 === 0) {
      ctx.fillRect(bx, barTop, wPx, barH);
    }
    bx += wPx;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0b0811';
  ctx.font = '700 18.5px "JetBrains Mono", monospace';
  ctx.fillText('ID  ·  AS-045-2026  ·  SCAN PASS', plateX + plateW * 0.5, plateY + 67);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText('GITHUB // ANIKETSINGH-45', W - 44, plateY + 26);
  ctx.fillStyle = '#ff9cb0';
  ctx.font = '600 25px "JetBrains Mono", monospace';
  ctx.fillText('VERIFIED BUILDER · PATNA, IN', W - 44, plateY + 58);

  // Outer card rim hairline
  roundRectPath(ctx, 14, 14, W - 28, H - 28, 62);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 45, 85, 0.28)';
  ctx.stroke();
  ctx.restore();
}

/**
 * Mounts an interactive Three.js 3D Hanging Lanyard ID Card inside container.
 * Front shows real photo ID; Back shows 3D Cartoon Avatar + verified tech credentials.
 */
export function mountLanyardCard(container, options = {}) {
  if (!container) return null;

  const opts = {
    frontUrl: options.frontUrl || './about/about-decoding.jpg',
    miniAvatarUrl: options.miniAvatarUrl || './about/about-decoding-mini.jpg',
    cartoonAvatarUrl: options.cartoonAvatarUrl || './about/about-cartoon-avatar.jpg',
    name: options.name || 'Aniket Singh',
    title: options.title || 'AI / ML Engineer',
    handle: options.handle || 'aniketsingh45',
    status: options.status || 'Online',
    statusColor: options.statusColor || '#22c55e',
    onContactClick: typeof options.onContactClick === 'function' ? options.onContactClick : null
  };

  const stage = document.createElement('div');
  stage.className = 'lanyard-stage';

  const wrap = document.createElement('div');
  wrap.className = 'lanyard-canvas-wrap';

  const canvas = document.createElement('canvas');
  canvas.className = 'lanyard-canvas';
  canvas.setAttribute('aria-label', 'Interactive 3D hanging ID card — drag to swing or click to flip between real photo and 3D avatar credentials');
  wrap.appendChild(canvas);

  const controls = document.createElement('div');
  controls.className = 'lanyard-controls';
  controls.innerHTML = `
    <button type="button" class="lanyard-btn lanyard-btn--primary cursor-target" data-lanyard-flip>
      <span>&#x21BB;</span> <span data-flip-label>View 3D Avatar</span>
    </button>
    <button type="button" class="lanyard-btn lanyard-btn--pass cursor-target" data-lanyard-pass>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h3v3h-3zM19 14v3M14 19h7" />
      </svg>
      <span>QR / Barcode</span>
    </button>
    <button type="button" class="lanyard-btn cursor-target" data-lanyard-contact>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
        <path d="m3.5 7 8.5 6 8.5-6" />
      </svg>
      <span>Contact</span>
    </button>
    <div class="lanyard-hint">Drag to swing &middot; Click card to flip &middot; Scan QR to open</div>
  `;

  stage.appendChild(wrap);
  stage.appendChild(controls);
  container.innerHTML = '';
  container.appendChild(stage);

  // ── Interactive Scannable QR Code & Code 128B Pass Modal ─────────────
  const isLocalHost =
    typeof window !== 'undefined' &&
    (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(window.location.hostname) ||
      window.location.protocol === 'file:');
  const liveSiteUrl =
    !isLocalHost && typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : null;

  const passTargets = [
    ...(liveSiteUrl
      ? [{ id: 'portfolio', label: 'Portfolio', url: liveSiteUrl, display: liveSiteUrl.replace(/^https?:\/\//, ''), openable: true }]
      : []),
    { id: 'github', label: 'GitHub', url: 'https://github.com/Aniketsingh-45', display: 'github.com/Aniketsingh-45', openable: true },
    { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/aniketsingh45/', display: 'linkedin.com/in/aniketsingh45', openable: true },
    {
      id: 'vcard',
      label: 'Contact Card',
      url: [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'FN:Aniket Singh',
        'TITLE:AI / ML Engineer',
        'ORG:BEU / CDAC Patna',
        'EMAIL:aniketsingh4500@gmail.com',
        'URL:https://github.com/Aniketsingh-45',
        'END:VCARD'
      ].join('\n'),
      display: 'Save vCard · aniketsingh4500@gmail.com',
      openable: false
    }
  ];

  const passModal = document.createElement('div');
  passModal.id = 'lanyard-pass-modal';
  passModal.className = 'lanyard-pass-modal';
  passModal.setAttribute('role', 'dialog');
  passModal.setAttribute('aria-modal', 'true');
  passModal.setAttribute('aria-labelledby', 'lanyard-pass-title');
  passModal.setAttribute('data-lenis-prevent', '');
  passModal.innerHTML = `
    <div class="lanyard-pass-backdrop" data-pass-close></div>
    <div class="lanyard-pass-dialog">
      <button type="button" class="lanyard-pass-close cursor-target" aria-label="Close scan pass" data-pass-close>&times;</button>
      <div class="lanyard-pass-eyebrow">VERIFIED DIGITAL PASS &middot; AS-045</div>
      <h3 class="lanyard-pass-title" id="lanyard-pass-title">ANIKET SINGH</h3>
      <p class="lanyard-pass-sub">Scan with your phone camera to open directly</p>
      <div class="lanyard-pass-tabs" role="tablist" aria-label="QR target">
        ${passTargets.map((t, idx) => `
          <button type="button" role="tab" aria-selected="${idx === 0 ? 'true' : 'false'}" class="lanyard-pass-tab cursor-target${idx === 0 ? ' is-active' : ''}" data-pass-tab="${t.id}">
            ${t.label}
          </button>
        `).join('')}
      </div>
      <div class="lanyard-pass-qr-plate">
        <canvas class="lanyard-pass-qr-canvas" data-pass-qr></canvas>
      </div>
      <div class="lanyard-pass-url" data-pass-url></div>
      <div class="lanyard-pass-barcode-plate">
        <canvas class="lanyard-pass-barcode-canvas" data-pass-barcode></canvas>
        <div class="lanyard-pass-barcode-label">CODE 128B &middot; AS-045-2026 &middot; BEU / CDAC</div>
      </div>
      <div class="lanyard-pass-actions">
        <a class="lanyard-btn lanyard-btn--primary cursor-target" data-pass-open target="_blank" rel="noopener noreferrer">Open Link &#8599;</a>
        <button type="button" class="lanyard-btn cursor-target" data-pass-copy>Copy Link</button>
      </div>
    </div>
  `;
  document.body.appendChild(passModal);

  const qrCanvas = passModal.querySelector('[data-pass-qr]');
  const barcodeCanvas = passModal.querySelector('[data-pass-barcode]');
  const urlReadout = passModal.querySelector('[data-pass-url]');
  const openLinkEl = passModal.querySelector('[data-pass-open]');
  const copyBtnEl = passModal.querySelector('[data-pass-copy]');
  const closeBtnEl = passModal.querySelector('.lanyard-pass-dialog [data-pass-close]');
  const tabBtns = Array.from(passModal.querySelectorAll('[data-pass-tab]'));

  let activeTarget = passTargets[0];
  let prevBodyOverflow = '';
  let modalOpen = false;
  let copyTimer = 0;

  const renderModalQR = (target) => {
    activeTarget = target;
    const { size, matrix } = encodeQRMatrix(target.url);
    const quiet = 4;
    const totalMods = size + quiet * 2;
    const cellPx = Math.max(4, Math.floor(244 / totalMods));
    const dim = totalMods * cellPx;
    qrCanvas.width = dim;
    qrCanvas.height = dim;
    const qctx = qrCanvas.getContext('2d');
    qctx.fillStyle = '#ffffff';
    qctx.fillRect(0, 0, dim, dim);
    qctx.fillStyle = '#09060c';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) {
          qctx.fillRect((c + quiet) * cellPx, (r + quiet) * cellPx, cellPx, cellPx);
        }
      }
    }

    urlReadout.textContent = target.display;
    if (target.openable) {
      openLinkEl.style.display = '';
      openLinkEl.href = target.url;
      copyBtnEl.textContent = 'Copy Link';
    } else {
      openLinkEl.style.display = 'none';
      openLinkEl.removeAttribute('href');
      copyBtnEl.textContent = 'Copy vCard';
    }

    tabBtns.forEach((btn) => {
      const isMatch = btn.getAttribute('data-pass-tab') === target.id;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });
  };

  const renderModalBarcode = () => {
    const units = encodeCode128B('AS-045-2026');
    const totalUnits = units.reduce((acc, w) => acc + w, 0);
    const quietUnits = 10;
    const modPx = 2;
    const w = (totalUnits + quietUnits * 2) * modPx;
    const h = 58;
    barcodeCanvas.width = w;
    barcodeCanvas.height = h;
    const bctx = barcodeCanvas.getContext('2d');
    bctx.fillStyle = '#ffffff';
    bctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#09060c';
    let x = quietUnits * modPx;
    for (let i = 0; i < units.length; i++) {
      const barW = units[i] * modPx;
      if (i % 2 === 0) bctx.fillRect(x, 6, barW, h - 12);
      x += barW;
    }
  };

  renderModalQR(activeTarget);
  renderModalBarcode();

  const openPassModal = () => {
    if (modalOpen) return;
    modalOpen = true;
    prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('lanyard-pass-open');
    passModal.classList.add('is-open');
    closeBtnEl?.focus({ preventScroll: true });
  };

  const closePassModal = () => {
    if (!modalOpen) return;
    modalOpen = false;
    passModal.classList.remove('is-open');
    document.body.classList.remove('lanyard-pass-open');
    document.body.style.overflow = prevBodyOverflow;
  };

  const onPassModalKeyDown = (e) => {
    if (e.key === 'Escape' && modalOpen) closePassModal();
  };
  document.addEventListener('keydown', onPassModalKeyDown);

  passModal.querySelectorAll('[data-pass-close]').forEach((el) => {
    el.addEventListener('click', closePassModal);
  });
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = passTargets.find((t) => t.id === btn.getAttribute('data-pass-tab'));
      if (found) renderModalQR(found);
    });
  });
  copyBtnEl?.addEventListener('click', async () => {
    try {
      await navigator.clipboard?.writeText(activeTarget.url);
      clearTimeout(copyTimer);
      copyBtnEl.textContent = 'Copied!';
      copyTimer = setTimeout(() => {
        copyBtnEl.textContent = activeTarget.openable ? 'Copy Link' : 'Copy vCard';
      }, 1600);
    } catch {}
  });

  const passBtn = controls.querySelector('[data-lanyard-pass]');
  passBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    openPassModal();
  });

  const cleanupPassModal = () => {
    closePassModal();
    clearTimeout(copyTimer);
    document.removeEventListener('keydown', onPassModalKeyDown);
    passModal.remove();
  };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch {
    renderer = null;
  }

  if (!renderer) {
    wrap.innerHTML = `
      <div class="lanyard-fallback">
        <img src="${opts.frontUrl}" alt="${opts.name}" decoding="async" />
      </div>
    `;
    controls.querySelector('[data-lanyard-contact]')?.addEventListener('click', (e) => opts.onContactClick?.(e));
    return {
      destroy: () => {
        cleanupPassModal();
        container.innerHTML = '';
      }
    };
  }

  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy?.() || 8);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 490 / 625, 0.1, 40);
  camera.position.set(0, 0.05, 10.25);

  // Rich 3-point studio lighting + crimson rim accent with crisp bright front illumination
  const hemi = new THREE.HemisphereLight(0xffffff, 0x180812, 1.64);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
  keyLight.position.set(2.4, 3.8, 7.0);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0xff2d55, 4.2, 14);
  rimLight.position.set(-3.2, -0.6, 3.6);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0x00f0ff, 1.8, 12);
  fillLight.position.set(3.4, 1.6, 2.8);
  scene.add(fillLight);

  // ── Rounded 3D Extruded Badge Assembly + Generous Hanging Ribbon ─────
  const CARD_W = 2.62;
  const CARD_H = 3.49;
  const CARD_R = 0.17;
  const CARD_D = 0.046;

  const cardGroup = new THREE.Group();
  const anchorTop = new THREE.Vector3(0, 2.48, 0);
  const restPivotY = 1.28;
  const strapRestLen = anchorTop.y - restPivotY;

  cardGroup.position.set(0, restPivotY - CARD_H * 0.5, 0);
  scene.add(cardGroup);

  // Card metallic/carbon rim shell
  const bodyShape = createCardShape(CARD_W, CARD_H, CARD_R);
  const bodyGeom = new THREE.ExtrudeGeometry(bodyShape, {
    depth: CARD_D,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    curveSegments: 24
  });
  bodyGeom.translate(0, 0, -CARD_D * 0.5);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1b1721,
    roughness: 0.30,
    metalness: 0.78
  });
  const bodyMesh = new THREE.Mesh(bodyGeom, bodyMat);
  cardGroup.add(bodyMesh);

  // Front & Back crisp ultra-res canvases (1536 x 2052 matches 2.62 : 3.49 ratio cleanly)
  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = 1536;
  frontCanvas.height = 2052;
  const backCanvas = document.createElement('canvas');
  backCanvas.width = 1536;
  backCanvas.height = 2052;

  const frontTex = new THREE.CanvasTexture(frontCanvas);
  frontTex.colorSpace = THREE.SRGBColorSpace;
  frontTex.minFilter = THREE.LinearMipmapLinearFilter;
  frontTex.magFilter = THREE.LinearFilter;
  frontTex.generateMipmaps = true;
  frontTex.anisotropy = maxAniso;

  const backTex = new THREE.CanvasTexture(backCanvas);
  backTex.colorSpace = THREE.SRGBColorSpace;
  backTex.minFilter = THREE.LinearMipmapLinearFilter;
  backTex.magFilter = THREE.LinearFilter;
  backTex.generateMipmaps = true;
  backTex.anisotropy = maxAniso;

  // Unlit, toneMapped=false card faces render 100% true-to-original normal photos & razor-crisp text,
  // while the metallic bezel, steel clasp, and lanyard ribbon keep full 3D ACES studio lighting.
  const faceGeom = createNormalizedFaceGeometry(CARD_W, CARD_H, CARD_R);
  const frontMat = new THREE.MeshBasicMaterial({
    map: frontTex,
    toneMapped: false
  });
  const backMat = new THREE.MeshBasicMaterial({
    map: backTex,
    toneMapped: false
  });

  const frontMesh = new THREE.Mesh(faceGeom, frontMat);
  frontMesh.position.z = CARD_D * 0.5 + 0.0165;
  cardGroup.add(frontMesh);

  const backMesh = new THREE.Mesh(faceGeom, backMat);
  backMesh.position.z = -(CARD_D * 0.5 + 0.0165);
  backMesh.rotation.y = Math.PI;
  cardGroup.add(backMesh);

  // ── Brushed Steel Clasp & Swivel Hardware (top of card) ───────────────
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4de,
    roughness: 0.20,
    metalness: 0.92
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x26222c,
    roughness: 0.34,
    metalness: 0.85
  });

  const claspGroup = new THREE.Group();
  claspGroup.position.set(0, CARD_H * 0.5 + 0.04, 0);
  cardGroup.add(claspGroup);

  const grommetGeom = new THREE.TorusGeometry(0.085, 0.019, 12, 24);
  const grommetMesh = new THREE.Mesh(grommetGeom, chromeMat);
  grommetMesh.position.set(0, -0.04, 0);
  claspGroup.add(grommetMesh);

  const clampGeom = new THREE.BoxGeometry(0.35, 0.19, 0.095);
  const clampMesh = new THREE.Mesh(clampGeom, darkMetalMat);
  clampMesh.position.set(0, 0.08, 0);
  claspGroup.add(clampMesh);

  const collarGeom = new THREE.CylinderGeometry(0.13, 0.15, 0.095, 20);
  const collarMesh = new THREE.Mesh(collarGeom, chromeMat);
  collarMesh.position.set(0, 0.19, 0);
  claspGroup.add(collarMesh);

  // Crimson rivet accent on metal clasp
  const rivetGeom = new THREE.CylinderGeometry(0.034, 0.034, 0.104, 16);
  rivetGeom.rotateX(Math.PI * 0.5);
  const rivetMat = new THREE.MeshStandardMaterial({ color: 0xff2d55, roughness: 0.28, metalness: 0.55 });
  const rivetMesh = new THREE.Mesh(rivetGeom, rivetMat);
  rivetMesh.position.set(0, 0.08, 0);
  claspGroup.add(rivetMesh);

  // ── Verlet Lanyard Ribbon Strip (tracks dynamic top attachment cleanly) ──
  const ROPE_NODES = 11;
  const ropePos = [];
  const ropePrev = [];
  for (let i = 0; i < ROPE_NODES; i++) {
    const t = i / (ROPE_NODES - 1);
    const p = new THREE.Vector3(0, THREE.MathUtils.lerp(anchorTop.y, restPivotY + 0.21, t), 0);
    ropePos.push(p.clone());
    ropePrev.push(p.clone());
  }

  const STRAP_W = 0.31;
  const STRAP_SEGS = 18;
  const strapPositions = new Float32Array((STRAP_SEGS + 1) * 2 * 3);
  const strapUvs = new Float32Array((STRAP_SEGS + 1) * 2 * 2);
  const strapIndices = [];
  for (let i = 0; i <= STRAP_SEGS; i++) {
    const v = i / STRAP_SEGS;
    strapUvs[i * 4] = 0;
    strapUvs[i * 4 + 1] = v;
    strapUvs[i * 4 + 2] = 1;
    strapUvs[i * 4 + 3] = v;
    if (i < STRAP_SEGS) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      strapIndices.push(a, b, c, b, d, c);
    }
  }
  const strapGeom = new THREE.BufferGeometry();
  strapGeom.setAttribute('position', new THREE.BufferAttribute(strapPositions, 3));
  strapGeom.setAttribute('uv', new THREE.BufferAttribute(strapUvs, 2));
  strapGeom.setIndex(strapIndices);

  const strapTex = createLanyardTexture(maxAniso);
  const strapMat = new THREE.MeshStandardMaterial({
    map: strapTex,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.08
  });
  const strapMesh = new THREE.Mesh(strapGeom, strapMat);
  scene.add(strapMesh);

  // Physics & gesture state
  const state = {
    x: 0,
    y: restPivotY - CARD_H * 0.5,
    vx: 0,
    vy: 0,
    targetYaw: 0,
    yaw: 0,
    yawVel: 0,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    hoverX: 0,
    hoverY: 0,
    hovering: false,
    dragging: false,
    pointerId: null,
    downX: 0,
    downY: 0,
    lastX: 0,
    lastY: 0,
    dragLocked: false,
    flipped: false
  };

  let alive = true;
  let visible = false;
  let raf = 0;
  let lastTime = 0;
  let idleFrames = 0;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const flipBtn = controls.querySelector('[data-lanyard-flip]');
  const flipLabel = controls.querySelector('[data-flip-label]');
  const contactBtn = controls.querySelector('[data-lanyard-contact]');

  const updateFlipLabel = () => {
    const isBack = Math.round(state.targetYaw / Math.PI) % 2 !== 0;
    state.flipped = isBack;
    if (flipLabel) {
      flipLabel.textContent = isBack ? 'View Photo ID' : 'View 3D Avatar';
    }
  };

  const triggerFlip = (dir = 1) => {
    state.targetYaw += Math.PI * dir;
    state.yawVel += dir * 3.8;
    state.vx += dir * 0.22;
    idleFrames = 0;
    updateFlipLabel();
    wake();
  };

  const updateStrapGeometry = () => {
    // Re-orient card group first to know world clasp position
    cardGroup.position.set(state.x, state.y, 0);
    cardGroup.rotation.set(state.pitch, state.yaw, state.roll);
    cardGroup.updateMatrixWorld();

    const claspWorld = new THREE.Vector3(0, CARD_H * 0.5 + 0.25, 0).applyMatrix4(cardGroup.matrixWorld);
    ropePos[0].copy(anchorTop);
    ropePos[ROPE_NODES - 1].copy(claspWorld);

    const segLen = strapRestLen / (ROPE_NODES - 1);
    for (let iter = 0; iter < 5; iter++) {
      ropePos[0].copy(anchorTop);
      ropePos[ROPE_NODES - 1].copy(claspWorld);
      for (let i = 0; i < ROPE_NODES - 1; i++) {
        const a = ropePos[i];
        const b = ropePos[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dy, dz) || 0.0001;
        const diff = (dist - segLen) / dist;
        if (i === 0) {
          b.x -= dx * diff;
          b.y -= dy * diff;
          b.z -= dz * diff;
        } else if (i + 1 === ROPE_NODES - 1) {
          a.x += dx * diff;
          a.y += dy * diff;
          a.z += dz * diff;
        } else {
          a.x += dx * diff * 0.5;
          a.y += dy * diff * 0.5;
          a.z += dz * diff * 0.5;
          b.x -= dx * diff * 0.5;
          b.y -= dy * diff * 0.5;
          b.z -= dz * diff * 0.5;
        }
      }
    }

    const curve = new THREE.CatmullRomCurve3(ropePos);
    const pts = curve.getPoints(STRAP_SEGS);
    const cardNormal = new THREE.Vector3(0, 0, 1).applyEuler(cardGroup.rotation);
    const maxYawTwist = THREE.MathUtils.clamp(Math.sin(state.yaw) * 0.42, -0.42, 0.42);
    const roll = state.roll;

    const posAttr = strapGeom.attributes.position;
    for (let i = 0; i <= STRAP_SEGS; i++) {
      const t = i / STRAP_SEGS;
      const p = pts[i];
      // Cylindrical ribbon curl & swing roll — preserves full strap width cleanly across 360-deg spins
      const segYaw = maxYawTwist * t;
      const segRoll = roll * t;
      const side = new THREE.Vector3(
        Math.cos(segYaw) * Math.cos(segRoll),
        Math.sin(segRoll),
        -Math.sin(segYaw)
      ).normalize();
      const hw = STRAP_W * 0.5;
      const offsetZ = cardNormal.z * 0.008 * t;
      posAttr.setXYZ(i * 2, p.x - side.x * hw, p.y - side.y * hw, p.z - side.z * hw + offsetZ);
      posAttr.setXYZ(i * 2 + 1, p.x + side.x * hw, p.y + side.y * hw, p.z + side.z * hw + offsetZ);
    }
    posAttr.needsUpdate = true;
    strapGeom.computeVertexNormals();
  };

  const renderFrame = (now) => {
    raf = 0;
    if (!alive || !visible || document.hidden) return;

    const dt = lastTime ? Math.min(0.033, Math.max(0.004, (now - lastTime) / 1000)) : 0.016;
    lastTime = now;

    // Verlet air integration on interior strap nodes
    for (let i = 1; i < ROPE_NODES - 1; i++) {
      const cur = ropePos[i];
      const prev = ropePrev[i];
      const vx = (cur.x - prev.x) * 0.92;
      const vy = (cur.y - prev.y) * 0.92;
      const vz = (cur.z - prev.z) * 0.92;
      prev.copy(cur);
      cur.x += vx;
      cur.y += vy - 6.5 * dt * dt;
      cur.z += vz;
    }

    const restY = restPivotY - CARD_H * 0.5;
    if (!state.dragging) {
      const subtleHoverYaw = state.hovering ? state.hoverX * 0.28 : 0;
      const subtleHoverPitch = state.hovering ? -state.hoverY * 0.20 : 0;
      const swingTargetX = state.hovering ? state.hoverX * 0.14 : 0;

      // Damped spring back to natural hanging equilibrium
      state.vx += (swingTargetX - state.x) * 28 * dt - state.vx * 5.2 * dt;
      state.vy += (restY - state.y) * 32 * dt - state.vy * 6.0 * dt;
      state.x += state.vx * dt;
      state.y += state.vy * dt;

      const yawGoal = state.targetYaw + subtleHoverYaw;
      state.yawVel += (yawGoal - state.yaw) * 38 * dt - state.yawVel * 7.2 * dt;
      state.yaw += state.yawVel * dt;

      const pitchGoal = subtleHoverPitch;
      state.pitchVel += (pitchGoal - state.pitch) * 34 * dt - state.pitchVel * 7.0 * dt;
      state.pitch += state.pitchVel * dt;

      // Pendulum roll tilts cleanly proportional to horizontal displacement + velocity
      const targetRoll = THREE.MathUtils.clamp(-state.x * 0.16 - state.vx * 0.04, -0.45, 0.45);
      state.roll += (targetRoll - state.roll) * Math.min(1, dt * 12);
    } else {
      state.roll += (THREE.MathUtils.clamp(-state.x * 0.18, -0.48, 0.48) - state.roll) * Math.min(1, dt * 14);
    }

    // Dynamic highlight follows card motion
    keyLight.position.x = 3.0 + state.hoverX * 2.2 + state.x * 1.4;
    keyLight.position.y = 4.2 - state.hoverY * 1.8;

    updateStrapGeometry();

    // Keep exact 1.0 natural brightness near rest/hover; gently shade only at steep mid-spin angles
    const absCos = Math.abs(Math.cos(state.yaw));
    const faceShade = absCos > 0.94 ? 1.0 : THREE.MathUtils.clamp(0.76 + (absCos / 0.94) * 0.24, 0.76, 1.0);
    frontMat.color.setScalar(faceShade);
    backMat.color.setScalar(faceShade);

    renderer.render(scene, camera);

    const kinetic =
      Math.abs(state.vx) +
      Math.abs(state.vy) +
      Math.abs(state.yawVel) +
      Math.abs(state.pitchVel) +
      Math.abs(state.x) +
      Math.abs(state.y - restY) +
      Math.abs(state.yaw - state.targetYaw);

    if (state.dragging || state.hovering || kinetic > 0.004) {
      idleFrames = 0;
      raf = requestAnimationFrame(renderFrame);
    } else if (++idleFrames < 4) {
      raf = requestAnimationFrame(renderFrame);
    }
  };

  const wake = () => {
    idleFrames = 0;
    if (!raf && alive && visible && !document.hidden) {
      lastTime = performance.now();
      raf = requestAnimationFrame(renderFrame);
    }
  };

  const syncSize = () => {
    if (!alive) return;
    const w = Math.max(240, wrap.clientWidth || 460);
    const h = Math.max(360, wrap.clientHeight || 625);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Ensure balanced card + swing clearance fit horizontally on narrower viewports
    const fovForWidth = THREE.MathUtils.radToDeg(2 * Math.atan(1.68 / (10.25 * camera.aspect)));
    camera.fov = Math.max(26, fovForWidth);
    camera.updateProjectionMatrix();
    updateStrapGeometry();

    // Keep exact 1.0 natural brightness near rest/hover; gently shade only at steep mid-spin angles
    const absCos = Math.abs(Math.cos(state.yaw));
    const faceShade = absCos > 0.94 ? 1.0 : THREE.MathUtils.clamp(0.76 + (absCos / 0.94) * 0.24, 0.76, 1.0);
    frontMat.color.setScalar(faceShade);
    backMat.color.setScalar(faceShade);

    renderer.render(scene, camera);
  };

  // Paint fallback / initial textures immediately, then crisp photos on async load
  paintFrontTexture(frontCanvas, null, null, opts);
  paintBackTexture(backCanvas, null);
  frontTex.needsUpdate = true;
  backTex.needsUpdate = true;

  Promise.all([
    loadImageSafe(opts.frontUrl),
    loadImageSafe(opts.miniAvatarUrl),
    loadImageSafe(opts.cartoonAvatarUrl),
    document.fonts?.ready?.catch(() => {}) || Promise.resolve()
  ]).then(([frontImg, miniImg, cartoonImg]) => {
    if (!alive) return;
    paintFrontTexture(frontCanvas, frontImg, miniImg, opts);
    frontTex.needsUpdate = true;
    requestAnimationFrame(() => {
      if (!alive) return;
      paintBackTexture(backCanvas, cartoonImg);
      backTex.needsUpdate = true;
      requestAnimationFrame(() => {
        if (!alive) return;
        syncSize();
        wake();
      });
    });
  });

  // Pointer drag, spin & click-to-flip handlers (scroll-friendly on touch!)
  const onPointerDown = (e) => {
    state.pointerId = e.pointerId;
    state.downX = e.clientX;
    state.downY = e.clientY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.dragLocked = e.pointerType === 'mouse';
    if (e.pointerType === 'mouse') {
      state.dragging = true;
      wrap.classList.add('is-dragging');
      wrap.setPointerCapture?.(e.pointerId);
    }
    wake();
  };

  const onPointerMove = (e) => {
    const rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    state.hoverX = THREE.MathUtils.clamp(nx, -1, 1);
    state.hoverY = THREE.MathUtils.clamp(ny, -1, 1);

    if (state.pointerId === e.pointerId) {
      const totalDx = e.clientX - state.downX;
      const totalDy = e.clientY - state.downY;
      if (!state.dragLocked && e.pointerType !== 'mouse') {
        if (Math.abs(totalDx) > 8 && Math.abs(totalDx) > Math.abs(totalDy) * 1.15) {
          state.dragLocked = true;
          state.dragging = true;
          wrap.classList.add('is-dragging');
          wrap.setPointerCapture?.(e.pointerId);
        }
      }
      if (state.dragging) {
        const dx = e.clientX - state.lastX;
        const dy = e.clientY - state.lastY;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        const restY = restPivotY - CARD_H * 0.5;
        state.x = THREE.MathUtils.clamp(state.x + dx * 0.0085, -1.25, 1.25);
        state.y = THREE.MathUtils.clamp(state.y - dy * 0.0075, restY - 0.65, restY + 0.55);
        state.yaw += dx * 0.018;
        state.pitch = THREE.MathUtils.clamp(state.pitch + dy * 0.004, -0.35, 0.35);
        state.vx = dx * 0.08;
        state.vy = -dy * 0.06;
        state.yawVel = dx * 0.25;
      }
    } else if (e.pointerType === 'mouse') {
      state.hovering = true;
    }
    wake();
  };

  const releaseDrag = (e) => {
    if (state.pointerId !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - state.downX, e.clientY - state.downY);
    const wasDragging = state.dragging;
    state.dragging = false;
    state.dragLocked = false;
    state.pointerId = null;
    wrap.classList.remove('is-dragging');
    try { wrap.releasePointerCapture?.(e.pointerId); } catch {}

    if (moved < 6) {
      triggerFlip(1);
      return;
    }

    if (wasDragging) {
      // Snap cleanly to the nearest half-turn face based on current yaw + flick momentum
      const projected = state.yaw + state.yawVel * 0.14;
      state.targetYaw = Math.round(projected / Math.PI) * Math.PI;
      updateFlipLabel();
      wake();
    }
  };

  const onPointerEnter = (e) => {
    if (e.pointerType === 'mouse') {
      state.hovering = true;
      wake();
    }
  };

  const onPointerLeave = (e) => {
    if (e.pointerType === 'mouse' && !state.dragging) {
      state.hovering = false;
      wake();
    }
  };

  wrap.addEventListener('pointerdown', onPointerDown, { passive: true });
  wrap.addEventListener('pointermove', onPointerMove, { passive: true });
  wrap.addEventListener('pointerup', releaseDrag);
  wrap.addEventListener('pointercancel', releaseDrag);
  wrap.addEventListener('pointerenter', onPointerEnter, { passive: true });
  wrap.addEventListener('pointerleave', onPointerLeave, { passive: true });

  flipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerFlip(1);
  });
  contactBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    opts.onContactClick?.(e);
  });

  const resizeObserver = new ResizeObserver(syncSize);
  resizeObserver.observe(wrap);

  let hasIntroSwung = false;
  const intersection = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) {
      syncSize();
      if (!hasIntroSwung && !reducedMotion) {
        hasIntroSwung = true;
        // Subtle lifelike pendulum sway on first reveal so visitor sees hanging motion
        state.vx = 0.85;
        state.yawVel = 0.95;
      }
      wake();
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }, { rootMargin: '140px 0px' });
  intersection.observe(wrap);

  const initRect = wrap.getBoundingClientRect();
  if (initRect.top < window.innerHeight + 140 && initRect.bottom > -140) {
    visible = true;
  }

  const onVis = () => { if (visible && !document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVis);

  syncSize();
  wake();

  return {
    root: stage,
    flip: () => triggerFlip(1),
    destroy: () => {
      alive = false;
      cancelAnimationFrame(raf);
      cleanupPassModal();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      wrap.removeEventListener('pointerdown', onPointerDown);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerup', releaseDrag);
      wrap.removeEventListener('pointercancel', releaseDrag);
      wrap.removeEventListener('pointerenter', onPointerEnter);
      wrap.removeEventListener('pointerleave', onPointerLeave);
      bodyGeom.dispose();
      bodyMat.dispose();
      faceGeom.dispose();
      frontMat.dispose();
      backMat.dispose();
      frontTex.dispose();
      backTex.dispose();
      strapGeom.dispose();
      strapMat.dispose();
      strapTex.dispose();
      grommetGeom.dispose();
      clampGeom.dispose();
      collarGeom.dispose();
      rivetGeom.dispose();
      chromeMat.dispose();
      darkMetalMat.dispose();
      rivetMat.dispose();
      renderer.dispose();
      container.innerHTML = '';
    }
  };
}

export default mountLanyardCard;
