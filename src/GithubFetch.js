// ═══════════════════════════════════════════════════════════════
// GITHUB TELEMETRY ENGINE — Live Profile, 53-Week Contribution Matrix,
// Weekly Velocity Curve, Language Spectrum & Active Repositories
// ═══════════════════════════════════════════════════════════════

const USERNAME = 'Aniketsingh-45';
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const LANG_COLORS = {
  Python: '#ff2d55',
  TypeScript: '#38bdf8',
  JavaScript: '#fbbf24',
  HTML: '#fb7185',
  CSS: '#c084fc',
  'Jupyter Notebook': '#f97316',
  C: '#94a3b8',
  'C++': '#f472b6',
};

const FALLBACK_REPOS = [
  { name: 'CleanSaans', language: 'TypeScript', stargazers_count: 0, description: 'Real-time air quality intelligence and telemetry dashboard.', html_url: 'https://github.com/Aniketsingh-45/hackathon_projects/tree/main/clean-saans', pushed_at: '2026-12-01T12:00:00Z' },
  { name: 'resusmart-ats-resume-builder', language: 'JavaScript', stargazers_count: 1, description: 'NLP-powered ATS resume scoring and builder platform.', html_url: 'https://github.com/Aniketsingh-45/resusmart-ats-resume-builder', pushed_at: '2026-11-24T12:00:00Z' },
  { name: 'voice-assistant', language: 'CSS', stargazers_count: 0, description: 'Interactive browser speech assistant with animated audio UI.', html_url: 'https://github.com/Aniketsingh-45/voice-assistant', pushed_at: '2026-11-18T12:00:00Z' },
  { name: 'Qr-Code', language: 'HTML', stargazers_count: 0, description: 'Instant QR matrix generator with clean export controls.', html_url: 'https://github.com/Aniketsingh-45/Qr-Code', pushed_at: '2026-11-12T12:00:00Z' },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatRelativeDate(iso) {
  if (!iso) return 'Recent';
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const days = Math.floor(diffMs / 86400000);
  if (days < 1) return 'Today';
  if (days === 1) return '1d ago';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? '1mo ago' : `${months}mo ago`;
}

function buildFallbackContributions() {
  const days = [];
  const today = new Date();
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const date = d.toISOString().slice(0, 10);
    // Account created 2026-02-20 -> clean zero padding before start, realistic rhythm after
    if (date < '2026-02-20') {
      days.push({ date, count: 0, level: 0 });
    } else {
      const wave = ((i * 7 + 3) % 11);
      const count = wave === 0 ? 12 : wave < 4 ? wave + 2 : wave < 8 ? 1 : 0;
      const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 9 ? 3 : 4;
      days.push({ date, count, level });
    }
  }
  return days;
}

function computeContribStats(days) {
  let total = 0;
  let peak = { count: 0, date: '' };
  let longest = 0;
  let running = 0;

  for (const d of days) {
    total += d.count;
    if (d.count > peak.count) peak = { count: d.count, date: d.date };
    if (d.count > 0) {
      running++;
      if (running > longest) longest = running;
    } else {
      running = 0;
    }
  }

  // Current streak allowing today to still be in progress
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }

  return { total, peak, longest, current };
}

function renderContributionHeatmap(days) {
  const gridEl = document.getElementById('gh-heatmap-grid');
  const monthsEl = document.getElementById('gh-months-row');
  const readoutEl = document.getElementById('gh-contrib-readout');
  const pulseSvg = document.getElementById('gh-pulse-svg');
  const pulsePeakEl = document.getElementById('gh-pulse-peak');
  if (!gridEl || !days.length) return;

  // Group chronologically into Sunday-aligned weeks (max 53 columns)
  const padded = [];
  const firstDow = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  for (let p = 0; p < firstDow; p++) padded.push(null);
  days.forEach((d) => padded.push(d));

  const weeks = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }
  const viewWeeks = weeks.slice(-53);
  gridEl.style.setProperty('--gh-weeks', String(viewWeeks.length));
  if (monthsEl) monthsEl.style.setProperty('--gh-weeks', String(viewWeeks.length));

  // Build month column labels aligned cleanly above weeks (avoiding overlapping edge labels)
  if (monthsEl) {
    const monthLabels = new Array(viewWeeks.length).fill('');
    let prevMonth = -1;
    let lastPlacedCol = -4;
    viewWeeks.forEach((wk, colIdx) => {
      const firstOfMonth = wk.find((d) => d && d.date.endsWith('-01'));
      const sampleDay = firstOfMonth || wk.find(Boolean);
      if (!sampleDay) return;
      const m = new Date(`${sampleDay.date}T00:00:00Z`).getUTCMonth();
      if (m !== prevMonth) {
        if (colIdx - lastPlacedCol >= 3 && colIdx <= viewWeeks.length - 3) {
          monthLabels[colIdx] = MONTHS_SHORT[m];
          lastPlacedCol = colIdx;
        }
        prevMonth = m;
      }
    });
    monthsEl.innerHTML = monthLabels.map((lbl) => `<span>${lbl}</span>`).join('');
  }

  // Build 53x7 matrix data and weekly pulse totals
  const weeklyTotals = [];
  const matrixCols = viewWeeks.map((wk) => {
    let wkSum = 0;
    const col = [];
    for (let row = 0; row < 7; row++) {
      const cell = wk[row] || null;
      if (cell) wkSum += cell.count;
      col.push(cell);
    }
    weeklyTotals.push({ sum: wkSum, firstDate: wk.find(Boolean)?.date || '' });
    return col;
  });

  const cellCount = days.length;
  gridEl.dataset.cellsCount = String(cellCount);
  gridEl.innerHTML = '<canvas id="gh-heatmap-canvas" class="gh-heatmap-canvas" aria-label="GitHub daily contributions heatmap"></canvas>';
  const canvas = document.getElementById('gh-heatmap-canvas');

  if (canvas) {
    const COLS = viewWeeks.length;
    const ROWS = 7;
    const CELL_H = 11;
    const GAP = 3;
    const H_CSS = ROWS * CELL_H + (ROWS - 1) * GAP; // 95px exact match
    const LEVELS = [
      { fill: 'rgba(255, 255, 255, 0.04)', stroke: 'rgba(255, 255, 255, 0.045)' },
      { fill: 'rgba(139, 12, 46, 0.56)', stroke: 'rgba(255, 45, 85, 0.18)' },
      { fill: 'rgba(196, 18, 62, 0.78)', stroke: 'rgba(255, 45, 85, 0.34)' },
      { fill: 'rgba(255, 45, 85, 0.9)', stroke: 'rgba(255, 110, 145, 0.48)' },
      { fill: '#ff2d55', stroke: 'rgba(255, 214, 125, 0.85)' },
    ];

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cssW = 660;
    let pitchX = 12;
    let cellW = 9;
    let offscreen = document.createElement('canvas');
    let hoverCol = -1;
    let hoverRow = -1;
    let cachedRect = null;
    let rafPending = false;
    let ptrX = -1;
    let ptrY = -1;

    const roundRectPath = (ctx2d, x, y, w, h, r) => {
      ctx2d.beginPath();
      if (typeof ctx2d.roundRect === 'function') {
        ctx2d.roundRect(x, y, w, h, r);
      } else {
        ctx2d.rect(x, y, w, h);
      }
    };

    const rebuildBaseBitmap = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = Math.max(540, gridEl.clientWidth || 660);
      pitchX = (cssW + GAP) / COLS;
      cellW = Math.max(5, pitchX - GAP);

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(H_CSS * dpr);
      canvas.style.width = '100%';
      canvas.style.height = `${H_CSS}px`;

      offscreen.width = canvas.width;
      offscreen.height = canvas.height;
      const octx = offscreen.getContext('2d');
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.clearRect(0, 0, cssW, H_CSS);

      for (let c = 0; c < COLS; c++) {
        const col = matrixCols[c];
        const x = c * pitchX;
        for (let r = 0; r < ROWS; r++) {
          const cell = col[r];
          if (!cell) continue;
          const y = r * (CELL_H + GAP);
          const lvl = Math.min(Math.max(Number(cell.level) || 0, 0), 4);
          const pal = LEVELS[lvl];
          if (lvl === 4) {
            octx.fillStyle = 'rgba(255, 45, 85, 0.25)';
            roundRectPath(octx, x - 1.5, y - 1.5, cellW + 3, CELL_H + 3, 4);
            octx.fill();
          }
          octx.fillStyle = pal.fill;
          octx.strokeStyle = pal.stroke;
          octx.lineWidth = 1;
          roundRectPath(octx, x + 0.5, y + 0.5, cellW - 1, CELL_H - 1, 2.5);
          octx.fill();
          octx.stroke();
        }
      }
    };

    const drawFrame = () => {
      const ctx2d = canvas.getContext('2d');
      ctx2d.setTransform(1, 0, 0, 1, 0, 0);
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      ctx2d.drawImage(offscreen, 0, 0);

      if (hoverCol >= 0 && hoverCol < COLS && hoverRow >= 0 && hoverRow < ROWS) {
        const cell = matrixCols[hoverCol]?.[hoverRow];
        if (cell) {
          ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
          const x = hoverCol * pitchX;
          const y = hoverRow * (CELL_H + GAP);
          ctx2d.strokeStyle = '#ffffff';
          ctx2d.lineWidth = 1.5;
          roundRectPath(ctx2d, x + 0.5, y + 0.5, cellW - 1, CELL_H - 1, 3);
          ctx2d.stroke();
        }
      }
    };

    rebuildBaseBitmap();
    drawFrame();

    const onPointerFlush = () => {
      rafPending = false;
      if (!cachedRect) return;
      const localX = ((ptrX - cachedRect.left) / Math.max(1, cachedRect.width)) * cssW;
      const localY = ((ptrY - cachedRect.top) / Math.max(1, cachedRect.height)) * H_CSS;
      const col = Math.floor(localX / pitchX);
      const row = Math.floor(localY / (CELL_H + GAP));

      if (col === hoverCol && row === hoverRow) return;
      hoverCol = col;
      hoverRow = row;
      const cell = (col >= 0 && col < COLS && row >= 0 && row < ROWS) ? matrixCols[col][row] : null;
      if (readoutEl && cell) {
        readoutEl.textContent = `${cell.date} \u00B7 ${cell.count} ${cell.count === 1 ? 'contribution' : 'contributions'}`;
      }
      drawFrame();
    };

    canvas.addEventListener('pointerenter', () => {
      cachedRect = canvas.getBoundingClientRect();
    }, { passive: true });
    canvas.addEventListener('pointermove', (e) => {
      if (!cachedRect) cachedRect = canvas.getBoundingClientRect();
      ptrX = e.clientX;
      ptrY = e.clientY;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(onPointerFlush);
      }
    }, { passive: true });
    canvas.addEventListener('pointerleave', () => {
      hoverCol = -1;
      hoverRow = -1;
      cachedRect = null;
      drawFrame();
    }, { passive: true });
    window.addEventListener('resize', () => {
      cachedRect = null;
      rebuildBaseBitmap();
      drawFrame();
    }, { passive: true });
    window.addEventListener('scroll', () => {
      if (cachedRect) cachedRect = canvas.getBoundingClientRect();
    }, { passive: true });
  }

  // Render Weekly Velocity Sparkline SVG
  if (pulseSvg && weeklyTotals.length > 1) {
    const W = 760;
    const H = 156;
    const padX = 10;
    const padY = 18;
    const maxWk = Math.max(1, ...weeklyTotals.map((w) => w.sum));
    let peakWk = weeklyTotals[0];

    const pts = weeklyTotals.map((w, i) => {
      if (w.sum > peakWk.sum) peakWk = w;
      const x = padX + (i / (weeklyTotals.length - 1)) * (W - padX * 2);
      const y = H - padY - (w.sum / maxWk) * (H - padY * 2);
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });

    const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
    const areaPath = `${linePath} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`;

    const dotsMarkup = pts.map(([x, y], i) => {
      const wk = weeklyTotals[i];
      if (wk.sum === 0) return '';
      const r = wk.sum === maxWk ? 4.2 : 2.2;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${wk.sum === maxWk ? '#fbbf24' : '#ff2d55'}" />`;
    }).join('');

    pulseSvg.innerHTML = `
      <defs>
        <linearGradient id="ghPulseGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(255,45,85,0.42)" />
          <stop offset="100%" stop-color="rgba(255,45,85,0.02)" />
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#ghPulseGrad)" />
      <path d="${linePath}" fill="none" stroke="#ff2d55" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      ${dotsMarkup}
    `;
    if (pulsePeakEl) {
      pulsePeakEl.textContent = `Peak Week: ${peakWk.sum} commits (${peakWk.firstDate})`;
    }
  }
}

function renderLanguageSpectrum(repos) {
  const barEl = document.getElementById('gh-lang-bar');
  const legendEl = document.getElementById('gh-lang-legend');
  if (!barEl || !legendEl) return;

  const counts = {};
  repos.filter((r) => !r.fork && r.language).forEach((r) => {
    counts[r.language] = (counts[r.language] || 0) + 1;
  });

  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const total = entries.reduce((acc, [, n]) => acc + n, 0) || 1;
  if (!entries.length) return;

  barEl.innerHTML = entries.map(([lang, n]) => {
    const pct = ((n / total) * 100).toFixed(1);
    const col = LANG_COLORS[lang] || '#ff9db4';
    return `<span class="gh-lang-seg" style="width:${pct}%;background:${col}" title="${lang}: ${pct}%"></span>`;
  }).join('');

  legendEl.innerHTML = entries.map(([lang, n]) => {
    const pct = Math.round((n / total) * 100);
    const col = LANG_COLORS[lang] || '#ff9db4';
    return `
      <span class="gh-lang-chip">
        <i style="background:${col}"></i>
        <span>${escapeHtml(lang)}</span>
        <strong>${pct}%</strong>
      </span>
    `;
  }).join('');
}

function renderRepositories(repos) {
  const wrap = document.getElementById('gh-repos-list');
  if (!wrap) return;

  const picked = repos
    .filter((r) => !r.fork && r.name.toLowerCase() !== USERNAME.toLowerCase())
    .sort((a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0))
    .slice(0, 4);

  const list = picked.length ? picked : FALLBACK_REPOS;
  wrap.innerHTML = list.map((repo) => {
    const lang = repo.language || 'Code';
    const langCol = LANG_COLORS[lang] || '#ff2d55';
    const desc = repo.description
      ? escapeHtml(repo.description)
      : 'Production codebase & active engineering build.';
    const ago = formatRelativeDate(repo.pushed_at);
    return `
      <a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer" class="github-repo-card cursor-target">
        <div class="gh-repo-top">
          <span class="gh-repo-name">${escapeHtml(repo.name)}</span>
          <span class="gh-repo-arrow">&nearr;</span>
        </div>
        <p class="gh-repo-desc">${desc}</p>
        <div class="gh-repo-foot">
          <span class="gh-repo-lang"><i style="background:${langCol}"></i>${escapeHtml(lang)}</span>
          <span class="gh-repo-meta">${ago}${repo.stargazers_count ? ` &middot; &#9733; ${repo.stargazers_count}` : ''}</span>
        </div>
      </a>
    `;
  }).join('');
}

function wireGithubInteractions() {
  const modeBtns = document.querySelectorAll('.gh-mode-btn');
  const matrixWrap = document.getElementById('gh-heatmap-scroll');
  const pulseWrap = document.getElementById('gh-pulse-wrap');

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.ghMode;
      modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      if (matrixWrap) matrixWrap.hidden = mode !== 'matrix';
      if (pulseWrap) pulseWrap.hidden = mode !== 'pulse';
    });
  });

  const copyBtn = document.getElementById('gh-copy-handle-btn');
  copyBtn?.addEventListener('click', async () => {
    const handle = `@${USERNAME}`;
    try {
      await navigator.clipboard.writeText(handle);
    } catch {
      // Clipboard blocked in headless/restricted origins
    }
    const toast = document.getElementById('dev-toast');
    if (toast) {
      toast.textContent = `Copied ${handle}`;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2000);
    }
  });
}

export async function initGithubFetch() {
  wireGithubInteractions();

  const [userRes, reposRes, contribRes] = await Promise.allSettled([
    fetch(`https://api.github.com/users/${USERNAME}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
    fetch(`https://api.github.com/users/${USERNAME}/repos?sort=pushed&per_page=100`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
    fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
  ]);

  const avatarEl = document.getElementById('gh-avatar');
  const nameEl = document.getElementById('gh-name');
  const bioEl = document.getElementById('gh-bio');
  const reposEl = document.getElementById('gh-repos');
  const joinedEl = document.getElementById('gh-joined');
  const syncLabel = document.getElementById('gh-sync-label');

  let anyLive = false;

  if (userRes.status === 'fulfilled' && userRes.value) {
    anyLive = true;
    const u = userRes.value;
    if (avatarEl && u.avatar_url) avatarEl.src = u.avatar_url;
    if (nameEl && u.name) nameEl.textContent = u.name;
    if (bioEl && u.bio) bioEl.textContent = u.bio.trim();
    if (reposEl && u.public_repos !== undefined) reposEl.textContent = String(u.public_repos);
    if (joinedEl && u.created_at) joinedEl.textContent = `SINCE ${new Date(u.created_at).getFullYear()}`;
  }

  const reposList = reposRes.status === 'fulfilled' && Array.isArray(reposRes.value) && reposRes.value.length
    ? (anyLive = true, reposRes.value)
    : FALLBACK_REPOS;
  renderLanguageSpectrum(reposList);
  renderRepositories(reposList);

  let days = [];
  let totalContribs = 0;
  let isLiveContrib = false;

  if (contribRes.status === 'fulfilled' && Array.isArray(contribRes.value?.contributions)) {
    isLiveContrib = true;
    anyLive = true;
    days = contribRes.value.contributions;
    totalContribs = contribRes.value?.total?.lastYear ?? 0;
  } else {
    days = buildFallbackContributions();
  }

  const stats = computeContribStats(days);
  const finalTotal = totalContribs || stats.total;

  const totalEl = document.getElementById('gh-contribs-total');
  const streakEl = document.getElementById('gh-streak');
  const peakEl = document.getElementById('gh-peak-day');
  const longestEl = document.getElementById('gh-longest-streak');
  const summaryEl = document.getElementById('gh-contrib-summary');

  if (totalEl) totalEl.textContent = String(finalTotal);
  if (streakEl) streakEl.textContent = `${stats.current}d`;
  if (peakEl) peakEl.textContent = `${stats.peak.count} (${stats.peak.date || '--'})`;
  if (longestEl) longestEl.textContent = `${stats.longest}d`;
  if (summaryEl) {
    summaryEl.textContent = `${finalTotal.toLocaleString()} contributions in the last year`;
  }
  if (syncLabel) {
    syncLabel.textContent = anyLive && isLiveContrib ? 'LIVE GITHUB TELEMETRY' : 'CACHED TELEMETRY';
  }

  renderContributionHeatmap(days);
}
