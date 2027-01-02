// Unified data module for the 3-Door Crimson Vault Showcase

export const CERT_DATA = [
  { tag: 'Professional', cat: 'professional', title: 'Reliance Foundation Scholarship', issuer: 'Reliance Foundation', date: '2026', img: './certificates/Reliance_certificate.png' },
  { tag: 'Professional', cat: 'professional', title: 'CDAC AI/ML Internship', issuer: 'CDAC Patna', date: 'July 2026', img: './certificates/cdac.jpeg' },
  { tag: 'Professional', cat: 'professional', title: 'Google Business Intelligence', issuer: 'Google', date: '2026', img: './certificates/google_bi.png' },
  { tag: 'Programming', cat: 'code', title: 'Python Essentials 1', issuer: 'Cisco Networking Academy', date: 'March 2026', img: './certificates/PythonEssentials1Update20260308-31-csq1ku.jpg' },
  { tag: 'Job Simulation', cat: 'simulation', title: 'AI in Action Job Sim', issuer: 'Forage', date: 'March 2026', img: './certificates/ai.jpg' },
  { tag: 'Job Simulation', cat: 'simulation', title: 'GenAI Job Simulation', issuer: 'Forage (BCGX)', date: 'March 2026', img: './certificates/BCGx.jpg' },
  { tag: 'Job Simulation', cat: 'simulation', title: 'Automation AI Accelerator', issuer: 'Forage (Datacom)', date: 'March 2026', img: './certificates/datacom.jpg' },
  { tag: 'Job Simulation', cat: 'simulation', title: 'Technology Job Simulation', issuer: 'Forage (Deloitte)', date: 'March 2026', img: './certificates/delloite.jpg' },
  { tag: 'Job Simulation', cat: 'simulation', title: 'Data Analytics Job Simulation', issuer: 'Forage (Deloitte)', date: 'March 2026', img: './certificates/io9DzWKe3PTsiS6GG_9PBTqmSxAf6zZTseP_69adad294402fe031d3389e3_1773994610066_completion_certificate.jpg' },
  { tag: 'Job Simulation', cat: 'simulation', title: 'Data Visualisation Job Sim', issuer: 'Forage (TATA)', date: 'March 2026', img: './certificates/tata.jpg' },
  { tag: 'IT Foundations', cat: 'code', title: 'Career Edge - IT Primer', issuer: 'TCS iON', date: 'April 2026', img: './certificates/Aniket_Singh_31966.jpg' },
  { tag: 'Professional', cat: 'professional', title: 'Career Edge - Young Professional', issuer: 'TCS iON', date: 'April 2026', img: './certificates/Aniket_Singh_5149129.jpg' },
  { tag: 'AI/ML', cat: 'ai', title: 'AI Tools Workshop', issuer: 'be10x', date: 'May 2026', img: './certificates/Certificate.jpg' },
  { tag: 'AI/LLMs', cat: 'ai', title: 'Claude Code in Action', issuer: 'Anthropic', date: 'March 2026', img: './certificates/certificate-kd9qzv5x6axt-1774179123.jpg' },
  { tag: 'AI/LLMs', cat: 'ai', title: 'Claude 101', issuer: 'Anthropic', date: '2026', img: './certificates/certificate-wvauctqip85m-1774193444.jpg' },
  { tag: 'AI Foundations', cat: 'ai', title: 'AI Fluency for Students', issuer: 'Anthropic', date: '2026', img: './certificates/certificate-p24r9w76ohp4-1774193986.jpg' },
  { tag: 'Professional', cat: 'professional', title: 'The Quiet Power Quiz', issuer: 'Mahindra Rise', date: '2026', img: './certificates/Aniket Singh-certificate.jpg' },
  { tag: 'Professional', cat: 'professional', title: 'AI/ML Internship Completion', issuer: 'CDAC Patna', date: 'July 2026', img: './certificates/IMG-20260710-WA0076.jpg.jpeg' },
  { tag: 'Programming', cat: 'code', title: 'Problem Solving (Basic)', issuer: 'HackerRank', date: 'July 2026', img: './certificates/Screenshot 2026-08-13 212507.png' }
];

export const WEBSITE_SHOWCASE_DATA = [
  {
    id: 'sur-vibe',
    badge: 'LIVE PLATFORM',
    title: 'Sur Vibe',
    domain: 'subhrkbuzz.com',
    url: 'https://subhrkbuzz.com',
    blurb: 'Production music streaming platform engineered and managed end-to-end.',
    description: 'Independently built and actively maintained streaming experience with Firebase real-time auth, dynamic track catalog management, and crisp dark playback UI.',
    tags: ['Firebase', 'Auth', 'Streaming', 'Production'],
    accent: '#ff2d55',
    coverKind: 'browser',
    screenshot: './websites/sur-vibe.jpg',
    logo: './websites/logos/sur-vibe.ico',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l10-2v13" stroke="#ff2d55" stroke-width="1.7"/><circle cx="6" cy="18" r="3" fill="rgba(255,45,85,0.28)" stroke="#ff9db4" stroke-width="1.6"/><circle cx="16" cy="16" r="3" fill="rgba(255,45,85,0.28)" stroke="#ff2d55" stroke-width="1.6"/></svg>`
  },
  {
    id: 'auraroutine',
    badge: 'MASTERY OS · PWA',
    title: 'AuraRoutine — Daily Mastery OS',
    domain: 'aura-routine-todo-eight.vercel.app',
    url: 'https://aura-routine-todo-eight.vercel.app/',
    blurb: 'Habit & daily productivity OS with real-time Aura scoring and PDF parsing.',
    description: 'Automated midnight task rollover engine, live mathematical Aura Score calculation, 20-20-20 eye-rest sentinel, Web Audio chimes, and client-side PDF.js timetable parsing.',
    tags: ['JavaScript', 'PDF.js', 'Web Audio', 'PWA Ready'],
    accent: '#818cf8',
    coverKind: 'browser',
    screenshot: './websites/auraroutine.jpg',
    logo: './websites/logos/auraroutine.svg',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5" fill="rgba(255,45,85,0.2)" stroke="#ff2d55" stroke-width="1.6"/><path d="M9 12.2l2.1 2.1 4.2-4.6" stroke="#ff9db4" stroke-width="1.7"/></svg>`
  },
  {
    id: 'bella-beauty',
    badge: '3D WEBGL · STUDIO',
    title: 'Bella Beauty Makeup Studio',
    domain: 'bellybeauty-salon.vercel.app',
    url: 'https://bellybeauty-salon.vercel.app/',
    blurb: 'Bridal makeover showcase featuring a Three.js 3D compact mirror and booking.',
    description: 'Luxury salon web portal with an interactive Three.js 3D compact mirror, Before & After split-screen showcase slider, 5-step smart booking flow, and WhatsApp sync.',
    tags: ['Three.js', 'WebGL', 'PWA Ready', 'WhatsApp Sync'],
    accent: '#fb7185',
    coverKind: 'browser',
    screenshot: './websites/bella-beauty.jpg',
    logo: './websites/logos/bella-beauty.jpg',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 19 8.5 16.5 19.5 7.5 19.5 5 8.5" fill="rgba(255,45,85,0.22)" stroke="#ff2d55" stroke-width="1.6"/><path d="M8.5 10.5l3.5-3 3.5 3" stroke="#ff9db4" stroke-width="1.5"/></svg>`
  },
  {
    id: 'aniket-movie',
    badge: 'STREAMING PORTAL',
    title: 'Aniket Ka Movie',
    domain: 'aniketmovie.vercel.app',
    url: 'https://aniketmovie.vercel.app/',
    blurb: 'Cinematic catalog portal with 5 ambient themes and instant search.',
    description: 'Multi-theme cinema discovery and trailer showcase interface with live filtering, multi-tier quality selectors, trailer modals, and responsive watchlists.',
    tags: ['HTML5', 'CSS3', 'JavaScript', 'Theme Engine'],
    accent: '#ff2d55',
    coverKind: 'browser',
    screenshot: './websites/aniket-movie.jpg',
    logo: './websites/logos/aniket-movie.png',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2.5" fill="rgba(255,45,85,0.2)" stroke="#ff2d55" stroke-width="1.6"/><polygon points="10 9 15.5 12 10 15" fill="#ff9db4"/></svg>`
  },
  {
    id: 'looto-ecommerce',
    badge: 'E-COMMERCE',
    title: 'Looto E-Commerce',
    domain: 'shopping-neon-iota.vercel.app',
    url: 'https://shopping-neon-iota.vercel.app/',
    blurb: 'Curated ethnic & handicraft storefront with live search and dynamic cart.',
    description: 'Vibrant retail showcase featuring 10+ curated collections, saffron and gold visual accents, instant category filtering, and persistent cart tallying.',
    tags: ['HTML5', 'CSS3', 'JavaScript', 'E-Commerce'],
    accent: '#f59e0b',
    coverKind: 'browser',
    screenshot: './websites/looto-ecommerce.jpg',
    logo: './websites/logos/looto-ecommerce.svg',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11H6.2L5 8z" fill="rgba(255,45,85,0.22)" stroke="#ff2d55" stroke-width="1.6"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="#ff9db4" stroke-width="1.6"/></svg>`
  },
  {
    id: 'dadan-handi',
    badge: 'CULINARY · VITE',
    title: 'Dadan Handi Mutton',
    domain: 'dadan-handi.vercel.app',
    url: 'https://dadan-handi.vercel.app/',
    blurb: 'Modern culinary brand website built for Patna’s iconic clay-pot kitchen.',
    description: 'Vite-bundled restaurant web portal featuring fluid motion choreography, interactive menu browsing, ambiance photography, and a live Patna branch selector.',
    tags: ['Vite', 'Motion', 'Modern CSS', 'Modular JS'],
    accent: '#fb923c',
    coverKind: 'browser',
    screenshot: './websites/dadan-handi.jpg',
    logo: './websites/logos/dadan-handi.svg',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14a6 6 0 0 1-6 7h-2a6 6 0 0 1-6-7z" fill="rgba(255,45,85,0.24)" stroke="#ff2d55" stroke-width="1.6"/><path d="M9 7.5c0 1.2 1 1.8 1 2.8M13 6.5c0 1.2 1 1.8 1 2.8" stroke="#ff9db4" stroke-width="1.5"/></svg>`
  },
  {
    id: 'cafe-skylite',
    badge: 'GSAP · LOUNGE',
    title: 'Cafe Skylite Rooftop',
    domain: 'cafe-silk-psi.vercel.app',
    url: 'https://cafe-silk-psi.vercel.app/',
    blurb: 'Interactive rooftop lounge portal with ambient audio toggle and reservations.',
    description: 'Patna hospitality experience powered by GSAP animations, Typed.js typography, a custom reticle cursor, ambient audio toggle, and instant table reservations.',
    tags: ['GSAP', 'Typed.js', 'Audio FX', 'Hospitality'],
    accent: '#eab308',
    coverKind: 'browser',
    screenshot: './websites/cafe-skylite.jpg',
    logo: './websites/logos/cafe-skylite.avif',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 9h11v5.5a4.5 4.5 0 0 1-9 0V9h-2z" fill="rgba(255,45,85,0.22)" stroke="#ff2d55" stroke-width="1.6"/><path d="M15.5 10h2a2 2 0 0 1 0 4h-2" stroke="#ff9db4" stroke-width="1.5"/></svg>`
  },
  {
    id: 'nath-clinic',
    badge: 'HEALTHCARE UI',
    title: 'Nath Aarogya Clinic',
    domain: 'clinic-nath-ayog.vercel.app',
    url: 'https://clinic-nath-ayog.vercel.app/',
    blurb: 'Healthcare platform with canvas particles, 3D card tilt, and booking forms.',
    description: 'Clean medical clinic interface featuring interactive canvas particle nodes, perspective card tilt, doctor credentials, and structured patient appointment intake.',
    tags: ['Canvas', 'GSAP 3', '3D Tilt', 'Medical UI'],
    accent: '#22d3ee',
    coverKind: 'browser',
    screenshot: './websites/nath-clinic.jpg',
    logo: './websites/logos/nath-clinic.svg',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3" fill="rgba(255,45,85,0.2)" stroke="#ff2d55" stroke-width="1.6"/><path d="M12 8v8M8 12h8" stroke="#ff9db4" stroke-width="1.8"/></svg>`
  },
  {
    id: 'cafe-delight',
    badge: 'GSAP · DINING',
    title: 'Cafe De-Light',
    domain: 'cafe-delight-pi.vercel.app',
    url: 'https://cafe-delight-pi.vercel.app/',
    blurb: 'High-converting digital menu and dining showcase built with GSAP.',
    description: 'Modern hospitality portal tailored for a Patna cafe destination, uniting warm typography, confetti celebratory micro-interactions, and responsive table booking.',
    tags: ['HTML5', 'CSS3', 'GSAP', 'Dining UI'],
    accent: '#f59e0b',
    coverKind: 'browser',
    screenshot: './websites/cafe-delight.jpg',
    logo: './websites/logos/cafe-delight.svg',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.4 5 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 8.8l5.4-.8z" fill="rgba(255,45,85,0.24)" stroke="#ff2d55" stroke-width="1.6"/></svg>`
  },
  {
    id: 'kiara-birthday',
    badge: 'INTERACTIVE FX',
    title: 'Kiara Birthday Surprise',
    domain: 'wishing-birthday-ecru.vercel.app',
    url: 'https://wishing-birthday-ecru.vercel.app/',
    blurb: 'Passcode-unlocked gift experience with confetti canvas & Web Audio.',
    description: 'Bespoke celebratory experience protected by a secret passcode lock screen, featuring synchronized instrumental audio, canvas confetti bursts, floating SVG graphics, and photo gallery.',
    tags: ['Canvas FX', 'Audio API', 'Custom Unlock', 'UI Animation'],
    accent: '#ec4899',
    coverKind: 'browser',
    screenshot: './websites/kiara-birthday.jpg',
    logo: './websites/logos/kiara-birthday.jpg',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9" width="16" height="11" rx="2" fill="rgba(255,45,85,0.22)" stroke="#ff2d55" stroke-width="1.6"/><path d="M12 9v11M4 13h16" stroke="#ff9db4" stroke-width="1.5"/></svg>`
  },
  {
    id: 'terminal-portfolio',
    badge: 'CLI EDITION',
    title: 'Developer Portfolio & Terminal',
    domain: 'aniketsingh-portfolio-ruby.vercel.app',
    url: 'https://aniketsingh-portfolio-ruby.vercel.app/',
    blurb: 'Previous flagship portfolio edition with an interactive CLI terminal shell.',
    description: 'Interactive developer portal combining a Bento layout and live hiring availability beacon with a browser-embedded terminal shell simulator.',
    tags: ['Interactive CLI', 'Bento UI', 'JavaScript', 'Vercel'],
    accent: '#38bdf8',
    coverKind: 'browser',
    screenshot: './websites/terminal-portfolio.jpg',
    logo: './websites/logos/terminal-portfolio.svg',
    iconSvg: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="rgba(255,45,85,0.2)" stroke="#ff2d55" stroke-width="1.6"/><path d="M7.5 10l2.8 2-2.8 2M12.5 14.5h4" stroke="#ff9db4" stroke-width="1.6"/></svg>`
  }
];

export const MAIN_PROJECTS_FOLDER_ITEMS = [
  {
    id: 'resusmart',
    title: 'ResuSmart ATS',
    description: 'AI resume builder & NLP recruiter scorer'
  },
  {
    id: 'aapda-mitra',
    title: 'AAPDA-MITRA',
    description: '87% accuracy Bihar flood LSTM engine'
  },
  {
    id: 'freshguard',
    title: 'FreshGuard AI',
    description: 'Real-time LLM claim & freshness verifier'
  },
  {
    id: 'class-map',
    title: 'Class Map FLN',
    description: 'Hindi speech + handwritten slate EdTech AI'
  },
  {
    id: 'cleansaans',
    title: 'CleanSaans',
    description: 'Winter smog & PM2.5 health PWA assistant'
  }
];

export const ML_PROJECTS_FOLDER_ITEMS = [
  {
    id: 'whatsapp-analyzer',
    title: 'WhatsApp Analysis',
    description: 'Pandas & Streamlit chat telemetry app'
  },
  {
    id: 'song-recommender',
    title: 'Song Recommender',
    description: 'Cosine similarity + FastAPI + Spotify UI'
  },
  {
    id: 'life-expectancy',
    title: 'Life Expectancy',
    description: 'XGBoost + SHAP + Plotly regression app'
  },
  {
    id: 'movie-recommender',
    title: 'Movie Recommender',
    description: 'NLP vector engine + dark poster UI'
  },
  {
    id: 'fasal-saakshi',
    title: 'Fasal Saakshi',
    description: 'Crop advisory + insurance claim packet'
  }
];

export const PROJECT_SHOWCASE_DATA = [
  {
    id: 'resusmart',
    group: 'main',
    title: 'ResuSmart ATS',
    subtitle: 'AI Prototyping · NLP · Frontend',
    src: './projects/resusmart-1.png',
    alt: 'ResuSmart AI ATS resume builder dashboard',
    githubUrl: 'https://github.com/Aniketsingh-45/resusmart-ats-resume-builder',
    liveUrl: null
  },
  {
    id: 'aapda-mitra',
    group: 'main',
    title: 'AAPDA-MITRA',
    subtitle: 'CDAC Patna · TensorFlow LSTM',
    src: './projects/aapda.jpg',
    alt: 'AAPDA-MITRA Bihar flood forecasting system',
    githubUrl: 'https://github.com/Aniketsingh-45',
    liveUrl: null
  },
  {
    id: 'freshguard',
    group: 'main',
    title: 'FreshGuard AI',
    subtitle: 'LLM Verification · Live Retrieval',
    src: './projects/freshguard.png',
    alt: 'FreshGuard AI fact and freshness verification engine',
    githubUrl: 'https://github.com/Aniketsingh-45/hackathon_projects/tree/main/fresh-guard',
    liveUrl: null
  },
  {
    id: 'class-map',
    group: 'main',
    title: 'Class Map FLN',
    subtitle: 'Speech AI · Slate OCR · EdTech',
    src: './projects/class-map.jpg',
    alt: 'Class Map FLN AI multimodal classroom platform',
    githubUrl: 'https://github.com/Aniketsingh-45/hackathon_projects/tree/main/class-map',
    liveUrl: 'https://class-map.onrender.com/'
  },
  {
    id: 'cleansaans',
    group: 'main',
    title: 'CleanSaans',
    subtitle: 'Next.js 16 · TypeScript · PWA',
    src: './projects/cleansaans.jpg',
    alt: 'CleanSaans mobile-first winter smog and PM2.5 assistant',
    githubUrl: 'https://github.com/Aniketsingh-45/hackathon_projects/tree/main/clean-saans',
    liveUrl: 'https://clean-saans.vercel.app/'
  },
  {
    id: 'whatsapp-analyzer',
    group: 'ml',
    title: 'WhatsApp Chat Analysis',
    subtitle: 'Streamlit · Pandas · Sentiment',
    src: './projects/whatsapp-analyzer.png',
    alt: 'WhatsApp chat analytics telemetry dashboard',
    githubUrl: 'https://github.com/Aniketsingh-45/machine-learning_project/tree/main/whatsapp-chat-analysis',
    liveUrl: 'https://chatscape-chat-analyser.streamlit.app/'
  },
  {
    id: 'song-recommender',
    group: 'ml',
    title: 'Song Recommending System',
    subtitle: 'Cosine Similarity · FastAPI · Streamlit',
    src: './projects/song-recommender.jpg',
    alt: 'Vibe Sync Pro AI music recommendation system',
    githubUrl: 'https://github.com/Aniketsingh-45/machine-learning_project/tree/main/song-recommending-system',
    liveUrl: 'https://vibe-sync-pro.streamlit.app/'
  },
  {
    id: 'life-expectancy',
    group: 'ml',
    title: 'Life Expectancy Pipeline',
    subtitle: 'XGBoost · SHAP · Plotly · Streamlit',
    src: './projects/life-expectancy.png',
    alt: 'Life Expectancy ML prediction pipeline',
    githubUrl: 'https://github.com/Aniketsingh-45/machine-learning_project/tree/main/life-expectancy',
    liveUrl: 'https://life-expectancy-2.streamlit.app/'
  },
  {
    id: 'movie-recommender',
    group: 'ml',
    title: 'Movie Recommending System',
    subtitle: 'Vector Space NLP · Streamlit UI',
    src: './projects/movie-recommender.jpg',
    alt: 'Cine Vector dark cinematic movie recommender',
    githubUrl: 'https://github.com/Aniketsingh-45/machine-learning_project/tree/main/movie-recommending-system',
    liveUrl: 'https://movie-recommanding-system-1.streamlit.app/'
  },
  {
    id: 'fasal-saakshi',
    group: 'ml',
    title: 'Fasal Saakshi',
    subtitle: 'Agri Tech AI · Streamlit Cloud',
    src: './projects/fasal-saakshi.png',
    alt: 'Fasal Saakshi localised crop advisory and insurance packet platform',
    githubUrl: 'https://github.com/Aniketsingh-45/machine-learning_project/tree/main/fasal-saakshi',
    liveUrl: 'https://fasal-saakshi-crop-health-1.streamlit.app/'
  }
];
