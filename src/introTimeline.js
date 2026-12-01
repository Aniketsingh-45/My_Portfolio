// ═══════════════════════════════════════════════════════════════
// GSAP MASTER TIMELINE CONFIGURATION (PRELOADER ONLY)
// Video-Accurate Smooth Pacing:
// PORTFOLIO -> Hold -> ANIKET SINGH -> Brief Pause -> Portrait + Fog -> Exit
// ═══════════════════════════════════════════════════════════════

export const TIMINGS = {
  // 0.00 - 0.18s: Fast clean fade-in of stars & sky
  FADE_IN_START: 0.0,
  FADE_IN_END: 0.18,

  // 0.15 - 0.95s: Smooth spiral assembly into bold "PORTFOLIO"
  ASSEMBLE_PORTFOLIO_START: 0.15,
  ASSEMBLE_PORTFOLIO_END: 0.95,

  // 0.95 - 1.95s: Clear hold on "PORTFOLIO"
  HOLD_PORTFOLIO_START: 0.95,
  HOLD_PORTFOLIO_END: 1.95,

  // 1.95 - 2.65s: Smooth curved swirl morph into high-contrast "ANIKET SINGH"
  MORPH_NAME_START: 1.95,
  MORPH_NAME_END: 2.65,

  // 2.35 - 5.20s: Stage smoke billows smoothly behind name & around portrait lower chest
  SMOKE_BURST_START: 2.35,
  SMOKE_BURST_END: 5.20,

  // 2.65 - 3.65s: Clean 1.0s hold on "ANIKET SINGH" before portrait emerges
  // 3.65 - 4.55s: Smooth portrait emergence (me.png) with rim glow
  PORTRAIT_EMERGE_START: 3.65,
  PORTRAIT_EMERGE_END: 4.55,

  // 5.35 - 6.05s: Smooth exit dissolve into ready main homepage
  EXIT_START: 5.35,
  EXIT_END: 6.05
};

export const PRELOADER_CONFIG = {
  name: 'ANIKET SINGH',
  portraitUrl: '/me.png',
  colors: {
    bg: '#06000a',
    crimson: '#8B0000',
    accent: '#ff1744',
    accentCoral: '#ff2d55',
    champagne: '#ffd23f',
    textWhite: '#ffffff'
  }
};
