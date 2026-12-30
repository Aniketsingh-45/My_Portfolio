// Pure-JS ISO-18004 QR Code (Byte mode, ECC Level M, Versions 1..6) & Code 128B Barcode encoders

// ── CODE 128B BARCODE ──────────────────────────────────────────────────
const CODE128_PATTERNS = [
  '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
  '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
  '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
  '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
  '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
  '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
  '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
  '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
  '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
  '114131','311141','411131','211412','211214','211232','2331112'
];

/** Returns array of bar widths starting on a dark bar (alternating bar/space). */
export function encodeCode128B(text) {
  const clean = String(text || 'AS-045-2026').replace(/[^\x20-\x7e]/g, '-');
  const codes = [104]; // Start Code B
  let checksum = 104;
  for (let i = 0; i < clean.length; i++) {
    const val = clean.charCodeAt(i) - 32;
    codes.push(val);
    checksum += val * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop pattern

  const widths = [];
  for (const sym of codes) {
    const pat = CODE128_PATTERNS[sym] || CODE128_PATTERNS[0];
    for (let i = 0; i < pat.length; i++) widths.push(Number(pat[i]));
  }
  return widths;
}

// ── QR CODE GENERATOR (ISO-18004, Byte Mode, ECC Level M, Ver 1..9) ────
const QR_VER_M = [
  null,
  { size: 21, totalCodewords: 26, dataCodewords: 16, ecPerBlock: 10, blocks: 1, align: [], verBits: 0 },
  { size: 25, totalCodewords: 44, dataCodewords: 28, ecPerBlock: 16, blocks: 1, align: [6, 18], verBits: 0 },
  { size: 29, totalCodewords: 70, dataCodewords: 44, ecPerBlock: 26, blocks: 1, align: [6, 22], verBits: 0 },
  { size: 33, totalCodewords: 100, dataCodewords: 64, ecPerBlock: 18, blocks: 2, align: [6, 26], verBits: 0 },
  { size: 37, totalCodewords: 134, dataCodewords: 86, ecPerBlock: 24, blocks: 2, align: [6, 30], verBits: 0 },
  { size: 41, totalCodewords: 172, dataCodewords: 108, ecPerBlock: 16, blocks: 4, align: [6, 34], verBits: 0 },
  { size: 45, totalCodewords: 196, dataCodewords: 124, ecPerBlock: 18, blocks: 4, align: [6, 22, 38], verBits: 0x7c94 },
  { size: 49, totalCodewords: 242, dataCodewords: 154, ecPerBlock: 22, blocks: 4, align: [6, 24, 42], verBits: 0x85bc },
  { size: 53, totalCodewords: 292, dataCodewords: 182, ecPerBlock: 22, blocks: 5, align: [6, 26, 46], verBits: 0x9a99 }
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function computeFormatBits(maskIdx) {
  // ECC Level M indicator = 0b00, concatenated with 3-bit mask => 5 bits
  const data = maskIdx;
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function buildCodewords(bytes, spec) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8); // Ver 1..9 byte count is 8 bits
  for (const b of bytes) pushBits(b, 8);

  const maxBits = spec.dataCodewords * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    dataBytes.push(val);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (dataBytes.length < spec.dataCodewords) {
    dataBytes.push(padBytes[pi++ % 2]);
  }

  // Split into RS blocks & interleave
  const blockSize = Math.floor(spec.dataCodewords / spec.blocks);
  const extraBlocks = spec.dataCodewords % spec.blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let b = 0; b < spec.blocks; b++) {
    const len = blockSize + (b >= spec.blocks - extraBlocks ? 1 : 0);
    const slice = dataBytes.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeEcc(slice, spec.ecPerBlock));
  }

  const out = [];
  const maxDataLen = blockSize + (extraBlocks > 0 ? 1 : 0);
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      if (i < dataBlocks[b].length) out.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      out.push(ecBlocks[b][i]);
    }
  }
  return out;
}

function createBaseMatrix(spec) {
  const N = spec.size;
  const mod = Array.from({ length: N }, () => new Int8Array(N)); // 0/1
  const fixed = Array.from({ length: N }, () => new Uint8Array(N)); // 1 = reserved

  const setFixed = (r, c, v) => {
    if (r >= 0 && c >= 0 && r < N && c < N) {
      mod[r][c] = v ? 1 : 0;
      fixed[r][c] = 1;
    }
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || c < 0 || r >= N || c >= N) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isEdge = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFixed(r, c, inOuter && (isEdge || isCore) ? 1 : 0);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  // Alignment patterns
  const align = spec.align;
  for (const ar of align) {
    for (const ac of align) {
      if ((ar <= 8 && ac <= 8) || (ar <= 8 && ac >= N - 9) || (ar >= N - 9 && ac <= 8)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setFixed(ar + dr, ac + dc, dark ? 1 : 0);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < N - 8; i++) {
    setFixed(6, i, i % 2 === 0 ? 1 : 0);
    setFixed(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Dark module & format placeholders
  setFixed(N - 8, 8, 1);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFixed(8, i, 0);
      setFixed(i, 8, 0);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFixed(8, N - 1 - i, 0);
    if (i < 7) setFixed(N - 1 - i, 8, 0);
  }

  // Version information blocks (required for Version >= 7)
  if (spec.verBits) {
    for (let i = 0; i < 18; i++) {
      const bit = (spec.verBits >> i) & 1;
      setFixed(Math.floor(i / 3), (i % 3) + N - 11, bit);
      setFixed((i % 3) + N - 11, Math.floor(i / 3), bit);
    }
  }

  return { mod, fixed, setFixed };
}

function applyFormat(mod, N, maskIdx) {
  const fmt = computeFormatBits(maskIdx);
  for (let i = 0; i < 15; i++) {
    const bit = (fmt >> i) & 1;
    // Copy 1 (vertical down col 8, corner, then horizontal left skipping timing col 6)
    if (i < 6) mod[i][8] = bit;
    else if (i < 8) mod[i + 1][8] = bit;
    else if (i === 8) mod[8][7] = bit;
    else mod[8][14 - i] = bit;

    // Copy 2 (horizontal right row 8, then vertical bottom-left col 8)
    if (i < 8) mod[8][N - 1 - i] = bit;
    else mod[N - 15 + i][8] = bit;
  }
}

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
];

function scoreMatrix(m) {
  const N = m.length;
  let score = 0;
  // Rule 1: adjacent runs >= 5
  for (let r = 0; r < N; r++) {
    let run = 1;
    for (let c = 1; c < N; c++) {
      if (m[r][c] === m[r][c - 1]) {
        if (++run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let c = 0; c < N; c++) {
    let run = 1;
    for (let r = 1; r < N; r++) {
      if (m[r][c] === m[r - 1][c]) {
        if (++run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < N - 1; r++) {
    for (let c = 0; c < N - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
    }
  }
  // Rule 3: finder-like pattern 1011101 + 4 white
  const patA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const patB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c <= N - 11; c++) {
      let okA = true, okB = true, okCA = true, okCB = true;
      for (let k = 0; k < 11; k++) {
        if (m[r][c + k] !== patA[k]) okA = false;
        if (m[r][c + k] !== patB[k]) okB = false;
        if (m[c + k][r] !== patA[k]) okCA = false;
        if (m[c + k][r] !== patB[k]) okCB = false;
      }
      if (okA) score += 40;
      if (okB) score += 40;
      if (okCA) score += 40;
      if (okCB) score += 40;
    }
  }
  // Rule 4: dark ratio
  let dark = 0;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (m[r][c]) dark++;
  const pct = (dark * 100) / (N * N);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

/** Encodes UTF-8 string into an N x N matrix of 0/1 booleans (ECC Level M). */
export function encodeQRMatrix(text) {
  const bytes = new TextEncoder().encode(String(text));
  let spec = null;
  for (let v = 1; v < QR_VER_M.length; v++) {
    // overhead = 4 bit mode + 8 bit len + up to 4 bit terminator = 16 bits (2 bytes)
    if (bytes.length + 2 <= QR_VER_M[v].dataCodewords) {
      spec = QR_VER_M[v];
      break;
    }
  }
  if (!spec) spec = QR_VER_M[QR_VER_M.length - 1];

  const codewords = buildCodewords(bytes.slice(0, spec.dataCodewords - 2), spec);
  const dataBits = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) dataBits.push((cw >> i) & 1);
  }

  const N = spec.size;
  const { mod: baseMod, fixed } = createBaseMatrix(spec);

  // Place zigzag data bits cleanly onto unmasked copy
  const placed = baseMod.map((row) => new Int8Array(row));
  let bitIdx = 0;
  let dirUp = true;
  for (let col = N - 1; col >= 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < N; step++) {
      const r = dirUp ? N - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!fixed[r][c]) {
          placed[r][c] = bitIdx < dataBits.length ? dataBits[bitIdx++] : 0;
        }
      }
    }
    dirUp = !dirUp;
  }

  let bestMask = 0;
  let bestScore = Infinity;
  let bestMatrix = null;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = placed.map((row) => new Int8Array(row));
    const maskFn = MASK_FNS[mask];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (!fixed[r][c] && maskFn(r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    applyFormat(candidate, N, mask);
    const s = scoreMatrix(candidate);
    if (s < bestScore) {
      bestScore = s;
      bestMask = mask;
      bestMatrix = candidate;
    }
  }
  return { size: N, matrix: bestMatrix, mask: bestMask };
}
