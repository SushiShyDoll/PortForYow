(() => {
  /* ==========================================================================
     1. PALETTES & ROLE CONTENT
     ========================================================================== */

  const PALETTES = {
    gallery: {
      name: "Pure Gallery",
      isDark: false,
      bg: "#FFFFFF",
      surface: "#F7F7F7",
      text: "#1D1D1D",
      muted: "#767676",
      accent: "#1D1D1D",
      firstName: "#828282",
    },
    newsprint: {
      name: "Newsprint Ink",
      isDark: false,
      bg: "#F5F0E6",
      surface: "#EFE8DA",
      text: "#1C1917",
      muted: "#57534E",
      accent: "#B91C1C",
      firstName: "#78716C",
    },
    retro: {
      name: "Retro Desktop",
      isDark: false,
      bg: "#DCE5DF",
      surface: "#F9FAF8",
      text: "#141413",
      muted: "#4B5563",
      accent: "#4F46E5",
      firstName: "#6B7280",
    },
    aurora: {
      name: "Liquid Aurora",
      isDark: true,
      bg: "#090D1A",
      surface: "#141B30",
      text: "#F8FAFC",
      muted: "#94A3B8",
      accent: "#38BDF8",
      firstName: "#64748B",
    },
    noir: {
      name: "Noir Editorial",
      isDark: true,
      bg: "#111111",
      surface: "#1A1A1A",
      text: "#E8E8E8",
      muted: "#999999",
      accent: "#E5E2DF",
      firstName: "#8F8A85",
    },
    ivory: {
      name: "Ivory Gallery",
      isDark: false,
      bg: "#FFFFFF",
      surface: "#F4F1EE",
      text: "#1C1C1C",
      muted: "#585858",
      accent: "#1C1C1C",
      firstName: "#78736E",
    },
    midnight: {
      name: "Midnight Indigo",
      isDark: true,
      bg: "#0B0F19",
      surface: "#141B2D",
      text: "#F1F5F9",
      muted: "#94A3B8",
      accent: "#818CF8",
      firstName: "#64748B",
    },
    atelier: {
      name: "Warm Atelier",
      isDark: false,
      bg: "#FAF8F4",
      surface: "#FFFFFF",
      text: "#141413",
      muted: "#5E5B53",
      accent: "#FF4D2E",
      firstName: "#8C8980",
    },
    botanical: {
      name: "Botanical Sage",
      isDark: false,
      bg: "#EDF3EF",
      surface: "#FFFFFF",
      text: "#102820",
      muted: "#4A665C",
      accent: "#059669",
      firstName: "#638076",
    },
    crimson: {
      name: "Velvet Rose",
      isDark: true,
      bg: "#130D10",
      surface: "#1F151A",
      text: "#FDF2F8",
      muted: "#B89CA9",
      accent: "#FB7185",
      firstName: "#8F707E",
    },
  };

  const ROLE_DATA = {
    engineer: {
      subtitle: "SOFTWARE ENGINEER & BUILDER",
      shortBio: "I build fast web apps, thoughtful UI architecture, and reliable developer tools.",
      identities: ["Full-Stack Builder", "Problem Solver", "System Thinker", "Open Source Dev"],
      quote: "“Build things that matter, stay curious, and ship with craft.”",
      aboutQuote: "Every challenge solved is a sharper tool for the next build.",
      bio1: "I am a software engineer focused on crafting resilient web applications, clean APIs, and responsive interfaces.",
      bio2: "I enjoy turning complex product workflows into fast, minimal software people love using.",
      dualLeft: { tag: "<ENGINEERING />", title: "Coder", desc: "TypeScript, Rust, distributed systems, and sub-50ms web performance." },
      dualRight: { tag: "PRODUCT CRAFT", title: "Designer", desc: "Clean typographic hierarchy, interaction polish, and intuitive UX." },
      stats: [
        { val: "4+", label: "Years Coding" },
        { val: "24", label: "Shipped Apps" },
        { val: "99%", label: "Uptime Focus" },
      ],
      experience: [
        { period: "2025 — PRESENT", role: "Full-Stack Software Engineer", org: "Nova Cloud Labs", desc: "Architected real-time analytics dashboards and Edge API endpoints serving 120k monthly active users.", tags: ["TypeScript", "Next.js", "Postgres"] },
        { period: "2023 — 2025", role: "Frontend Engineer", org: "Pulse Studio", desc: "Led component library migration and cut bundle sizes by 42% across customer-facing apps.", tags: ["React", "Tailwind", "Node.js"] },
        { period: "2022 — 2023", role: "Software Engineering Intern", org: "Vertex Systems", desc: "Built internal data pipelines and automated QA testing suites for core checkout flows.", tags: ["Python", "SQL", "Docker"] },
      ],
      indexRows: [
        { year: "2026", name: "Hyperion Edge KV", category: "Infrastructure", stack: "Rust • Workers", link: "GitHub ↗" },
        { year: "2026", name: "ShopFlow Commerce", category: "Web App", stack: "React • SQL", link: "Live ↗" },
        { year: "2025", name: "GeoPulse Analytics", category: "Data Viz", stack: "Python • D3", link: "Case Study ↗" },
        { year: "2025", name: "Companion Mobile", category: "Mobile App", stack: "Flutter • Dart", link: "In Dev ↗" },
        { year: "2024", name: "CLI Deploy Kit", category: "Open Source", stack: "Node.js • Go", link: "npm ↗" },
      ],
      masonry: [
        { title: "Telemetry Control UI", category: "Web App • 2026", ratio: "tall", image: "" },
        { title: "Design Token Visualizer", category: "Dev Tool • 2026", ratio: "wide", image: "" },
        { title: "Mobile Wallet Flows", category: "Flutter • 2025", ratio: "square", image: "" },
        { title: "Realtime Map Explorer", category: "Data Viz • 2025", ratio: "wide", image: "" },
        { title: "Terminal Theme Pack", category: "Open Source • 2025", ratio: "tall", image: "" },
        { title: "API Latency Monitor", category: "Dashboard • 2024", ratio: "square", image: "" },
      ],
      stories: [
        { title: "Education", sub: "Computer Science & Honors", copy: "Focused on software engineering, databases, and distributed systems while leading student developer initiatives." },
        { title: "Hobbies", sub: "Chess • Hardware • Gaming", copy: "Enjoy strategic games, mechanical keyboards, and tinkering with home server setups." },
        { title: "Goals", sub: "Craft, Impact & Growth", copy: "Building tools that empower creators and mentoring the next generation of engineers." },
      ],
      skills: ["WEB DEVELOPMENT", "UI / UX DESIGN", "CRITICAL THINKING", "DATA VISUALIZATION", "SYSTEM ARCHITECTURE", "API DESIGN", "LEADERSHIP", "CLOUD DEPLOYMENT", "ADAPTABILITY"],
      technologies: [
        { glyph: "HT", name: "HTML" }, { glyph: "CS", name: "CSS" }, { glyph: "JS", name: "JAVASCRIPT" },
        { glyph: "TS", name: "TYPESCRIPT" }, { glyph: "RE", name: "REACT" }, { glyph: "PY", name: "PYTHON" },
        { glyph: "PG", name: "POSTGRESQL" }, { glyph: "TW", name: "TAILWIND" }, { glyph: "ND", name: "NODE.JS" },
        { glyph: "FL", name: "FLUTTER" }, { glyph: "MG", name: "MONGODB" }, { glyph: "GT", name: "GIT" },
      ],
      projects: [
        { title: "SHOPFLOW COMMERCE", role: "Full-Stack Developer", desc: "End-to-end storefront with inventory management, auth, and responsive checkout.", tags: ["React", "TypeScript", "SQL"], status: "live", image: "" },
        { title: "GEOPULSE DASHBOARD", role: "Data & Frontend Dev", desc: "Interactive analytics dashboard transforming live regional datasets into clear visuals.", tags: ["Python", "SQL", "Charts"], status: "live", image: "" },
        { title: "COMPANION MOBILE APP", role: "Mobile Developer", desc: "Cross-platform mobile app currently in active build with offline sync and clean gesture UI.", tags: ["Flutter", "Dart", "Kotlin"], status: "dev", image: "" },
      ],
      certs: [
        { category: "Cloud & AWS", title: "AWS Cloud Practitioner Foundations", issuer: "AWS Training" },
        { category: "Data & SQL", title: "Intermediate SQL & Database Design", issuer: "DataCamp" },
        { category: "Programming", title: "Modern JavaScript & React Architecture", issuer: "Frontend Masters" },
      ],
    },
    designer: {
      subtitle: "PRODUCT & BRAND DESIGNER",
      shortBio: "Crafting tactile digital products, expressive typography, and scalable design systems.",
      identities: ["Product Designer", "Systems Crafter", "Visual Storyteller", "Creative Coder"],
      quote: "“Clarity is kindness; every detail speaks before a single word is read.”",
      aboutQuote: "Great design feels effortless because every friction point was cared for.",
      bio1: "I design human-centered interfaces, cohesive brand systems, and interactive web experiences from concept to code.",
      bio2: "I partner closely with founders and engineers to bring unmistakable personality and precision to modern software.",
      dualLeft: { tag: "VISUAL CRAFT", title: "Designer", desc: "Brand identity, typography, art direction, and tactile UI systems." },
      dualRight: { tag: "INTERACTION", title: "Prototyper", desc: "Motion choreography, interactive CSS, and production-ready Figma kits." },
      stats: [
        { val: "6+", label: "Years Design" },
        { val: "38", label: "Brand Launches" },
        { val: "4", label: "Design Awards" },
      ],
      experience: [
        { period: "2024 — PRESENT", role: "Senior Product Designer", org: "Kinetix Audio", desc: "Leading spatial mobile experience and unifying brand language across iOS, web, and packaging.", tags: ["Figma", "Design Systems", "iOS"] },
        { period: "2022 — 2024", role: "Brand & UI Designer", org: "Atelier Digital", desc: "Crafted launch websites and identity systems for 14 seed-to-Series B technology startups.", tags: ["Branding", "Framer", "Motion"] },
      ],
      indexRows: [
        { year: "2026", name: "Kinetix Spatial Audio", category: "Product UI", stack: "iOS • Rive", link: "Case Study ↗" },
        { year: "2026", name: "Atelier Token Engine", category: "Design System", stack: "Figma • CSS", link: "View ↗" },
        { year: "2025", name: "Solstice Vinyl World", category: "Brand & Web", stack: "3D • WebGL", link: "Live ↗" },
        { year: "2025", name: "Looma Identity", category: "Rebrand", stack: "Typography", link: "Archive ↗" },
      ],
      masonry: [
        { title: "Kinetix Spatial Player", category: "iOS Product • 2026", ratio: "tall", image: "" },
        { title: "Editorial Type Specimen", category: "Typography • 2026", ratio: "square", image: "" },
        { title: "Atelier Component Matrix", category: "Design System • 2025", ratio: "wide", image: "" },
        { title: "Looma Brand Packaging", category: "Identity • 2025", ratio: "tall", image: "" },
        { title: "Kinetic Motion Reels", category: "Interaction • 2025", ratio: "wide", image: "" },
        { title: "Iconography Set v3", category: "Visual Craft • 2024", ratio: "square", image: "" },
      ],
      stories: [
        { title: "Craft", sub: "Systems & Storytelling", copy: "Blending Swiss typographic grids with playful modern micro-interactions." },
        { title: "Inspiration", sub: "Print • Architecture • Film", copy: "Collecting editorial books and industrial design artifacts to keep digital interfaces grounded." },
      ],
      skills: ["PRODUCT DESIGN", "DESIGN SYSTEMS", "BRAND IDENTITY", "PROTOTYPING", "TYPOGRAPHY", "USER RESEARCH", "MOTION UI", "ART DIRECTION", "FRONTEND CSS"],
      technologies: [
        { glyph: "FG", name: "FIGMA" }, { glyph: "FR", name: "FRAMER" }, { glyph: "RV", name: "RIVE" },
        { glyph: "AE", name: "AFTER FX" }, { glyph: "AI", name: "ILLUSTRATOR" }, { glyph: "PS", name: "PHOTOSHOP" },
        { glyph: "HT", name: "HTML" }, { glyph: "CS", name: "CSS" },
      ],
      projects: [
        { title: "KINETIX AUDIO APP", role: "Lead Product Designer", desc: "Spatial listening experience and tactile mobile UI crafted for music lovers.", tags: ["Figma", "iOS UI", "Motion"], status: "live", image: "" },
        { title: "ATELIER DESIGN SYSTEM", role: "Systems Lead", desc: "Multi-theme token library powering 12 web and mobile products.", tags: ["Tokens", "Figma", "CSS"], status: "live", image: "" },
        { title: "CANVAS STUDIO BETA", role: "Founding Designer", desc: "Visual portfolio builder bringing drag-and-drop control to personal websites.", tags: ["UX", "Prototype"], status: "dev", image: "" },
      ],
      certs: [
        { category: "UI / UX", title: "Google UX Design Professional", issuer: "Coursera" },
        { category: "Systems", title: "Scalable Design Systems Architecture", issuer: "Dribbble" },
        { category: "Accessibility", title: "Inclusive Web & Motion Design", issuer: "IxDF" },
      ],
    },
    creative: {
      subtitle: "VISUAL DIRECTOR & FILMMAKER",
      shortBio: "Directing brand films, 35mm portraiture, and kinetic visual stories across Southeast Asia.",
      identities: ["Visual Director", "Video Editor", "Photographer", "Colorist"],
      quote: "“Every frame is an opportunity to make someone feel something honest.”",
      aboutQuote: "Light, rhythm, and restraint turn ordinary moments into cinema.",
      bio1: "I specialize in short-form cinema, editorial photography, and high-tempo post-production for independent brands and artists.",
      bio2: "From concept boards and on-location direction to color grading and sound design, every project is crafted end to end.",
      dualLeft: { tag: "ON LOCATION", title: "Director", desc: "Editorial portraiture, natural light framing, and documentary storytelling." },
      dualRight: { tag: "POST STUDIO", title: "Editor", desc: "Kinetic pacing, DaVinci color pipelines, and immersive sound design." },
      stats: [
        { val: "60+", label: "Films & Reels" },
        { val: "14", label: "Exhibitions" },
        { val: "35mm", label: "Favorite Medium" },
      ],
      experience: [
        { period: "2024 — PRESENT", role: "Independent Director & Editor", org: "Solis Visual Studio", desc: "Directed campaign films and lookbooks for fashion, music, and architectural studios.", tags: ["Premiere Pro", "DaVinci", "35mm"] },
        { period: "2022 — 2024", role: "Senior Video Editor", org: "Framehouse Collective", desc: "Edited documentary shorts and festival trailers reaching 4M+ organic views.", tags: ["After Effects", "Color Grading"] },
      ],
      indexRows: [
        { year: "2026", name: "Midnight in Manila", category: "Documentary", stack: "35mm • DaVinci", link: "Watch ↗" },
        { year: "2026", name: "Aura Linen Campaign", category: "Fashion Film", stack: "Direction • Edit", link: "Reel ↗" },
        { year: "2025", name: "Kyoto Quiet Tides", category: "Photo Series", stack: "120mm Film", link: "Gallery ↗" },
        { year: "2025", name: "Echo Festival Titles", category: "Motion", stack: "After Effects", link: "Watch ↗" },
      ],
      masonry: [
        { title: "Kyoto Moss Gardens", category: "120mm Film • 2026", ratio: "tall", image: "" },
        { title: "Aura Linen Lookbook", category: "Editorial • 2026", ratio: "wide", image: "" },
        { title: "Midnight Neon Portrait", category: "35mm Street • 2025", ratio: "square", image: "" },
        { title: "Concrete Light Study", category: "Architecture • 2025", ratio: "tall", image: "" },
        { title: "Festival Title Frames", category: "Motion Reel • 2025", ratio: "wide", image: "" },
        { title: "Coastal Horizon IV", category: "Print Edition • 2024", ratio: "square", image: "" },
      ],
      stories: [
        { title: "Process", sub: "Film • Rhythm • Color", copy: "Shooting slowly on medium format and editing with musical cadence." },
        { title: "Exhibitions", sub: "Manila • Tokyo • Lisbon", copy: "Featured in independent zines and group photography shows." },
      ],
      skills: ["VIDEO EDITING", "COLOR GRADING", "PHOTOGRAPHY", "ART DIRECTION", "SOUND DESIGN", "MOTION GRAPHICS", "STORYBOARDING", "OBS STUDIO", "CREATIVE STRATEGY"],
      technologies: [
        { glyph: "PR", name: "PREMIERE" }, { glyph: "DR", name: "DAVINCI" }, { glyph: "AE", name: "AFTER FX" },
        { glyph: "LR", name: "LIGHTROOM" }, { glyph: "PS", name: "PHOTOSHOP" }, { glyph: "BL", name: "BLENDER" },
      ],
      projects: [
        { title: "MIDNIGHT IN MANILA", role: "Director & Editor", desc: "3-minute street documentary capturing late-night creatives and musicians.", tags: ["Premiere Pro", "Color"], status: "live", image: "" },
        { title: "AURA CAPSULE FILM", role: "Visual Editor", desc: "High-tempo launch film and social cutdowns for an independent streetwear drop.", tags: ["After Effects", "Sound"], status: "live", image: "" },
        { title: "MONOCHROME ZINE VOL. 2", role: "Photographer", desc: "Upcoming print portrait series exploring natural shadow and architecture.", tags: ["35mm", "Lightroom"], status: "dev", image: "" },
      ],
      certs: [
        { category: "Color", title: "DaVinci Resolve Colorist Certification", issuer: "Blackmagic" },
        { category: "Editing", title: "Adobe Certified Professional — Premiere Pro", issuer: "Adobe" },
      ],
    },
    data: {
      subtitle: "DATA & CLOUD ANALYST",
      shortBio: "Turning raw operational datasets into clear executive insights and scalable cloud pipelines.",
      identities: ["Data Storyteller", "SQL Builder", "Cloud Analyst", "BI Architect"],
      quote: "“Behind every confident decision is clean data made human.”",
      aboutQuote: "Numbers matter most when they illuminate the next right action.",
      bio1: "I combine SQL modeling, Python analytics, and AWS cloud infrastructure to build reliable reporting systems.",
      bio2: "Passionate about visual clarity, automated ETL pipelines, and helping teams measure what truly moves the needle.",
      dualLeft: { tag: "DATA STACK", title: "Analyst", desc: "SQL modeling, Python exploration, and executive BI storytelling." },
      dualRight: { tag: "INFRASTRUCTURE", title: "Cloud", desc: "AWS warehousing, automated ETL pipelines, and scalable governance." },
      stats: [
        { val: "12+", label: "Certifications" },
        { val: "40M", label: "Rows Modeled" },
        { val: "18", label: "Live Dashboards" },
      ],
      experience: [
        { period: "2024 — PRESENT", role: "Data & BI Analyst", org: "Meridian FinTech", desc: "Built automated SQL/dbt models and Power BI dashboards tracking regional retention and revenue.", tags: ["SQL", "Python", "Power BI"] },
        { period: "2023 — 2024", role: "Cloud Data Intern", org: "Stratos Cloud", desc: "Optimized AWS S3 + Athena query partitions, lowering monthly analytics compute cost by 35%.", tags: ["AWS", "Python", "ETL"] },
      ],
      indexRows: [
        { year: "2026", name: "GeoDashboard Insights", category: "Geospatial BI", stack: "Python • SQL", link: "View ↗" },
        { year: "2026", name: "AWS Cost Anomaly Bot", category: "Cloud Ops", stack: "AWS • Lambda", link: "GitHub ↗" },
        { year: "2025", name: "Retention Cohort Kit", category: "Analytics", stack: "dbt • Postgres", link: "Report ↗" },
      ],
      masonry: [
        { title: "Geospatial Heatmap", category: "Python • 2026", ratio: "wide", image: "" },
        { title: "Executive KPI Suite", category: "Power BI • 2026", ratio: "tall", image: "" },
        { title: "AWS Pipeline Diagram", category: "Cloud • 2025", ratio: "square", image: "" },
      ],
      stories: [
        { title: "Analytics", sub: "SQL • Python • Power BI", copy: "Turning complex tables into fast, trustworthy decision tools." },
      ],
      skills: ["DATA VISUALIZATION", "SQL MODELING", "PYTHON ANALYTICS", "CLOUD ARCHITECTURE", "ETL PIPELINES", "DASHBOARD DESIGN"],
      technologies: [
        { glyph: "PY", name: "PYTHON" }, { glyph: "SQ", name: "SQL" }, { glyph: "PG", name: "POSTGRES" },
        { glyph: "AW", name: "AWS" }, { glyph: "BI", name: "POWER BI" }, { glyph: "TB", name: "TABLEAU" },
      ],
      projects: [
        { title: "GEODASHBOARD INSIGHTS", role: "Data Analyst", desc: "Geospatial visualization platform tracking regional demand and operational KPIs.", tags: ["Python", "SQL"], status: "live", image: "" },
        { title: "CLOUD COST TRACKER", role: "Cloud Analyst", desc: "Automated AWS usage monitor highlighting anomalies and monthly savings.", tags: ["AWS", "Python"], status: "dev", image: "" },
      ],
      certs: [
        { category: "Cloud & AWS", title: "AWS Cloud Technology & Services", issuer: "DataCamp" },
        { category: "Data & SQL", title: "Associate Data Analyst in SQL", issuer: "DataCamp" },
        { category: "BI", title: "Power BI Data Modeling & DAX", issuer: "DataCamp" },
      ],
    },
    founder: {
      subtitle: "MAKER, STRATEGIST & BUILDER",
      shortBio: "Taking creative software products from first sketch to launched community.",
      identities: ["Indie Maker", "Product Strategist", "Builder", "Writer"],
      quote: "“Start small, listen closely, and ship every single week.”",
      aboutQuote: "Ideas become real the moment you place them in someone's hands.",
      bio1: "I blend product strategy, visual taste, and rapid prototyping to launch tools for creators and modern teams.",
      bio2: "Obsessed with zero-to-one storytelling, clean onboarding, and software that sparks delight.",
      dualLeft: { tag: "STRATEGY", title: "Founder", desc: "Positioning, launch storytelling, and community-led growth." },
      dualRight: { tag: "EXECUTION", title: "Builder", desc: "Rapid full-stack web apps, visual polish, and weekly shipping." },
      stats: [
        { val: "14k", label: "Active Users" },
        { val: "6", label: "Products Built" },
        { val: "#1", label: "Product Launch" },
      ],
      experience: [
        { period: "2025 — PRESENT", role: "Founder & Product Builder", org: "PortForYow", desc: "Building the visual portfolio studio empowering creators to design and ship personal sites fast.", tags: ["Product", "Design", "Web"] },
        { period: "2023 — 2025", role: "Product Lead", org: "LaunchKit Studio", desc: "Grew creator toolkit from 0 to 14,000 makers with organic storytelling and templates.", tags: ["Growth", "Strategy"] },
      ],
      indexRows: [
        { year: "2026", name: "PortForYow Web Studio", category: "SaaS Tool", stack: "Web • Canvas", link: "Live ↗" },
        { year: "2025", name: "LaunchKit Playbook", category: "Publication", stack: "Strategy", link: "Read ↗" },
        { year: "2024", name: "Creator Pulse", category: "Newsletter", stack: "12k Readers", link: "Archive ↗" },
      ],
      masonry: [
        { title: "Studio Launch Visuals", category: "Product • 2026", ratio: "wide", image: "" },
        { title: "Founder Manifesto", category: "Writing • 2025", ratio: "tall", image: "" },
        { title: "Mobile App Preview", category: "iOS Concept • 2026", ratio: "square", image: "" },
      ],
      stories: [
        { title: "0 → 1 Shipping", sub: "Products & Community", copy: "Turning everyday creative frustrations into focused software products." },
      ],
      skills: ["PRODUCT STRATEGY", "LEADERSHIP", "STORYTELLING", "RAPID PROTOTYPING", "GROWTH & LAUNCH", "UI / UX"],
      technologies: [
        { glyph: "FG", name: "FIGMA" }, { glyph: "NT", name: "NOTION" }, { glyph: "JS", name: "JAVASCRIPT" },
        { glyph: "RE", name: "REACT" }, { glyph: "SB", name: "SUPABASE" }, { glyph: "VC", name: "VERCEL" },
      ],
      projects: [
        { title: "PORTFORYOW STUDIO", role: "Creator & Product Lead", desc: "Visual personal portfolio creator helping makers design and deploy sites effortlessly.", tags: ["Product", "Webapp"], status: "dev", image: "" },
        { title: "LAUNCHKIT PLAYBOOK", role: "Author & Builder", desc: "Interactive launch storytelling toolkit used by 5,000+ indie makers.", tags: ["Strategy", "Web"], status: "live", image: "" },
      ],
      certs: [
        { category: "Strategy", title: "Product-Led Growth Foundations", issuer: "Reforge" },
        { category: "Ventures", title: "Startup School Builder Track", issuer: "Y Combinator" },
      ],
    },
  };

  /* ==========================================================================
     2. SECTION FACTORIES (13 DISTINCT PORTFOLIO SECTIONS)
     ========================================================================== */

  let secIdCounter = 1;
  const nextSecId = () => `sec_${secIdCounter++}`;

  function createSection(type, overrides = {}) {
    const r = ROLE_DATA.engineer;
    const defaults = {
      navbar: { monogram: "A", ctaText: "CONTACT", showThemeToggle: true },
      "pill-nav": {
        initial: "K",
        brand: "kaizen.studio",
        avatar: "",
        ctaText: "Contact",
      },
      "deck-hero": {
        status: "Available for Inquiries",
        dimLine: "Modern",
        boldLine: "visual craft",
        kicker: "DESIGN • MOTION • FILM ✨",
        intro: "Hello, I'm Ren — an independent creative & visual storyteller crafting brand worlds, films, and interactive digital experiences.",
        ctaText: "Send me a message",
        initial: "R",
        cards: [
          { tag: "Film & Direction", title: "solaris / autumn campaign", image: "" },
          { tag: "Brand System", title: "monolith studio / rebrand", image: "" },
          { tag: "Interactive Web", title: "kinetix / launch site", image: "" },
        ],
        trustLabel: "Collaborated with teams at",
        logos: ["SONIC", "VELOCE", "NORDIC", "AURA", "KINETIX", "STUDIO 04"],
      },
      services: {
        headingDim: "Services that",
        headingBold: "shape your story.",
        toolboxLabel: "My creative toolbox",
        tools: ["FG", "PR", "AE", "DR", "BL", "RE"],
        items: [
          { icon: "◎", title: "Creative Direction & Concepting", desc: "End-to-end visual worldbuilding and art direction" },
          { icon: "▶", title: "Motion Design & Video Editing", desc: "Launch films, kinetic reels, and product trailers" },
          { icon: "✦", title: "Brand Identity & Systems", desc: "Typography, visual guidelines, and scalable tokens" },
          { icon: "⌘", title: "Interactive Web Design & Build", desc: "High-craft responsive websites engineered to convert" },
          { icon: "◈", title: "Photography & Lookbuilding", desc: "Editorial portraiture, product shoots, and color grading" },
        ],
      },
      "faq-split": {
        headingDim: "Your questions,",
        headingBold: "answered.",
        openIdx: 0,
        items: [
          { q: "What kind of projects do you typically take on?", a: "I partner with startups, studios, and creators on brand identities, web experiences, campaign films, and visual direction." },
          { q: "How long does a typical engagement take?", a: "Most portfolio or launch sprints take 2–4 weeks from initial kickoff to final delivery and handoff." },
          { q: "Do you work with international or remote clients?", a: "Yes — I collaborate asynchronously across time zones with clear weekly milestones and live preview links." },
          { q: "How do we kick off a project together?", a: "Send a quick note with your timeline and goals. We'll hop on a 20-minute intro call to map scope and next steps." },
        ],
        ctaInitial: "R",
        ctaTitle: "Have a follow-up question? Send me an email!",
        ctaBody: "Reach out anytime about upcoming launches, commissions, or creative collaborations.",
        ctaBtn: "Email Me →",
      },
      "statement-footer": {
        leadText: "Let's",
        highlightText: "create incredible work",
        endText: "together.",
        email: "hello@renstudio.com",
        location: "Based in Manila & Tokyo",
        socials: ["IG", "YT", "X", "IN"],
        wordmark: "STUDIO",
      },
      "os-desktop": {
        osName: "PORTFORYOW OS v2.6",
        clock: "100%  •  ONLINE",
        readmeTitle: "Hello, I'm Sam.",
        readmeBody: "Creative developer & interface tinkerer building playful web tools, expressive micro-apps, and crisp frontend systems.",
        readmeTag: "STATUS: AVAILABLE FOR NEW QUESTS",
        folders: [
          { name: "01_kinetix_app/", meta: "React • Audio • 2026" },
          { name: "02_pixel_synth/", meta: "WebAudio • Canvas" },
          { name: "03_design_os/", meta: "Design System • CSS" },
          { name: "04_open_source/", meta: "18 Repos • MIT" },
        ],
        toolkit: ["TypeScript", "React", "WebGL", "Figma", "Rust", "CSS Grid"],
        contactEmail: "sam@desktop.dev",
      },
      "broadsheet-hero": {
        vol: "VOL. IV — NO. 26",
        edition: "PORTFOLIO CHRONICLE • 2026",
        location: "MANILA / LONDON",
        masthead: "The Clara Vance Review",
        tagline: "Essays, brand narratives, and digital design crafted for enduring clarity.",
        leadHead: "Designing Quiet Software in an Age of Noise",
        leadBody: "Over the past six years, I have helped cultural institutions, founders, and publishers translate complex ideas into timeless digital experiences rooted in strong editorial typography.",
        col2Head: "Selected Commissions",
        col2Body: "Recent work spans editorial rebrands, interactive monographs, and design systems built for longevity rather than passing trends.",
        col3Head: "Dispatches & Notes",
        col3Body: "Currently accepting two editorial or brand direction commissions for Q2. Write directly to request a private case-study dossier.",
      },
      hero: {
        layout: "centered",
        eyebrowPrefix: "Hello,",
        eyebrowBold: "I am",
        firstName: "ALEX",
        lastName: "RIVERA",
        subtitle: r.subtitle,
        portrait: "",
        identities: [...r.identities],
        quote: r.quote,
        showQuote: true,
        showSocials: true,
        socials: ["FB", "IN", "IG", "GH"],
      },
      "dual-hero": {
        leftTag: r.dualLeft.tag,
        leftTitle: r.dualLeft.title,
        leftDesc: r.dualLeft.desc,
        rightTag: r.dualRight.tag,
        rightTitle: r.dualRight.title,
        rightDesc: r.dualRight.desc,
        initial: "A",
        portrait: "",
      },
      bento: {
        initial: "A",
        portrait: "",
        name: "Alex Rivera",
        role: r.subtitle,
        bio: r.shortBio,
        location: "Manila & Remote",
        availability: "Available for Q1 projects",
        stats: JSON.parse(JSON.stringify(r.stats)),
        featuredTag: "FEATURED WORK • 2026",
        featuredTitle: r.projects[0].title,
        featuredDesc: r.projects[0].desc,
        featuredImage: "",
        socials: ["GitHub ↗", "LinkedIn ↗", "Dribbble ↗", "Email ✉"],
      },
      about: {
        headingFirst: "ABOUT",
        headingSecond: "ME",
        photo: "",
        pullQuote: r.aboutQuote,
        bio1: r.bio1,
        bio2: r.bio2,
        showLearnMore: true,
        expanded: false,
        stories: JSON.parse(JSON.stringify(r.stories)),
      },
      experience: {
        headingFirst: "WORK",
        headingSecond: "EXPERIENCE",
        items: JSON.parse(JSON.stringify(r.experience)),
      },
      masonry: {
        headingFirst: "SELECTED",
        headingSecond: "GALLERY",
        items: JSON.parse(JSON.stringify(r.masonry)),
      },
      "index-table": {
        headingFirst: "PROJECT",
        headingSecond: "ARCHIVE",
        activeCategory: "All",
        items: JSON.parse(JSON.stringify(r.indexRows)),
      },
      skills: {
        headingFirst: "MY",
        headingSecond: "SKILLS",
        columns: 3,
        items: [...r.skills],
      },
      technologies: {
        headingFirst: "TECHNO",
        headingSecond: "LOGIES",
        columns: 6,
        items: JSON.parse(JSON.stringify(r.technologies)),
      },
      projects: {
        headingFirst: "MY",
        headingSecond: "PROJECTS",
        columns: 3,
        items: JSON.parse(JSON.stringify(r.projects)),
      },
      certifications: {
        headingFirst: "CERTI",
        headingSecond: "FICATIONS",
        activeCategory: "All",
        items: JSON.parse(JSON.stringify(r.certs)),
      },
      contact: {
        headingFirst: "CONTACT",
        headingSecond: "ME",
        intro: "Have a project in mind, a collaboration, or just want to say hello? Reach out anytime.",
        email: "alex.rivera@email.com",
        phone: "+63 912 345 6789",
        location: "Manila, Philippines",
        availability: "Open to opportunities",
        showForm: true,
      },
    };

    return { id: nextSecId(), type, data: { ...defaults[type], ...overrides } };
  }

  /* ==========================================================================
     3. ARCHITECTURE BUILDER — 6 TRULY DIFFERENT WEB PORTFOLIO LAYOUTS
     ========================================================================== */

  function buildPortfolioByArchitecture(arch, firstName, lastName, roleKey) {
    const r = ROLE_DATA[roleKey] || ROLE_DATA.engineer;
    const fullName = `${firstName} ${lastName}`.trim();
    const mono = (firstName || "A").charAt(0).toUpperCase();
    const emailSlug = `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z0-9.]+/g, "");

    // Sync sidebar identity data (used whenever shell === 'sidebar')
    state.sidebarData = {
      monogram: mono,
      name: fullName,
      role: r.subtitle,
      bio: r.shortBio,
      availability: "Open to opportunities",
      socials: ["GH", "IN", "DR", "✉"],
    };

    if (arch === "gallery-deck") {
      state.theme.shell = "standard";
      return [
        createSection("pill-nav", { initial: mono, brand: `${firstName.toLowerCase()}.studio` }),
        createSection("deck-hero", {
          initial: mono,
          dimLine: roleKey === "engineer" ? "Thoughtful" : "Modern",
          boldLine: roleKey === "engineer" ? "software craft" : "visual renaissance",
          intro: `Hello, I'm ${firstName} — ${r.shortBio}`,
          cards: [
            { tag: r.projects[0]?.tags?.[0] || "Featured", title: (r.projects[0]?.title || "project one").toLowerCase(), image: "" },
            { tag: r.projects[1]?.tags?.[0] || "Campaign", title: (r.projects[1]?.title || "project two").toLowerCase(), image: "" },
            { tag: r.projects[2]?.tags?.[0] || "Studio", title: (r.projects[2]?.title || "project three").toLowerCase(), image: "" },
          ],
        }),
        createSection("projects", { headingFirst: "Latest", headingSecond: "projects.", columns: 2, items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("services", {
          tools: (r.technologies || []).slice(0, 6).map((t) => t.glyph),
        }),
        createSection("faq-split", { ctaInitial: mono }),
        createSection("statement-footer", {
          email: `${emailSlug}@studio.com`,
          wordmark: firstName.toUpperCase(),
        }),
      ];
    }

    if (arch === "retro-os") {
      state.theme.shell = "standard";
      return [
        createSection("os-desktop", {
          osName: `${firstName.toUpperCase()}_OS v2.6`,
          readmeTitle: `Hello, I'm ${fullName}.`,
          readmeBody: r.shortBio,
          folders: (r.projects || []).map((p, idx) => ({
            name: `0${idx + 1}_${p.title.toLowerCase().replace(/\s+/g, "_")}/`,
            meta: (p.tags || []).join(" • "),
          })),
          toolkit: (r.technologies || []).slice(0, 6).map((t) => t.name),
          contactEmail: `${emailSlug}@os.dev`,
        }),
        createSection("experience", { headingFirst: "Changelog &", headingSecond: "Experience", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("contact", { headingFirst: "Open", headingSecond: "Terminal", email: `${emailSlug}@os.dev` }),
      ];
    }

    if (arch === "broadsheet") {
      state.theme.shell = "standard";
      return [
        createSection("broadsheet-hero", {
          masthead: `The ${fullName} Chronicle`,
          tagline: r.quote.replace(/[“”]/g, ""),
          leadBody: `${r.bio1} ${r.bio2}`,
        }),
        createSection("index-table", { headingFirst: "Published", headingSecond: "Works & Archive", items: JSON.parse(JSON.stringify(r.indexRows)) }),
        createSection("experience", { headingFirst: "Curriculum", headingSecond: "Vitae", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("contact", { headingFirst: "Letters &", headingSecond: "Inquiries", email: `${emailSlug}@chronicle.co` }),
      ];
    }

    if (arch === "liquid-glass") {
      state.theme.shell = "standard";
      return [
        createSection("pill-nav", { initial: mono, brand: fullName.toLowerCase().replace(/\s+/g, ".") }),
        createSection("bento", {
          initial: mono,
          name: fullName,
          role: r.subtitle,
          bio: r.shortBio,
          stats: JSON.parse(JSON.stringify(r.stats)),
          featuredTitle: r.projects[0].title,
          featuredDesc: r.projects[0].desc,
        }),
        createSection("projects", { headingFirst: "Selected", headingSecond: "Builds", columns: 3, items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("services", { tools: (r.technologies || []).slice(0, 6).map((t) => t.glyph) }),
        createSection("contact", { headingFirst: "Get in", headingSecond: "Touch", email: `${emailSlug}@aurora.io` }),
      ];
    }

    if (arch === "bento") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono }),
        createSection("bento", {
          initial: mono,
          name: fullName,
          role: r.subtitle,
          bio: r.shortBio,
          stats: JSON.parse(JSON.stringify(r.stats)),
          featuredTitle: r.projects[0].title,
          featuredDesc: r.projects[0].desc,
        }),
        createSection("projects", { columns: 3, items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("experience", { items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("contact", { email: `${emailSlug}@email.com` }),
      ];
    }

    if (arch === "sidebar") {
      state.theme.shell = "sidebar";
      return [
        createSection("about", {
          pullQuote: r.aboutQuote,
          bio1: r.bio1,
          bio2: r.bio2,
          showLearnMore: false,
          stories: JSON.parse(JSON.stringify(r.stories)),
        }),
        createSection("experience", { items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("projects", { columns: 2, items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("technologies", { columns: 4, items: JSON.parse(JSON.stringify(r.technologies)) }),
        createSection("contact", { email: `${emailSlug}@email.com` }),
      ];
    }

    if (arch === "dual-split") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono }),
        createSection("dual-hero", {
          initial: mono,
          leftTag: r.dualLeft.tag,
          leftTitle: r.dualLeft.title,
          leftDesc: r.dualLeft.desc,
          rightTag: r.dualRight.tag,
          rightTitle: r.dualRight.title,
          rightDesc: r.dualRight.desc,
        }),
        createSection("projects", { columns: 3, items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("experience", { items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("skills", { columns: 3, items: [...r.skills] }),
        createSection("contact", { email: `${emailSlug}@email.com` }),
      ];
    }

    if (arch === "swiss-index") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono }),
        createSection("hero", {
          layout: "split",
          firstName: firstName.toUpperCase(),
          lastName: lastName.toUpperCase(),
          subtitle: r.subtitle,
          identities: [...r.identities],
          quote: r.quote,
          showSocials: false,
        }),
        createSection("index-table", { items: JSON.parse(JSON.stringify(r.indexRows)) }),
        createSection("experience", { items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("skills", { columns: 3, items: [...r.skills] }),
        createSection("contact", { email: `${emailSlug}@email.com` }),
      ];
    }

    if (arch === "masonry") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono }),
        createSection("hero", {
          layout: "split",
          firstName: firstName.toUpperCase(),
          lastName: lastName.toUpperCase(),
          subtitle: r.subtitle,
          identities: [...r.identities],
          quote: r.quote,
        }),
        createSection("masonry", { items: JSON.parse(JSON.stringify(r.masonry)) }),
        createSection("about", {
          pullQuote: r.aboutQuote,
          bio1: r.bio1,
          bio2: r.bio2,
          stories: JSON.parse(JSON.stringify(r.stories)),
        }),
        createSection("contact", { email: `${emailSlug}@email.com` }),
      ];
    }

    // Default: 'editorial' (Noir Editorial centered portrait + typewriter + full stacked sections)
    state.theme.shell = "standard";
    return [
      createSection("navbar", { monogram: mono }),
      createSection("hero", {
        layout: "centered",
        firstName: firstName.toUpperCase(),
        lastName: lastName.toUpperCase(),
        subtitle: r.subtitle,
        identities: [...r.identities],
        quote: r.quote,
      }),
      createSection("about", {
        pullQuote: r.aboutQuote,
        bio1: r.bio1,
        bio2: r.bio2,
        stories: JSON.parse(JSON.stringify(r.stories)),
      }),
      createSection("skills", { columns: 3, items: [...r.skills] }),
      createSection("technologies", { columns: 6, items: JSON.parse(JSON.stringify(r.technologies)) }),
      createSection("projects", { columns: 3, items: JSON.parse(JSON.stringify(r.projects)) }),
      createSection("certifications", { items: JSON.parse(JSON.stringify(r.certs)) }),
      createSection("contact", { email: `${emailSlug}@email.com` }),
    ];
  }

  /* ==========================================================================
     4. 6 GENUINELY DISTINCT READY-MADE TEMPLATES
     ========================================================================== */

  const TEMPLATES = [
    {
      id: "kinetic-gallery",
      name: "Kinetic Gallery",
      category: "creative",
      arch: "gallery-deck",
      badge: "Floating Pill + Card Deck",
      subtitle: "Gallery-white 1px architectural rails, tilted photo deck, services, FAQ & bold dark footer",
      paletteKey: "gallery",
      font: "expressive",
      headingFont: "'DM Sans', sans-serif",
      bodyFont: "'Inter', sans-serif",
      surface: "elevated",
      headingStyle: "gallery",
      radius: "22px",
      person: ["Ren", "Sato", "creative"],
    },
    {
      id: "retro-os",
      name: "Retro Desktop OS",
      category: "dev",
      arch: "retro-os",
      badge: "Playable Desktop Windows",
      subtitle: "Classic OS menu bar, draggable windowed folders & crisp neo-retro contrast",
      paletteKey: "retro",
      font: "tech",
      headingFont: "'Space Grotesk', sans-serif",
      bodyFont: "'IBM Plex Mono', monospace",
      surface: "brutal",
      headingStyle: "ruled",
      radius: "10px",
      person: ["Sam", "Okafor", "engineer"],
    },
    {
      id: "editorial-broadsheet",
      name: "Editorial Broadsheet",
      category: "editorial",
      arch: "broadsheet",
      badge: "Newspaper Masthead",
      subtitle: "Warm newsprint parchment, classic serif masthead, vertical column rules & archive",
      paletteKey: "newsprint",
      font: "warm",
      headingFont: "'Playfair Display', Georgia, serif",
      bodyFont: "'Lora', Georgia, serif",
      surface: "hairline",
      headingStyle: "ruled",
      radius: "4px",
      person: ["Clara", "Vance", "founder"],
    },
    {
      id: "liquid-glass",
      name: "Liquid Glass Aurora",
      category: "creative",
      arch: "liquid-glass",
      badge: "Frosted Glass + Glow",
      subtitle: "Translucent liquid-glass Bento panels floating over a vibrant ambient mesh aurora",
      paletteKey: "aurora",
      font: "expressive",
      headingFont: "'Outfit', sans-serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      surface: "glass",
      headingStyle: "clean",
      radius: "24px",
      person: ["Zara", "Chen", "designer"],
    },
    {
      id: "bento-hub",
      name: "Bento Grid Hub",
      category: "creative",
      arch: "bento",
      badge: "Modular Bento Dashboard",
      subtitle: "Warm studio paper asymmetric tiles for profile, stats, featured work & timeline",
      paletteKey: "atelier",
      font: "atelier",
      headingFont: "'Instrument Serif', Georgia, serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      surface: "elevated",
      headingStyle: "clean",
      radius: "24px",
      person: ["Maya", "Lin", "designer"],
    },
    {
      id: "sidebar-command",
      name: "Sticky Sidebar Dev",
      category: "dev",
      arch: "sidebar",
      badge: "Fixed Left Sidebar",
      subtitle: "Anchored left bio & nav sidebar with independent scrolling timeline & work",
      paletteKey: "midnight",
      font: "tech",
      headingFont: "'Bricolage Grotesque', sans-serif",
      bodyFont: "'Inter', sans-serif",
      surface: "hairline",
      headingStyle: "clean",
      radius: "14px",
      person: ["Leo", "Navarro", "engineer"],
    },
    {
      id: "swiss-index",
      name: "Swiss Archive Index",
      category: "editorial",
      arch: "swiss-index",
      badge: "Filterable Directory Table",
      subtitle: "International Swiss grid with crisp ruled headings & filterable archive table",
      paletteKey: "ivory",
      font: "tech",
      headingFont: "'Space Grotesk', sans-serif",
      bodyFont: "'Inter', sans-serif",
      surface: "hairline",
      headingStyle: "ruled",
      radius: "6px",
      person: ["Nino", "Weber", "engineer"],
    },
    {
      id: "masonry-wall",
      name: "Masonry Visual Wall",
      category: "creative",
      arch: "masonry",
      badge: "Staggered Gallery Wall",
      subtitle: "Botanical sage visual-first staggered showcase for photographers, 3D & UI",
      paletteKey: "botanical",
      font: "atelier",
      headingFont: "'Fraunces', Georgia, serif",
      bodyFont: "'DM Sans', sans-serif",
      surface: "hairline",
      headingStyle: "gallery",
      radius: "22px",
      person: ["Aria", "Solis", "creative"],
    },
    {
      id: "dual-craft",
      name: "50/50 Dual Identity",
      category: "dev",
      arch: "dual-split",
      badge: "Split Two-Craft Hero",
      subtitle: "High-contrast 50/50 Designer × Engineer split hero with bold offset cards",
      paletteKey: "crimson",
      font: "expressive",
      headingFont: "'Syne', sans-serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      surface: "brutal",
      headingStyle: "clean",
      radius: "8px",
      person: ["Kai", "Mendoza", "designer"],
    },
    {
      id: "noir-editorial",
      name: "Noir Monochrome",
      category: "editorial",
      arch: "editorial",
      badge: "Centered Portrait Stack",
      subtitle: "Dark charcoal monochrome portrait hero, animated typewriter pill & hairline sections",
      paletteKey: "noir",
      font: "editorial",
      headingFont: "'Montserrat', sans-serif",
      bodyFont: "'Montserrat', sans-serif",
      surface: "hairline",
      headingStyle: "split-tone",
      radius: "20px",
      person: ["Alex", "Rivera", "engineer"],
    },
  ];

  /* ==========================================================================
     5. STATE & DOM REFERENCES
     ========================================================================== */

  const state = {
    mode: "blank",
    title: "My Personal Portfolio",
    handle: "your-name",
    viewport: "edit",
    device: "desktop", // 'desktop' | 'mobile'
    editMode: "edit", // 'edit' | 'preview'
    selectedId: null,
    paletteKey: "noir",
    theme: {
      shell: "standard", // 'standard' | 'sidebar'
      bg: "#111111",
      surface: "#1A1A1A",
      text: "#E8E8E8",
      muted: "#999999",
      accent: "#E5E2DF",
      firstName: "#8F8A85",
      font: "editorial",
      headingFont: "",
      bodyFont: "",
      surfaceStyle: "hairline",
      headingStyle: "clean",
      radius: "20px",
    },
    sidebarData: {
      monogram: "A",
      name: "Alex Rivera",
      role: "SOFTWARE ENGINEER",
      bio: "I build fast web apps, thoughtful UI architecture, and reliable developer tools.",
      availability: "Open to opportunities",
      socials: ["GH", "IN", "DR", "✉"],
    },
    sections: [],
    freeElements: [],
    elementOverrides: { desktop: {}, mobile: {} },
    groups: [],
    surprisePrefs: {
      firstName: "Alex",
      lastName: "Rivera",
      role: "engineer",
      color: "noir",
      layout: "bento",
      design: "hairline",
      style: "editorial",
    },
  };

  let pendingUploadCallback = null;
  let typewriterTimer = null;

  const studioApp = document.getElementById("studioApp");
  const pfCanvas = document.getElementById("pfCanvas");
  const sectionsRoot = document.getElementById("sectionsRoot");
  const blankState = document.getElementById("blankState");
  const activeModeBadge = document.getElementById("activeModeBadge");
  const rerollSurpriseBtn = document.getElementById("rerollSurpriseBtn");
  const studioHandle = document.getElementById("studioHandle");
  const pageTitleInput = document.getElementById("pageTitleInput");
  const imageUploadInput = document.getElementById("imageUploadInput");

  const sectionInspector = document.getElementById("sectionInspector");
  const pageInspector = document.getElementById("pageInspector");
  const inspSectionTitle = document.getElementById("inspSectionTitle");
  const inspDynamicControls = document.getElementById("inspDynamicControls");
  const layersList = document.getElementById("layersList");
  const sectionCountLabel = document.getElementById("sectionCountLabel");

  const launcherModal = document.getElementById("launcherModal");
  const screenChoices = document.getElementById("screenChoices");
  const screenTemplates = document.getElementById("screenTemplates");
  const screenSurprise = document.getElementById("screenSurprise");

  /* ==========================================================================
     6. HELPERS & THEME ENGINE
     ========================================================================== */

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeHex(hex, fallback = "#111111") {
    return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : fallback;
  }

  function isHexDark(hex) {
    const c = normalizeHex(hex).slice(1);
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 132;
  }

  function hexToRgba(hex, alpha) {
    const c = normalizeHex(hex).slice(1);
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function applyPalette(key) {
    const p = PALETTES[key];
    if (!p) return;
    state.paletteKey = key;
    state.theme.bg = p.bg;
    state.theme.surface = p.surface;
    state.theme.text = p.text;
    state.theme.muted = p.muted;
    state.theme.accent = p.accent;
    state.theme.firstName = p.firstName;
  }

  const FONT_CATALOG = [
    {
      group: "Modern Sans",
      fonts: [
        { name: "Montserrat", value: "'Montserrat', sans-serif" },
        { name: "Plus Jakarta Sans", value: "'Plus Jakarta Sans', sans-serif" },
        { name: "Inter", value: "'Inter', sans-serif" },
        { name: "DM Sans", value: "'DM Sans', sans-serif" },
        { name: "Outfit", value: "'Outfit', sans-serif" },
        { name: "Poppins", value: "'Poppins', sans-serif" },
        { name: "Space Grotesk", value: "'Space Grotesk', sans-serif" },
        { name: "Manrope", value: "'Manrope', sans-serif" },
      ],
    },
    {
      group: "Bold Display & Creative",
      fonts: [
        { name: "Syne", value: "'Syne', sans-serif" },
        { name: "Bricolage Grotesque", value: "'Bricolage Grotesque', sans-serif" },
        { name: "Oswald", value: "'Oswald', sans-serif" },
        { name: "Bebas Neue", value: "'Bebas Neue', sans-serif" },
        { name: "Unbounded", value: "'Unbounded', sans-serif" },
        { name: "Righteous", value: "'Righteous', cursive" },
      ],
    },
    {
      group: "Editorial Serif",
      fonts: [
        { name: "Playfair Display", value: "'Playfair Display', Georgia, serif" },
        { name: "Instrument Serif", value: "'Instrument Serif', Georgia, serif" },
        { name: "Fraunces", value: "'Fraunces', Georgia, serif" },
        { name: "Cormorant Garamond", value: "'Cormorant Garamond', Georgia, serif" },
        { name: "DM Serif Display", value: "'DM Serif Display', Georgia, serif" },
        { name: "Lora", value: "'Lora', Georgia, serif" },
        { name: "Merriweather", value: "'Merriweather', Georgia, serif" },
      ],
    },
    {
      group: "Developer & Technical Mono",
      fonts: [
        { name: "JetBrains Mono", value: "'JetBrains Mono', monospace" },
        { name: "Space Mono", value: "'Space Mono', monospace" },
        { name: "Fira Code", value: "'Fira Code', monospace" },
        { name: "IBM Plex Mono", value: "'IBM Plex Mono', monospace" },
      ],
    },
    {
      group: "Handwritten & Signature",
      fonts: [
        { name: "Caveat", value: "'Caveat', cursive" },
        { name: "Pacifico", value: "'Pacifico', cursive" },
        { name: "Dancing Script", value: "'Dancing Script', cursive" },
      ],
    },
  ];

  function populateFontSelect(selectEl, includeInherit = false) {
    if (!selectEl) return;
    const prev = selectEl.value;
    selectEl.innerHTML = "";
    if (includeInherit) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Theme Default (Inherit)";
      selectEl.appendChild(opt);
    }
    FONT_CATALOG.forEach(({ group, fonts }) => {
      const og = document.createElement("optgroup");
      og.label = group;
      fonts.forEach((f) => {
        const opt = document.createElement("option");
        opt.value = f.value;
        opt.textContent = f.name;
        opt.style.fontFamily = f.value;
        og.appendChild(opt);
      });
      selectEl.appendChild(og);
    });
    if (prev) selectEl.value = prev;
  }

  populateFontSelect(document.getElementById("globalHeadingFont"), false);
  populateFontSelect(document.getElementById("globalBodyFont"), false);
  populateFontSelect(document.getElementById("elFontFamily"), true);

  const FONT_PAIRINGS = {
    editorial: {
      heading: "'Montserrat', sans-serif",
      body: "'Montserrat', sans-serif",
      serif: "'Playfair Display', Georgia, serif",
    },
    atelier: {
      heading: "'Instrument Serif', Georgia, serif",
      body: "'Plus Jakarta Sans', sans-serif",
      serif: "'Instrument Serif', Georgia, serif",
    },
    tech: {
      heading: "'JetBrains Mono', monospace",
      body: "'Plus Jakarta Sans', sans-serif",
      serif: "'JetBrains Mono', monospace",
    },
    expressive: {
      heading: "'Syne', sans-serif",
      body: "'Inter', sans-serif",
      serif: "'Playfair Display', Georgia, serif",
    },
    warm: {
      heading: "'Fraunces', Georgia, serif",
      body: "'Space Grotesk', sans-serif",
      serif: "'Fraunces', Georgia, serif",
    },
  };

  function getResolvedFonts() {
    const pair = FONT_PAIRINGS[state.theme.font] || FONT_PAIRINGS.editorial;
    return {
      heading: state.theme.headingFont || pair.heading,
      body: state.theme.bodyFont || pair.body,
      serif: state.theme.headingFont || pair.serif,
    };
  }

  function applyThemeToCanvas() {
    const t = state.theme;
    const bgDark = isHexDark(t.bg);
    const accentDark = isHexDark(t.accent);
    const fonts = getResolvedFonts();

    pfCanvas.style.setProperty("--pf-bg", t.bg);
    pfCanvas.style.setProperty("--pf-surface", t.surface);
    pfCanvas.style.setProperty("--pf-header-bg", hexToRgba(t.bg, 0.92));
    pfCanvas.style.setProperty("--pf-text", t.text);
    pfCanvas.style.setProperty("--pf-muted", t.muted);
    pfCanvas.style.setProperty("--pf-accent", t.accent);
    pfCanvas.style.setProperty("--pf-on-accent", accentDark ? "#FFFFFF" : "#181716");
    pfCanvas.style.setProperty("--pf-first-name", t.firstName || (bgDark ? "#8F8A85" : "#78736E"));
    pfCanvas.style.setProperty(
      "--pf-border",
      bgDark ? "rgba(255, 255, 255, 0.14)" : "rgba(17, 17, 17, 0.12)"
    );
    pfCanvas.style.setProperty("--pf-accent-tint", hexToRgba(t.accent, bgDark ? 0.09 : 0.07));
    pfCanvas.style.setProperty("--pf-radius", t.radius);
    pfCanvas.style.setProperty("--pf-font-heading", fonts.heading);
    pfCanvas.style.setProperty("--pf-font-body", fonts.body);
    pfCanvas.style.setProperty("--pf-font-serif", fonts.serif);
    studioApp.style.setProperty("--pf-outer-bg", t.bg);

    pfCanvas.dataset.font = t.font;
    pfCanvas.dataset.surface = t.surfaceStyle;
    pfCanvas.dataset.headingStyle = t.headingStyle || "clean";
    pfCanvas.dataset.shell = t.shell;

    document.getElementById("inputPageBg").value = normalizeHex(t.bg);
    document.getElementById("inputCardBg").value = normalizeHex(t.surface);
    document.getElementById("inputInkColor").value = normalizeHex(t.text);
    document.getElementById("inputAccentColor").value = normalizeHex(t.accent);

    const headSel = document.getElementById("globalHeadingFont");
    const bodySel = document.getElementById("globalBodyFont");
    if (headSel) headSel.value = fonts.heading;
    if (bodySel) bodySel.value = fonts.body;

    syncSegmented("#pageShellSelector", "shell", t.shell);
    syncSegmented("#fontSelector", "font", t.font);
    syncSegmented("#surfaceSelector", "surface", t.surfaceStyle);
    syncSegmented("#headingStyleSelector", "hstyle", t.headingStyle || "clean");
    syncSegmented("#radiusSelector", "radius", t.radius);
  }

  function syncSegmented(sel, key, val) {
    document.querySelectorAll(`${sel} .seg-btn`).forEach((btn) => {
      btn.classList.toggle("active", btn.dataset[key] === val);
    });
  }

  /* ==========================================================================
     7. RENDER ENGINE (ALL 13 SECTION TYPES + STICKY SIDEBAR SHELL)
     ========================================================================== */

  function getNavLinksFromSections() {
    const labelMap = {
      bento: "Overview",
      "deck-hero": "Home",
      "os-desktop": "Desktop",
      "broadsheet-hero": "Edition",
      about: "About",
      projects: "Projects",
      services: "Services",
      experience: "Experience",
      masonry: "Gallery",
      "index-table": "Archive",
      skills: "Skills",
      technologies: "Tech",
      certifications: "Certs",
      "faq-split": "FAQ",
      contact: "Contact",
      "statement-footer": "Contact",
    };
    const seen = new Set();
    const out = [];
    state.sections.forEach((s) => {
      const label = labelMap[s.type];
      if (!label || seen.has(label)) return;
      seen.add(label);
      out.push({
        id: s.type === "contact" || s.type === "statement-footer" ? "pf-contact" : s.id,
        label,
      });
    });
    return out;
  }

  function resolveNavOptions(sec, targetCount = 4) {
    if (Array.isArray(sec.data.navItems) && sec.data.navItems.length > 0) {
      return sec.data.navItems;
    }
    const base = getNavLinksFromSections()
      .filter((l) => l.label !== "Contact")
      .map((l) => ({ label: l.label, href: `#${l.id}` }));

    const fallbacks = [
      { label: "Home", href: "#top" },
      { label: "Work", href: "#top" },
      { label: "About", href: "#top" },
      { label: "Services", href: "#top" },
      { label: "Resume", href: "#top" },
    ];
    const used = new Set(base.map((b) => b.label.toLowerCase()));
    for (const fb of fallbacks) {
      if (base.length >= targetCount) break;
      if (!used.has(fb.label.toLowerCase())) {
        base.push(fb);
        used.add(fb.label.toLowerCase());
      }
    }
    return base.slice(0, targetCount);
  }

  function renderSectionContent(sec) {
    const d = sec.data;
    const isEdit = state.viewport === "edit";
    const ce = isEdit ? `contenteditable="true" spellcheck="false"` : "";

    switch (sec.type) {
      case "pill-nav": {
        const navLinks = resolveNavOptions(sec, 4);
        return `
          <div class="pf-pill-nav-wrap">
            <header class="pf-pill-nav">
              <div class="pf-pill-brand">
                <span class="pf-pill-avatar">${d.avatar ? `<img src="${d.avatar}" alt="Avatar" />` : escapeHtml(d.initial || "R")}</span>
                <span ${ce} data-bind="brand">${escapeHtml(d.brand || "studio")}</span>
              </div>
              <nav class="pf-nav-links">
                ${navLinks.map((l, idx) => `<a href="${escapeHtml(l.href)}" data-nav-idx="${idx}">${escapeHtml(l.label)}</a>`).join("")}
              </nav>
              <a class="pf-pill-contact" href="#pf-contact" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "Contact")}</a>
            </header>
          </div>
        `;
      }

      case "deck-hero":
        return `
          <section class="pf-deck-hero-outer">
            <div class="pf-deck-rails">
              <div class="pf-deck-hero">
                <div>
                  <div class="deck-status-pill">
                    <i class="pf-avail-dot"></i>
                    <span ${ce} data-bind="status">${escapeHtml(d.status)}</span>
                  </div>
                  <h1 class="deck-headline">
                    <span class="dim" ${ce} data-bind="dimLine">${escapeHtml(d.dimLine)}</span>
                    <span class="strong" ${ce} data-bind="boldLine">${escapeHtml(d.boldLine)}</span>
                  </h1>
                  <span class="deck-kicker" ${ce} data-bind="kicker">${escapeHtml(d.kicker)}</span>
                  <p class="deck-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                  <a href="#pf-contact" class="deck-cta-btn">
                    <span class="deck-cta-av">${escapeHtml(d.initial || "R")}</span>
                    <span ${ce} data-bind="ctaText">${escapeHtml(d.ctaText)}</span>
                  </a>
                </div>
                <div class="deck-stack">
                  ${(d.cards || [])
                    .slice(0, 3)
                    .map(
                      (c, i) => `
                    <article class="deck-card dc-${i}">
                      ${c.image ? `<img src="${c.image}" alt="${escapeHtml(c.title)}" />` : ""}
                      <span class="deck-card-tag" ${ce} data-nested="cards" data-idx="${i}" data-field="tag">${escapeHtml(c.tag)}</span>
                      <span class="deck-card-title" ${ce} data-nested="cards" data-idx="${i}" data-field="title">${escapeHtml(c.title)}</span>
                      <button type="button" class="pf-upload-overlay" data-upload="deck-card" data-idx="${i}">📷 Photo</button>
                    </article>
                  `
                    )
                    .join("")}
                </div>
              </div>
              <div class="deck-trust-bar">
                <span class="deck-trust-label" ${ce} data-bind="trustLabel">${escapeHtml(d.trustLabel)}</span>
                <div class="deck-trust-logos">
                  ${(d.logos || []).map((lg, i) => `<span ${ce} data-list="logos" data-idx="${i}">${escapeHtml(lg)}</span>`).join("")}
                </div>
              </div>
            </div>
          </section>
        `;

      case "services":
        return `
          <section class="pf-container" id="${sec.id}">
            <div class="pf-services-grid">
              <div>
                <h2 class="pf-sec-title" style="margin-bottom:14px">
                  <span class="tone-muted" ${ce} data-bind="headingDim">${escapeHtml(d.headingDim)}</span><br />
                  <span class="tone-accent" ${ce} data-bind="headingBold">${escapeHtml(d.headingBold)}</span>
                </h2>
                <div class="srv-toolbox">
                  <span class="srv-toolbox-label" ${ce} data-bind="toolboxLabel">${escapeHtml(d.toolboxLabel)}</span>
                  <div class="srv-tools-row">
                    ${(d.tools || []).map((t, i) => `<span class="srv-tool-tile" ${ce} data-list="tools" data-idx="${i}">${escapeHtml(t)}</span>`).join("")}
                  </div>
                </div>
              </div>
              <div class="srv-list">
                ${(d.items || [])
                  .map(
                    (it, i) => `
                  <div class="srv-row">
                    <span class="srv-badge">${escapeHtml(it.icon || "✦")}</span>
                    <div>
                      <strong ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(it.title)}</strong>
                      <small ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(it.desc)}</small>
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>
          </section>
        `;

      case "faq-split":
        return `
          <section class="pf-container" id="${sec.id}">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingDim">${escapeHtml(d.headingDim)}</span>
              <span class="tone-accent" ${ce} data-bind="headingBold">${escapeHtml(d.headingBold)}</span>
            </h2>
            <div class="pf-faq-grid">
              <div class="faq-list">
                ${(d.items || [])
                  .map((it, i) => {
                    const isOpen = d.openIdx === i;
                    return `
                    <article class="faq-item pf-card-surface">
                      <button type="button" class="faq-q-btn" data-action="toggle-faq" data-idx="${i}">
                        <span><span class="faq-num">0${i + 1}</span><span ${ce} data-nested="items" data-idx="${i}" data-field="q">${escapeHtml(it.q)}</span></span>
                        <span>${isOpen ? "−" : "+"}</span>
                      </button>
                      ${isOpen ? `<p class="faq-answer" ${ce} data-nested="items" data-idx="${i}" data-field="a">${escapeHtml(it.a)}</p>` : ""}
                    </article>`;
                  })
                  .join("")}
              </div>
              <aside class="faq-cta-card pf-card-surface">
                <span class="pf-pill-avatar" style="width:44px;height:44px;font-size:1rem">${escapeHtml(d.ctaInitial || "R")}</span>
                <h3 ${ce} data-bind="ctaTitle">${escapeHtml(d.ctaTitle)}</h3>
                <p ${ce} data-bind="ctaBody">${escapeHtml(d.ctaBody)}</p>
                <a href="#pf-contact" class="pf-cta-pill" ${ce} data-bind="ctaBtn">${escapeHtml(d.ctaBtn)}</a>
              </aside>
            </div>
          </section>
        `;

      case "statement-footer":
        return `
          <footer class="pf-statement-footer" id="pf-contact">
            <div class="sf-inner">
              <h2 class="sf-headline">
                <span ${ce} data-bind="leadText">${escapeHtml(d.leadText)}</span>
                <em style="font-style:normal;color:#FFFFFF" ${ce} data-bind="highlightText">${escapeHtml(d.highlightText)}</em>
                <span ${ce} data-bind="endText">${escapeHtml(d.endText)}</span>
              </h2>
              <div class="sf-meta-bar">
                <div>
                  <span style="display:block;font-size:0.7rem;color:#888;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px">Email</span>
                  <span class="sf-email" ${ce} data-bind="email">${escapeHtml(d.email)}</span>
                </div>
                <div style="font-size:0.82rem;color:#999" ${ce} data-bind="location">${escapeHtml(d.location)}</div>
                <div class="pf-socials-row">
                  ${(d.socials || ["IG", "YT", "X", "IN"]).map((s) => `<span class="pf-social-circle" style="background:#181818;color:#fff;border-color:rgba(255,255,255,.2)">${escapeHtml(s)}</span>`).join("")}
                </div>
              </div>
              <div class="sf-wordmark" ${ce} data-bind="wordmark">${escapeHtml(d.wordmark)}</div>
            </div>
          </footer>
        `;

      case "os-desktop":
        return `
          <section class="pf-os-section" id="${sec.id}">
            <div class="os-menubar">
              <div class="os-menu-items">
                <span>❖</span>
                <span ${ce} data-bind="osName">${escapeHtml(d.osName)}</span>
                <span>File</span><span>Work</span><span>Contact</span>
              </div>
              <span ${ce} data-bind="clock">${escapeHtml(d.clock)}</span>
            </div>
            <div class="os-desktop-grid">
              <article class="os-window">
                <div class="os-win-bar">
                  <span class="os-dots"><i></i><i></i><i></i></span>
                  <span>README.txt</span>
                  <span>—</span>
                </div>
                <div class="os-win-body">
                  <h2 ${ce} data-bind="readmeTitle">${escapeHtml(d.readmeTitle)}</h2>
                  <p ${ce} data-bind="readmeBody">${escapeHtml(d.readmeBody)}</p>
                  <span class="pf-tech-chip" ${ce} data-bind="readmeTag">${escapeHtml(d.readmeTag)}</span>
                </div>
              </article>

              <article class="os-window">
                <div class="os-win-bar">
                  <span class="os-dots"><i></i><i></i><i></i></span>
                  <span>SELECTED_WORK/</span>
                  <span>${(d.folders || []).length} items</span>
                </div>
                <div class="os-win-body">
                  <div class="os-folder-list">
                    ${(d.folders || [])
                      .map(
                        (f, i) => `
                      <div class="os-file-item">
                        <strong ${ce} data-nested="folders" data-idx="${i}" data-field="name">${escapeHtml(f.name)}</strong>
                        <small ${ce} data-nested="folders" data-idx="${i}" data-field="meta">${escapeHtml(f.meta)}</small>
                      </div>
                    `
                      )
                      .join("")}
                  </div>
                </div>
              </article>

              <article class="os-window">
                <div class="os-win-bar">
                  <span class="os-dots"><i></i><i></i><i></i></span>
                  <span>TOOLKIT.cfg</span>
                  <span>OK</span>
                </div>
                <div class="os-win-body">
                  <div class="pf-tech-chips">
                    ${(d.toolkit || []).map((t, i) => `<span class="pf-tech-chip" ${ce} data-list="toolkit" data-idx="${i}">${escapeHtml(t)}</span>`).join("")}
                  </div>
                </div>
              </article>

              <article class="os-window">
                <div class="os-win-bar">
                  <span class="os-dots"><i></i><i></i><i></i></span>
                  <span>CONTACT.app</span>
                  <span>↗</span>
                </div>
                <div class="os-win-body">
                  <p style="margin-bottom:10px">Direct dispatch:</p>
                  <strong style="font-family:var(--font-mono);font-size:0.9rem" ${ce} data-bind="contactEmail">${escapeHtml(d.contactEmail)}</strong>
                </div>
              </article>
            </div>
          </section>
        `;

      case "broadsheet-hero":
        return `
          <section class="pf-broadsheet" id="${sec.id}">
            <div class="bs-top-meta">
              <span ${ce} data-bind="vol">${escapeHtml(d.vol)}</span>
              <span ${ce} data-bind="edition">${escapeHtml(d.edition)}</span>
              <span ${ce} data-bind="location">${escapeHtml(d.location)}</span>
            </div>
            <div class="bs-masthead">
              <h1 ${ce} data-bind="masthead">${escapeHtml(d.masthead)}</h1>
              <p ${ce} data-bind="tagline">${escapeHtml(d.tagline)}</p>
            </div>
            <div class="bs-columns">
              <article class="bs-col">
                <h3 ${ce} data-bind="leadHead">${escapeHtml(d.leadHead)}</h3>
                <p ${ce} data-bind="leadBody">${escapeHtml(d.leadBody)}</p>
              </article>
              <article class="bs-col">
                <h3 ${ce} data-bind="col2Head">${escapeHtml(d.col2Head)}</h3>
                <p ${ce} data-bind="col2Body">${escapeHtml(d.col2Body)}</p>
              </article>
              <article class="bs-col">
                <h3 ${ce} data-bind="col3Head">${escapeHtml(d.col3Head)}</h3>
                <p ${ce} data-bind="col3Body">${escapeHtml(d.col3Body)}</p>
              </article>
            </div>
          </section>
        `;

      case "navbar": {
        const navLinks = resolveNavOptions(sec, 4);
        const isDark = isHexDark(state.theme.bg);
        return `
          <header class="pf-navbar">
            <div class="pf-nav-inner">
              <div class="pf-monogram" ${ce} data-bind="monogram">${escapeHtml(d.monogram || "A")}</div>
              <nav class="pf-nav-links">
                ${navLinks.map((l, idx) => `<a href="${escapeHtml(l.href)}" data-nav-idx="${idx}">${escapeHtml(l.label)}</a>`).join("")}
              </nav>
              <div class="pf-nav-actions">
                ${
                  d.showThemeToggle
                    ? `<button class="pf-theme-toggle" data-action="toggle-pf-theme" title="Toggle Dark / Light Mode">${isDark ? "☀" : "☾"}</button>`
                    : ""
                }
                <a class="pf-cta-pill" href="#pf-contact" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "CONTACT")}</a>
              </div>
            </div>
          </header>
        `;
      }

      case "hero": {
        const init = (d.firstName || "A").charAt(0).toUpperCase();
        const portraitHtml = `
          <div class="pf-portrait-box">
            ${
              d.portrait
                ? `<img src="${d.portrait}" alt="${escapeHtml(d.firstName)} portrait" />`
                : `<div class="pf-photo-placeholder"><span class="big-init">${escapeHtml(init)}</span><span>Upload portrait</span></div>`
            }
            <button type="button" class="pf-upload-overlay" data-upload="hero-portrait">📷 Upload Photo</button>
          </div>
        `;
        const typewriterHtml = `
          <div class="pf-typewriter-pill">
            <span class="tw-prefix">A</span>
            <span class="tw-word" data-tw-words="${escapeHtml((d.identities || ["Creator"]).join("|"))}">${escapeHtml((d.identities && d.identities[0]) || "Creator")}</span>
            <span class="tw-cursor"></span>
          </div>
        `;
        const socialsHtml = d.showSocials
          ? `<div class="pf-find-divider">FIND ME ON</div>
             <div class="pf-socials-row">${(d.socials || ["FB", "IN", "IG", "GH"]).map((s) => `<span class="pf-social-circle">${escapeHtml(s)}</span>`).join("")}</div>`
          : "";

        if (d.layout === "split") {
          return `
            <section class="pf-container pf-hero">
              <div class="pf-hero-split">
                <div>
                  <p class="pf-hero-eyebrow"><span ${ce} data-bind="eyebrowPrefix">${escapeHtml(d.eyebrowPrefix)}</span> <strong ${ce} data-bind="eyebrowBold">${escapeHtml(d.eyebrowBold)}</strong></p>
                  <h1 class="pf-hero-name">
                    <span class="first-name" ${ce} data-bind="firstName">${escapeHtml(d.firstName)}</span>
                    <span class="last-name" ${ce} data-bind="lastName">${escapeHtml(d.lastName)}</span>
                  </h1>
                  <p class="pf-hero-role" ${ce} data-bind="subtitle">${escapeHtml(d.subtitle)}</p>
                  ${typewriterHtml}
                  ${d.showQuote ? `<p class="pf-hero-quote" style="margin-inline:0" ${ce} data-bind="quote">${escapeHtml(d.quote)}</p>` : ""}
                  ${socialsHtml}
                </div>
                <div style="display:flex;justify-content:center">${portraitHtml}</div>
              </div>
            </section>
          `;
        }

        return `
          <section class="pf-container pf-hero">
            <p class="pf-hero-eyebrow"><span ${ce} data-bind="eyebrowPrefix">${escapeHtml(d.eyebrowPrefix)}</span> <strong ${ce} data-bind="eyebrowBold">${escapeHtml(d.eyebrowBold)}</strong></p>
            <h1 class="pf-hero-name">
              <span class="first-name" ${ce} data-bind="firstName">${escapeHtml(d.firstName)}</span>
              <span class="last-name" ${ce} data-bind="lastName">${escapeHtml(d.lastName)}</span>
            </h1>
            <p class="pf-hero-role" ${ce} data-bind="subtitle">${escapeHtml(d.subtitle)}</p>
            <div class="pf-hero-centered-body">
              ${portraitHtml}
              ${typewriterHtml}
              ${d.showQuote ? `<p class="pf-hero-quote" ${ce} data-bind="quote">${escapeHtml(d.quote)}</p>` : ""}
              ${socialsHtml}
            </div>
          </section>
        `;
      }

      case "dual-hero":
        return `
          <section class="pf-dual-hero">
            <div class="dual-half dual-left">
              <span class="dual-tag" ${ce} data-bind="leftTag">${escapeHtml(d.leftTag)}</span>
              <h1 class="dual-title" ${ce} data-bind="leftTitle">${escapeHtml(d.leftTitle)}</h1>
              <p class="dual-desc" ${ce} data-bind="leftDesc">${escapeHtml(d.leftDesc)}</p>
            </div>
            <div class="dual-center-avatar">
              ${
                d.portrait
                  ? `<img src="${d.portrait}" alt="Portrait" />`
                  : `<span style="font-weight:900;font-size:2rem;color:var(--pf-accent)">${escapeHtml(d.initial || "A")}</span>`
              }
            </div>
            <div class="dual-half dual-right">
              <span class="dual-tag" ${ce} data-bind="rightTag">${escapeHtml(d.rightTag)}</span>
              <h1 class="dual-title" ${ce} data-bind="rightTitle">${escapeHtml(d.rightTitle)}</h1>
              <p class="dual-desc" ${ce} data-bind="rightDesc">${escapeHtml(d.rightDesc)}</p>
            </div>
          </section>
        `;

      case "bento":
        return `
          <section class="pf-container" id="${sec.id}">
            <div class="pf-bento-grid">
              <!-- Main 2x2 Profile Tile -->
              <div class="bento-tile bento-hero-tile pf-card-surface">
                <div>
                  <div class="bento-avatar-row">
                    <div class="bento-avatar" data-upload="bento-avatar" title="Click to upload avatar">
                      ${d.portrait ? `<img src="${d.portrait}" alt="Avatar" />` : escapeHtml(d.initial || "A")}
                    </div>
                    <div>
                      <h1 class="bento-name" ${ce} data-bind="name">${escapeHtml(d.name)}</h1>
                      <p class="bento-role" ${ce} data-bind="role">${escapeHtml(d.role)}</p>
                    </div>
                  </div>
                  <p class="bento-bio" ${ce} data-bind="bio">${escapeHtml(d.bio)}</p>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap">
                  <a href="#pf-contact" class="pf-cta-pill">Let's Collaborate →</a>
                </div>
              </div>

              <!-- Status & Location Tile -->
              <div class="bento-tile bento-status-tile pf-card-surface">
                <span class="bento-kicker">Currently Based In</span>
                <div>
                  <strong style="display:block;font-size:1.1rem;margin-bottom:8px" ${ce} data-bind="location">${escapeHtml(d.location)}</strong>
                  <span style="font-size:0.8rem;font-weight:600"><i class="pf-avail-dot"></i><span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                </div>
              </div>

              <!-- Highlight Metrics Tile -->
              <div class="bento-tile bento-stats-tile pf-card-surface">
                <span class="bento-kicker">By The Numbers</span>
                <div class="bento-stats-row">
                  ${(d.stats || [])
                    .map(
                      (st, i) => `
                    <div class="bento-stat">
                      <strong ${ce} data-nested="stats" data-idx="${i}" data-field="val">${escapeHtml(st.val)}</strong>
                      <small ${ce} data-nested="stats" data-idx="${i}" data-field="label">${escapeHtml(st.label)}</small>
                    </div>
                  `
                    )
                    .join("")}
                </div>
              </div>

              <!-- Featured Case Study Tile -->
              <div class="bento-tile bento-feature-tile pf-card-surface">
                <div class="bento-feat-banner">
                  ${d.featuredImage ? `<img src="${d.featuredImage}" alt="Featured work" />` : ""}
                  <span ${ce} data-bind="featuredTag">${escapeHtml(d.featuredTag)}</span>
                </div>
                <div>
                  <h3 style="margin:0 0 6px;font-size:1.12rem;font-weight:800" ${ce} data-bind="featuredTitle">${escapeHtml(d.featuredTitle)}</h3>
                  <p style="margin:0;font-size:0.84rem;color:var(--pf-muted);line-height:1.55" ${ce} data-bind="featuredDesc">${escapeHtml(d.featuredDesc)}</p>
                </div>
              </div>

              <!-- Social Links Tile -->
              <div class="bento-tile bento-links-tile pf-card-surface">
                <div>
                  <span class="bento-kicker">Find Me Elsewhere</span>
                  <h3 style="margin:0;font-family:var(--pf-font-heading);font-size:1.35rem;line-height:1.15">Let's build something memorable together.</h3>
                </div>
                <div class="pf-tech-chips">
                  ${(d.socials || [])
                    .map((s, i) => `<span class="pf-tech-chip" style="padding:8px 13px;font-size:0.78rem" ${ce} data-list="socials" data-idx="${i}">${escapeHtml(s)}</span>`)
                    .join("")}
                </div>
              </div>
            </div>
          </section>
        `;

      case "experience":
        return `
          <section class="pf-container" id="${sec.id}">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
              <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="pf-timeline">
              ${(d.items || [])
                .map(
                  (item, i) => `
                <article class="pf-timeline-item pf-card-surface">
                  <div class="tl-period" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</div>
                  <div>
                    <h3 class="tl-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</h3>
                    <p class="tl-org" ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</p>
                    <p class="tl-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                    <div class="pf-tech-chips">
                      ${(item.tags || []).map((t) => `<span class="pf-tech-chip">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;

      case "index-table": {
        const cats = ["All", ...new Set((d.items || []).map((r) => r.category))];
        const activeCat = cats.includes(d.activeCategory) ? d.activeCategory : "All";
        const rows = (d.items || [])
          .map((item, origIdx) => ({ ...item, origIdx }))
          .filter((r) => activeCat === "All" || r.category === activeCat);

        return `
          <section class="pf-container" id="${sec.id}">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
              <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="pf-cert-tabs">
              ${cats
                .map(
                  (cat) => `
                <button type="button" class="pf-cert-tab ${cat === activeCat ? "active" : ""}" data-action="filter-index" data-cat="${escapeHtml(cat)}">
                  ${escapeHtml(cat)}
                </button>
              `
                )
                .join("")}
            </div>
            <div class="pf-index-head">
              <span>Year</span><span>Project</span><span class="idx-cat">Category</span><span class="idx-stack">Stack</span><span style="text-align:right">Link</span>
            </div>
            <div>
              ${rows
                .map(
                  (r) => `
                <div class="pf-index-row">
                  <span class="idx-year" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="year">${escapeHtml(r.year)}</span>
                  <span class="idx-name" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="name">${escapeHtml(r.name)}</span>
                  <span class="idx-cat" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="category">${escapeHtml(r.category)}</span>
                  <span class="idx-stack" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="stack">${escapeHtml(r.stack)}</span>
                  <span class="idx-link" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="link">${escapeHtml(r.link)}</span>
                </div>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      case "masonry":
        return `
          <section class="pf-container" id="${sec.id}">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
              <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="pf-masonry-grid">
              ${(d.items || [])
                .map(
                  (m, i) => `
                <article class="pf-masonry-card pf-card-surface">
                  <div class="masonry-media ratio-${escapeHtml(m.ratio || "square")}">
                    ${
                      m.image
                        ? `<img src="${m.image}" alt="${escapeHtml(m.title)}" />`
                        : `<span class="pf-proj-placeholder-tag" style="margin-top:0">${escapeHtml(m.title)}</span>`
                    }
                    <button type="button" class="pf-upload-overlay" data-upload="masonry-shot" data-idx="${i}">📷 Upload Shot</button>
                  </div>
                  <div class="masonry-meta">
                    <div>
                      <strong ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(m.title)}</strong>
                      <small ${ce} data-nested="items" data-idx="${i}" data-field="category">${escapeHtml(m.category)}</small>
                    </div>
                    <span>↗</span>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;

      case "about": {
        const storiesHtml =
          d.showLearnMore && d.expanded
            ? `<div class="pf-stories-list">
                ${(d.stories || [])
                  .map(
                    (st, i) => `
                  <div class="pf-story-row pf-card-surface">
                    <div class="pf-story-visual">
                      <strong ${ce} data-nested="stories" data-idx="${i}" data-field="title">${escapeHtml(st.title)}</strong>
                      <small ${ce} data-nested="stories" data-idx="${i}" data-field="sub">${escapeHtml(st.sub)}</small>
                    </div>
                    <div class="pf-story-copy">
                      <p ${ce} data-nested="stories" data-idx="${i}" data-field="copy">${escapeHtml(st.copy)}</p>
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>`
            : "";

        return `
          <section class="pf-container" id="${sec.id}">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
              <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="pf-about-grid">
              <div class="pf-about-photo">
                ${d.photo ? `<img src="${d.photo}" alt="About photo" />` : `<div class="pf-photo-placeholder"><span style="font-size:2rem;opacity:.5">✦</span><span>About Photo</span></div>`}
                <button type="button" class="pf-upload-overlay" data-upload="about-photo">📷 Upload Photo</button>
              </div>
              <div>
                <blockquote class="pf-serif-quote" ${ce} data-bind="pullQuote">${escapeHtml(d.pullQuote)}</blockquote>
                <p class="pf-bio-para" ${ce} data-bind="bio1">${escapeHtml(d.bio1)}</p>
                <p class="pf-bio-para" ${ce} data-bind="bio2">${escapeHtml(d.bio2)}</p>
              </div>
            </div>
            ${
              d.showLearnMore
                ? `<div class="pf-learn-more-wrap"><button type="button" class="pf-learn-btn" data-action="toggle-learn-more">${d.expanded ? "SHOW LESS ▲" : "LEARN MORE ▼"}</button></div>${storiesHtml}`
                : ""
            }
          </section>
        `;
      }

      case "skills":
        return `
          <section class="pf-container" id="${sec.id}">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
              <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="pf-skills-grid ${d.columns === 2 ? "cols-2" : ""}">
              ${(d.items || [])
                .map(
                  (skill, i) => `
                <div class="pf-skill-row">
                  <span class="pf-skill-plus">+</span>
                  <span ${ce} data-list="items" data-idx="${i}">${escapeHtml(skill)}</span>
                </div>
              `
                )
                .join("")}
            </div>
          </section>
        `;

      case "technologies":
        return `
          <section class="pf-container" id="${sec.id}">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span><span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="pf-tech-grid ${d.columns === 4 ? "cols-4" : ""}">
              ${(d.items || [])
                .map(
                  (tech, i) => `
                <div class="pf-tech-card">
                  <span class="pf-tech-glyph" ${ce} data-nested="items" data-idx="${i}" data-field="glyph">${escapeHtml(tech.glyph)}</span>
                  <span class="pf-tech-name" ${ce} data-nested="items" data-idx="${i}" data-field="name">${escapeHtml(tech.name)}</span>
                </div>
              `
                )
                .join("")}
            </div>
          </section>
        `;

      case "projects":
        return `
          <section class="pf-container" id="${sec.id}">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
              <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="pf-projects-grid ${d.columns === 2 ? "cols-2" : ""}">
              ${(d.items || [])
                .map(
                  (proj, i) => `
                <article class="pf-project-card pf-card-surface">
                  <div class="pf-proj-media">
                    ${
                      proj.image
                        ? `<img src="${proj.image}" alt="${escapeHtml(proj.title)}" />`
                        : `<span class="pf-proj-placeholder-tag">${escapeHtml(proj.title)}</span>`
                    }
                    ${
                      proj.status === "dev"
                        ? `<span class="pf-status-badge"><i class="pf-status-dot"></i>IN DEVELOPMENT</span>`
                        : proj.status === "live"
                        ? `<span class="pf-status-badge"><i class="pf-status-dot live"></i>LIVE</span>`
                        : ""
                    }
                    <button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷 Upload Cover</button>
                  </div>
                  <div class="pf-proj-body">
                    <h3 class="pf-proj-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                    <p class="pf-proj-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</p>
                    <p class="pf-proj-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                    <div class="pf-tech-chips">
                      ${(proj.tags || []).map((t) => `<span class="pf-tech-chip">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;

      case "certifications": {
        const categories = ["All", ...new Set((d.items || []).map((c) => c.category))];
        const activeCat = categories.includes(d.activeCategory) ? d.activeCategory : "All";
        const visibleItems = (d.items || [])
          .map((item, origIdx) => ({ ...item, origIdx }))
          .filter((item) => activeCat === "All" || item.category === activeCat);

        return `
          <section class="pf-container" id="${sec.id}">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span><span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="pf-cert-tabs">
              ${categories
                .map(
                  (cat) => `
                <button type="button" class="pf-cert-tab ${cat === activeCat ? "active" : ""}" data-action="filter-cert" data-cat="${escapeHtml(cat)}">
                  ${escapeHtml(cat)}${cat === "All" ? ` (${(d.items || []).length})` : ""}
                </button>
              `
                )
                .join("")}
            </div>
            <div class="pf-certs-grid">
              ${visibleItems
                .map(
                  (cert) => `
                <article class="pf-cert-card pf-card-surface">
                  <div>
                    <span class="pf-cert-cat" ${ce} data-nested="items" data-idx="${cert.origIdx}" data-field="category">${escapeHtml(cert.category)}</span>
                    <h3 class="pf-cert-name" ${ce} data-nested="items" data-idx="${cert.origIdx}" data-field="title">${escapeHtml(cert.title)}</h3>
                  </div>
                  <div class="pf-cert-foot">
                    <span ${ce} data-nested="items" data-idx="${cert.origIdx}" data-field="issuer">${escapeHtml(cert.issuer)}</span>
                    <span class="pf-cert-link">View ↗</span>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      case "contact":
        return `
          <section class="pf-container" id="pf-contact">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
              <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="pf-contact-grid">
              <div>
                <p class="pf-contact-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                <div class="pf-contact-rows">
                  <div class="pf-contact-row">
                    <div class="pf-contact-left">
                      <span class="pf-contact-icon">✉</span>
                      <div>
                        <span class="pf-contact-label">Email</span>
                        <span class="pf-contact-val" ${ce} data-bind="email">${escapeHtml(d.email)}</span>
                      </div>
                    </div>
                    <button type="button" class="pf-copy-btn" data-action="copy-email">Copy</button>
                  </div>
                  <div class="pf-contact-row">
                    <div class="pf-contact-left">
                      <span class="pf-contact-icon">☎</span>
                      <div>
                        <span class="pf-contact-label">Phone</span>
                        <span class="pf-contact-val" ${ce} data-bind="phone">${escapeHtml(d.phone)}</span>
                      </div>
                    </div>
                  </div>
                  <div class="pf-contact-row">
                    <div class="pf-contact-left">
                      <span class="pf-contact-icon">⌖</span>
                      <div>
                        <span class="pf-contact-label">Location</span>
                        <span class="pf-contact-val" ${ce} data-bind="location">${escapeHtml(d.location)}</span>
                      </div>
                    </div>
                  </div>
                  <div class="pf-contact-row">
                    <div class="pf-contact-left">
                      <span class="pf-contact-icon">●</span>
                      <div>
                        <span class="pf-contact-label">Availability</span>
                        <span class="pf-contact-val"><i class="pf-avail-dot"></i><span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              ${
                d.showForm
                  ? `
                <form class="pf-form-card pf-card-surface" data-action="demo-contact-form">
                  <h3>SEND A MESSAGE</h3>
                  <div class="pf-form-row2">
                    <input type="text" class="pf-form-input" placeholder="Your Name" />
                    <input type="email" class="pf-form-input" placeholder="Your Email" />
                  </div>
                  <textarea class="pf-form-input" rows="4" placeholder="Tell me about your project or opportunity..."></textarea>
                  <button type="submit" class="pf-send-btn">SEND MESSAGE</button>
                </form>
              `
                  : ""
              }
            </div>
          </section>
        `;

      default:
        return "";
    }
  }

  function renderStickySidebarHtml() {
    const s = state.sidebarData;
    const isEdit = state.viewport === "edit";
    const ce = isEdit ? `contenteditable="true" spellcheck="false"` : "";
    const isDark = isHexDark(state.theme.bg);
    const navLinks = getNavLinksFromSections();

    return `
      <aside class="pf-sticky-aside">
        <div class="pf-aside-top">
          <div class="pf-aside-head">
            <div class="pf-monogram" ${ce} data-aside="monogram">${escapeHtml(s.monogram)}</div>
            <button type="button" class="pf-theme-toggle" data-action="toggle-pf-theme" title="Toggle Dark / Light Mode">${isDark ? "☀" : "☾"}</button>
          </div>
          <h1 class="pf-aside-name" ${ce} data-aside="name">${escapeHtml(s.name)}</h1>
          <p class="pf-aside-role" ${ce} data-aside="role">${escapeHtml(s.role)}</p>
          <p class="pf-aside-bio" ${ce} data-aside="bio">${escapeHtml(s.bio)}</p>
          <nav class="pf-aside-nav">
            ${navLinks.map((l) => `<a href="#${l.id}">${escapeHtml(l.label)}</a>`).join("")}
          </nav>
        </div>
        <div class="pf-aside-bottom">
          <div class="pf-aside-status">
            <i class="pf-avail-dot"></i>
            <span ${ce} data-aside="availability">${escapeHtml(s.availability)}</span>
          </div>
          <div class="pf-socials-row">
            ${(s.socials || ["GH", "IN", "DR", "✉"]).map((ic) => `<span class="pf-social-circle">${escapeHtml(ic)}</span>`).join("")}
          </div>
        </div>
      </aside>
    `;
  }

  function renderPortfolio() {
    applyThemeToCanvas();
    blankState.hidden = state.sections.length > 0 || state.freeElements.length > 0;
    sectionsRoot.innerHTML = "";

    let mountTarget = sectionsRoot;

    // If Sticky Sidebar architecture is active & page is non-empty, wrap in 2-col shell
    if (state.theme.shell === "sidebar" && state.sections.length > 0) {
      const shellEl = document.createElement("div");
      shellEl.className = "pf-shell-layout";
      shellEl.innerHTML = `${renderStickySidebarHtml()}<div class="pf-main-scroll"></div>`;
      sectionsRoot.appendChild(shellEl);

      // Bind inline edits & theme toggle on sticky sidebar
      shellEl.querySelectorAll("[data-aside]").forEach((el) => {
        el.addEventListener("input", () => {
          state.sidebarData[el.dataset.aside] = el.textContent.trim();
        });
      });
      const sideToggle = shellEl.querySelector("[data-action='toggle-pf-theme']");
      if (sideToggle) {
        sideToggle.addEventListener("click", () => {
          applyPalette(isHexDark(state.theme.bg) ? "ivory" : "midnight");
          renderPortfolio();
        });
      }

      mountTarget = shellEl.querySelector(".pf-main-scroll");
    }

    state.sections.forEach((sec) => {
      const wrap = document.createElement("div");
      wrap.className = `pf-section-wrap${sec.id === state.selectedId ? " is-selected" : ""}`;
      wrap.dataset.secId = sec.id;
      if (sec.data.sectionBg) {
        wrap.style.background = sec.data.sectionBg;
      }
      wrap.innerHTML = `
        <div class="sec-toolbar">
          <span class="sec-toolbar-label">${escapeHtml(sec.type)}</span>
          <button type="button" class="sec-tb-btn" data-tb="up" title="Move Up">↑</button>
          <button type="button" class="sec-tb-btn" data-tb="down" title="Move Down">↓</button>
          <button type="button" class="sec-tb-btn del" data-tb="del" title="Delete Section">✕</button>
        </div>
        ${renderSectionContent(sec)}
      `;
      bindSectionInteractions(wrap, sec);
      mountTarget.appendChild(wrap);
    });

    startTypewriterLoop();
    renderLayersAndInspector();
    window.__pfStudio?.afterRender?.();
  }

  function bindSectionInteractions(wrap, sec) {
    wrap.addEventListener("click", (e) => {
      if (state.editMode !== "edit") return;
      if (e.target.closest(".sec-toolbar")) return;
      if (e.target.closest("[data-el-id]")) return;
      if (state.selectedId !== sec.id) selectSection(sec.id);
    });

    wrap.querySelectorAll("[data-tb]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (btn.dataset.tb === "up") moveSection(sec.id, -1);
        if (btn.dataset.tb === "down") moveSection(sec.id, 1);
        if (btn.dataset.tb === "del") deleteSection(sec.id);
      });
    });

    // Persist inline edits on nav link buttons back to sec.data.navItems
    wrap.querySelectorAll(".pf-nav-links a[data-nav-idx]").forEach((lnk) => {
      lnk.addEventListener("input", () => {
        if (!Array.isArray(sec.data.navItems)) {
          sec.data.navItems = resolveNavOptions(sec, 4).map((it) => ({ ...it }));
        }
        const idx = Number(lnk.dataset.navIdx);
        if (sec.data.navItems[idx]) {
          sec.data.navItems[idx].label = lnk.textContent.trim();
        }
      });
    });

    wrap.querySelectorAll("[contenteditable='true']").forEach((el) => {
      el.addEventListener("input", () => {
        if (el.dataset.bind) sec.data[el.dataset.bind] = el.textContent.trim();
        else if (el.dataset.list) sec.data[el.dataset.list][Number(el.dataset.idx)] = el.textContent.trim();
        else if (el.dataset.nested) sec.data[el.dataset.nested][Number(el.dataset.idx)][el.dataset.field] = el.textContent.trim();
      });
    });

    const themeBtn = wrap.querySelector("[data-action='toggle-pf-theme']");
    if (themeBtn) {
      themeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        applyPalette(isHexDark(state.theme.bg) ? "ivory" : "noir");
        renderPortfolio();
      });
    }

    const learnBtn = wrap.querySelector("[data-action='toggle-learn-more']");
    if (learnBtn) {
      learnBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        sec.data.expanded = !sec.data.expanded;
        renderPortfolio();
      });
    }

    wrap.querySelectorAll("[data-action='toggle-faq']").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.idx);
        sec.data.openIdx = sec.data.openIdx === idx ? -1 : idx;
        renderPortfolio();
      });
    });

    wrap.querySelectorAll("[data-action='filter-cert'], [data-action='filter-index']").forEach((tab) => {
      tab.addEventListener("click", (e) => {
        e.stopPropagation();
        sec.data.activeCategory = tab.dataset.cat;
        renderPortfolio();
      });
    });

    const copyBtn = wrap.querySelector("[data-action='copy-email']");
    if (copyBtn) {
      copyBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        navigator.clipboard?.writeText(sec.data.email || "");
        copyBtn.textContent = "Copied ✓";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.textContent = "Copy";
          copyBtn.classList.remove("copied");
        }, 1800);
      });
    }

    const demoForm = wrap.querySelector("[data-action='demo-contact-form']");
    if (demoForm) {
      demoForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const btn = demoForm.querySelector(".pf-send-btn");
        if (btn) {
          btn.textContent = "MESSAGE SENT ✓";
          setTimeout(() => (btn.textContent = "SEND MESSAGE"), 2000);
        }
      });
    }

    wrap.querySelectorAll("[data-upload]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const target = btn.dataset.upload;
        const idx = Number(btn.dataset.idx);
        triggerImageUpload((dataUrl) => {
          if (target === "hero-portrait") sec.data.portrait = dataUrl;
          if (target === "bento-avatar") sec.data.portrait = dataUrl;
          if (target === "about-photo") sec.data.photo = dataUrl;
          if (target === "project-cover") sec.data.items[idx].image = dataUrl;
          if (target === "masonry-shot") sec.data.items[idx].image = dataUrl;
          if (target === "deck-card") sec.data.cards[idx].image = dataUrl;
          renderPortfolio();
        });
      });
    });
  }

  function triggerImageUpload(cb) {
    pendingUploadCallback = cb;
    imageUploadInput.value = "";
    imageUploadInput.click();
  }

  const studioLoadingOverlay = document.getElementById("studioLoadingOverlay");
  const studioLoadingTitle = document.getElementById("studioLoadingTitle");
  const meyuToast = document.getElementById("meyuToast");
  const meyuToastMascot = document.getElementById("meyuToastMascot");
  const meyuToastTitle = document.getElementById("meyuToastTitle");
  const meyuToastMsg = document.getElementById("meyuToastMsg");
  const meyuToastClose = document.getElementById("meyuToastClose");
  let meyuToastTimer = null;

  function hideMeyuToast() {
    if (!meyuToast) return;
    meyuToast.hidden = true;
    window.clearTimeout(meyuToastTimer);
  }

  function showMeyuToast({ pose = "confused", title = "Heads up", message = "", tone = "info", duration = 4500 } = {}) {
    if (!meyuToast) return;
    meyuToast.dataset.tone = tone;
    if (meyuToastTitle) meyuToastTitle.textContent = title;
    if (meyuToastMsg) meyuToastMsg.textContent = message;
    if (meyuToastMascot && typeof meyuToastMascot.setPose === "function") {
      meyuToastMascot.setPose(pose, { animation: pose === "celebrating" ? "pop" : "tilt" });
    }
    meyuToast.hidden = false;
    window.clearTimeout(meyuToastTimer);
    if (duration > 0) {
      meyuToastTimer = window.setTimeout(hideMeyuToast, duration);
    }
  }

  meyuToastClose?.addEventListener("click", hideMeyuToast);

  function runWithStudioLoading(label, fn, delayMs = 300) {
    if (!studioLoadingOverlay) {
      fn();
      return;
    }
    if (studioLoadingTitle) studioLoadingTitle.textContent = label || "Meyu is composing your layout";
    studioLoadingOverlay.hidden = false;
    window.setTimeout(() => {
      try {
        fn();
      } finally {
        studioLoadingOverlay.hidden = true;
      }
    }, delayMs);
  }

  imageUploadInput.addEventListener("change", () => {
    const file = imageUploadInput.files?.[0];
    if (!file || !pendingUploadCallback) return;
    if (!file.type || !file.type.startsWith("image/")) {
      showMeyuToast({
        pose: "confused",
        tone: "error",
        title: "That doesn't look like an image",
        message: "Meyu can place PNG, JPG, WebP, GIF, or SVG images in your portfolio.",
      });
      pendingUploadCallback = null;
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showMeyuToast({
        pose: "confused",
        tone: "error",
        title: "Image file is a bit too large",
        message: "Please choose an image under 10 MB so your portfolio stays fast.",
      });
      pendingUploadCallback = null;
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingUploadCallback(reader.result);
      pendingUploadCallback = null;
    };
    reader.onerror = () => {
      showMeyuToast({
        pose: "confused",
        tone: "error",
        title: "Couldn't read that file",
        message: "Meyu ran into an issue loading that image. Please try another file.",
      });
      pendingUploadCallback = null;
    };
    reader.readAsDataURL(file);
  });

  function startTypewriterLoop() {
    clearInterval(typewriterTimer);
    const wordEl = sectionsRoot.querySelector(".tw-word");
    if (!wordEl) return;
    const words = (wordEl.dataset.twWords || "Creator").split("|").filter(Boolean);
    if (words.length <= 1) return;

    let wordIdx = 0;
    let charIdx = words[0].length;
    let deleting = false;
    let pauseTicks = 14;

    typewriterTimer = setInterval(() => {
      if (!document.body.contains(wordEl)) {
        clearInterval(typewriterTimer);
        return;
      }
      if (pauseTicks > 0) {
        pauseTicks--;
        return;
      }
      const cur = words[wordIdx];
      if (!deleting) {
        charIdx++;
        wordEl.textContent = cur.slice(0, charIdx);
        if (charIdx >= cur.length) {
          deleting = true;
          pauseTicks = 16;
        }
      } else {
        charIdx--;
        wordEl.textContent = cur.slice(0, charIdx);
        if (charIdx <= 0) {
          deleting = false;
          wordIdx = (wordIdx + 1) % words.length;
          pauseTicks = 4;
        }
      }
    }, 85);
  }

  /* ==========================================================================
     8. SECTION INSPECTOR & LAYER CONTROLS
     ========================================================================== */

  function selectSection(id) {
    state.selectedId = id;
    document.querySelectorAll(".pf-section-wrap").forEach((el) => {
      el.classList.toggle("is-selected", el.dataset.secId === id);
    });
    renderLayersAndInspector();
  }

  function addSectionToPage(type) {
    window.__pfStudio?.recordHistory?.();
    const sec = createSection(type);
    if (type === "navbar" || type === "pill-nav") state.sections.unshift(sec);
    else state.sections.push(sec);
    state.selectedId = sec.id;
    setViewport("edit");
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
    sectionsRoot.querySelector(`[data-sec-id="${sec.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function moveSection(id, delta) {
    const idx = state.sections.findIndex((s) => s.id === id);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= state.sections.length) return;
    window.__pfStudio?.recordHistory?.();
    const [sec] = state.sections.splice(idx, 1);
    state.sections.splice(nextIdx, 0, sec);
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function deleteSection(id) {
    window.__pfStudio?.recordHistory?.();
    state.sections = state.sections.filter((s) => s.id !== id);
    if (state.selectedId === id) state.selectedId = null;
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function renderLayersAndInspector() {
    sectionCountLabel.textContent = String(state.sections.length);
    layersList.innerHTML = "";
    if (state.sections.length === 0) {
      const empty = document.createElement("div");
      empty.className = "layers-empty-state";
      const sleepingMeyu = window.MeyuMascot?.create({
        pose: "sleeping",
        width: "52px",
        height: "52px",
        decorative: true,
      });
      if (sleepingMeyu) empty.appendChild(sleepingMeyu);
      const text = document.createElement("span");
      text.textContent = "No sections yet — Meyu is resting until you add one.";
      empty.appendChild(text);
      layersList.appendChild(empty);
    } else {
      state.sections.forEach((sec) => {
        const row = document.createElement("button");
        row.className = "layer-row";
        row.innerHTML = `<span>${escapeHtml(sec.type.toUpperCase())}</span><span>→</span>`;
        row.addEventListener("click", () => {
          selectSection(sec.id);
          sectionsRoot.querySelector(`[data-sec-id="${sec.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        });
        layersList.appendChild(row);
      });
    }

    const sec = state.sections.find((s) => s.id === state.selectedId);
    if (!sec) {
      sectionInspector.hidden = true;
      pageInspector.hidden = false;
      return;
    }

    sectionInspector.hidden = false;
    pageInspector.hidden = true;
    inspSectionTitle.textContent = `${sec.type} section`;
    inspDynamicControls.innerHTML = "";
    buildInspectorControlsFor(sec, inspDynamicControls);

    // Universal Section Background Color control appended to every section inspector
    const secColorBox = document.createElement("div");
    secColorBox.className = "control-group";
    secColorBox.style.marginTop = "14px";
    secColorBox.innerHTML = `
      <label class="control-label">Section Background Color</label>
      <div class="color-pickers-row" style="grid-template-columns:1fr 1fr">
        <label class="color-field"><span>Section Fill</span><input type="color" id="inspSecBgInput" value="${normalizeHex(sec.data.sectionBg || state.theme.bg)}" /></label>
        <label class="color-field"><span>Default</span><button type="button" class="btn-tiny" id="inspSecBgReset">Reset</button></label>
      </div>
    `;
    inspDynamicControls.appendChild(secColorBox);
    secColorBox.querySelector("#inspSecBgInput").addEventListener("input", (e) => {
      sec.data.sectionBg = e.target.value;
      const wrap = sectionsRoot.querySelector(`[data-sec-id="${sec.id}"]`);
      if (wrap) wrap.style.background = e.target.value;
    });
    secColorBox.querySelector("#inspSecBgInput").addEventListener("change", () => window.__pfStudio?.recordHistory?.());
    secColorBox.querySelector("#inspSecBgReset").addEventListener("click", () => {
      delete sec.data.sectionBg;
      renderPortfolio();
      window.__pfStudio?.recordHistory?.();
    });
  }

  function buildInspectorControlsFor(sec, box) {
    const d = sec.data;
    if (sec.type === "navbar" || sec.type === "pill-nav") {
      const currentLinks = resolveNavOptions(sec, 4);
      box.innerHTML = `
        ${
          sec.type === "navbar"
            ? `<div class="control-group"><label class="control-label">Monogram Letter</label><input type="text" class="text-input" id="fMono" maxlength="3" value="${escapeHtml(d.monogram)}" /></div>
               <div class="control-group"><label class="toggle-line"><span>Show Dark / Light Switch</span><input type="checkbox" id="fThemeSwitch" ${d.showThemeToggle ? "checked" : ""} /></label></div>`
            : `<div class="control-group"><label class="control-label">Brand Handle</label><input type="text" class="text-input" id="fBrand" value="${escapeHtml(d.brand || "studio")}" /></div>`
        }
        <div class="control-group">
          <label class="control-label">Navigation Options (${currentLinks.length})</label>
          <button class="btn-primary-full" id="fAddNavLink" style="margin-bottom:8px">+ Add Nav Option</button>
          <div class="insp-list-editor">
            ${currentLinks
              .map(
                (it, i) => `
              <div class="insp-item-row">
                <strong>${escapeHtml(it.label)}</strong>
                <button class="btn-tiny danger" data-rm-nav="${i}">Remove</button>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `;
      box.querySelector("#fMono")?.addEventListener("input", (e) => { d.monogram = e.target.value || "A"; renderPortfolio(); });
      box.querySelector("#fThemeSwitch")?.addEventListener("change", (e) => { d.showThemeToggle = e.target.checked; renderPortfolio(); });
      box.querySelector("#fBrand")?.addEventListener("input", (e) => { d.brand = e.target.value || "studio"; renderPortfolio(); });
      box.querySelector("#fAddNavLink")?.addEventListener("click", () => {
        if (!Array.isArray(d.navItems)) d.navItems = currentLinks.map((it) => ({ ...it }));
        d.navItems.push({ label: "New Link", href: "#top" });
        renderPortfolio();
        window.__pfStudio?.recordHistory?.();
      });
      box.querySelectorAll("[data-rm-nav]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!Array.isArray(d.navItems)) d.navItems = currentLinks.map((it) => ({ ...it }));
          d.navItems.splice(Number(btn.dataset.rmNav), 1);
          renderPortfolio();
          window.__pfStudio?.recordHistory?.();
        });
      });
    } else if (sec.type === "hero") {
      box.innerHTML = `
        <div class="control-group"><label class="control-label">Hero Layout</label><div class="segmented-row"><button class="seg-btn ${d.layout === "centered" ? "active" : ""}" data-hl="centered">Centered</button><button class="seg-btn ${d.layout === "split" ? "active" : ""}" data-hl="split">Split 2-Col</button></div></div>
        <div class="control-group"><button class="btn-secondary-full" id="fUpHero">📷 Upload Portrait Image</button></div>
        <div class="control-group"><label class="control-label">Typewriter Words (comma-separated)</label><textarea class="text-area" rows="2" id="fTw">${escapeHtml((d.identities || []).join(", "))}</textarea></div>
      `;
      box.querySelectorAll("[data-hl]").forEach((b) => b.addEventListener("click", () => { d.layout = b.dataset.hl; renderPortfolio(); }));
      box.querySelector("#fUpHero").addEventListener("click", () => triggerImageUpload((u) => { d.portrait = u; renderPortfolio(); }));
      box.querySelector("#fTw").addEventListener("change", (e) => { d.identities = e.target.value.split(",").map((s) => s.trim()).filter(Boolean); renderPortfolio(); });
    } else if (sec.type === "dual-hero") {
      box.innerHTML = `
        <div class="control-group"><button class="btn-secondary-full" id="fUpDual">📷 Upload Center Medallion Photo</button></div>
        <p class="inspector-tip">Click either half directly on the page to edit your two disciplines (e.g. Designer / Engineer, Strategist / Builder).</p>
      `;
      box.querySelector("#fUpDual").addEventListener("click", () => triggerImageUpload((u) => { d.portrait = u; renderPortfolio(); }));
    } else if (sec.type === "bento") {
      box.innerHTML = `
        <div class="control-group"><button class="btn-secondary-full" id="fUpBAv">📷 Upload Profile Avatar</button></div>
        <div class="control-group"><button class="btn-secondary-full" id="fUpBFeat">📷 Upload Featured Work Banner</button></div>
        <p class="inspector-tip">Click any number, title, bio, or social chip inside the Bento Grid to rewrite it inline.</p>
      `;
      box.querySelector("#fUpBAv").addEventListener("click", () => triggerImageUpload((u) => { d.portrait = u; renderPortfolio(); }));
      box.querySelector("#fUpBFeat").addEventListener("click", () => triggerImageUpload((u) => { d.featuredImage = u; renderPortfolio(); }));
    } else if (sec.type === "experience") {
      box.innerHTML = `
        <div class="control-group"><button class="btn-primary-full" id="fAddExp">+ Add Role / Milestone</button></div>
        <div class="insp-list-editor">
          ${d.items.map((it, i) => `<div class="insp-item-row"><strong>${escapeHtml(it.role)}</strong><button class="btn-tiny danger" data-rm="${i}">Remove</button></div>`).join("")}
        </div>
      `;
      box.querySelector("#fAddExp").addEventListener("click", () => {
        d.items.unshift({ period: "2026 — PRESENT", role: "New Role Title", org: "Company or Studio", desc: "Highlight your key accomplishments and shipped outcomes.", tags: ["Leadership", "Product"] });
        renderPortfolio();
      });
      box.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { d.items.splice(Number(b.dataset.rm), 1); renderPortfolio(); }));
    } else if (sec.type === "index-table") {
      box.innerHTML = `
        <div class="control-group"><button class="btn-primary-full" id="fAddIdx">+ Add Project Row</button></div>
        <div class="insp-list-editor">
          ${d.items.map((it, i) => `<div class="insp-item-row"><strong>${escapeHtml(it.name)}</strong><button class="btn-tiny danger" data-rm="${i}">Remove</button></div>`).join("")}
        </div>
      `;
      box.querySelector("#fAddIdx").addEventListener("click", () => {
        d.items.unshift({ year: "2026", name: "New Project Entry", category: "Web App", stack: "React • TS", link: "View ↗" });
        renderPortfolio();
      });
      box.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { d.items.splice(Number(b.dataset.rm), 1); renderPortfolio(); }));
    } else if (sec.type === "masonry") {
      box.innerHTML = `
        <div class="control-group"><button class="btn-primary-full" id="fAddMas">+ Add Gallery Shot</button></div>
        <div class="insp-list-editor">
          ${d.items.map((it, i) => `
            <div class="insp-item-card">
              <div class="insp-item-row"><strong>${escapeHtml(it.title)}</strong><button class="btn-tiny danger" data-rm="${i}">Delete</button></div>
              <div class="insp-item-row">
                <button class="btn-tiny" data-up="${i}">📷 Photo</button>
                <button class="btn-tiny" data-rat="${i}">Ratio: ${escapeHtml(it.ratio)}</button>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      box.querySelector("#fAddMas").addEventListener("click", () => {
        d.items.push({ title: "New Visual Shot", category: "Visual • 2026", ratio: "tall", image: "" });
        renderPortfolio();
      });
      box.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { d.items.splice(Number(b.dataset.rm), 1); renderPortfolio(); }));
      box.querySelectorAll("[data-up]").forEach((b) => b.addEventListener("click", () => triggerImageUpload((u) => { d.items[Number(b.dataset.up)].image = u; renderPortfolio(); })));
      box.querySelectorAll("[data-rat]").forEach((b) => b.addEventListener("click", () => {
        const idx = Number(b.dataset.rat);
        const ratios = ["tall", "square", "wide"];
        d.items[idx].ratio = ratios[(ratios.indexOf(d.items[idx].ratio) + 1) % ratios.length];
        renderPortfolio();
      }));
    } else if (sec.type === "projects") {
      box.innerHTML = `
        <div class="control-group"><label class="control-label">Grid Columns</label><div class="segmented-row"><button class="seg-btn ${d.columns === 2 ? "active" : ""}" data-pc="2">2 Cols</button><button class="seg-btn ${d.columns !== 2 ? "active" : ""}" data-pc="3">3 Cols</button></div></div>
        <div class="control-group"><button class="btn-primary-full" id="fAddProj">+ Add Project Card</button></div>
        <div class="insp-list-editor">
          ${d.items.map((p, i) => `
            <div class="insp-item-card">
              <div class="insp-item-row"><strong>${escapeHtml(p.title)}</strong><button class="btn-tiny danger" data-rm="${i}">Delete</button></div>
              <div class="insp-item-row">
                <button class="btn-tiny" data-up="${i}">📷 Cover</button>
                <button class="btn-tiny" data-st="${i}">Status: ${escapeHtml(p.status || "none")}</button>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      box.querySelectorAll("[data-pc]").forEach((b) => b.addEventListener("click", () => { d.columns = Number(b.dataset.pc); renderPortfolio(); }));
      box.querySelector("#fAddProj").addEventListener("click", () => {
        d.items.push({ title: "NEW PROJECT", role: "Lead Builder", desc: "Describe what you built and the results.", tags: ["React", "Design"], status: "dev", image: "" });
        renderPortfolio();
      });
      box.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { d.items.splice(Number(b.dataset.rm), 1); renderPortfolio(); }));
      box.querySelectorAll("[data-up]").forEach((b) => b.addEventListener("click", () => triggerImageUpload((u) => { d.items[Number(b.dataset.up)].image = u; renderPortfolio(); })));
      box.querySelectorAll("[data-st]").forEach((b) => b.addEventListener("click", () => {
        const idx = Number(b.dataset.st);
        const cycle = ["live", "dev", "none"];
        d.items[idx].status = cycle[(cycle.indexOf(d.items[idx].status || "none") + 1) % cycle.length];
        renderPortfolio();
      }));
    } else if (sec.type === "about") {
      box.innerHTML = `
        <div class="control-group"><button class="btn-secondary-full" id="fUpAb">📷 Upload About Photo</button></div>
        <div class="control-group"><label class="toggle-line"><span>Enable "Learn More" Stories</span><input type="checkbox" id="fLM" ${d.showLearnMore ? "checked" : ""} /></label></div>
      `;
      box.querySelector("#fUpAb").addEventListener("click", () => triggerImageUpload((u) => { d.photo = u; renderPortfolio(); }));
      box.querySelector("#fLM").addEventListener("change", (e) => { d.showLearnMore = e.target.checked; renderPortfolio(); });
    } else if (sec.type === "skills" || sec.type === "technologies" || sec.type === "certifications") {
      box.innerHTML = `
        <div class="control-group"><button class="btn-primary-full" id="fAddGeneric">+ Add Item</button></div>
        <div class="insp-list-editor">
          ${d.items.map((it, i) => `<div class="insp-item-row"><strong>${escapeHtml(typeof it === "string" ? it : it.name || it.title)}</strong><button class="btn-tiny danger" data-rm="${i}">Remove</button></div>`).join("")}
        </div>
      `;
      box.querySelector("#fAddGeneric").addEventListener("click", () => {
        if (sec.type === "skills") d.items.push("NEW SKILL");
        else if (sec.type === "technologies") d.items.push({ glyph: "NW", name: "NEW TOOL" });
        else d.items.push({ category: "Featured", title: "New Certification", issuer: "Issuer" });
        renderPortfolio();
      });
      box.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { d.items.splice(Number(b.dataset.rm), 1); renderPortfolio(); }));
    } else if (sec.type === "contact") {
      box.innerHTML = `
        <div class="control-group"><label class="toggle-line"><span>Show Message Form</span><input type="checkbox" id="fForm" ${d.showForm ? "checked" : ""} /></label></div>
      `;
      box.querySelector("#fForm").addEventListener("change", (e) => { d.showForm = e.target.checked; renderPortfolio(); });
    }
  }

  document.getElementById("inspMoveUpBtn").addEventListener("click", () => state.selectedId && moveSection(state.selectedId, -1));
  document.getElementById("inspMoveDownBtn").addEventListener("click", () => state.selectedId && moveSection(state.selectedId, 1));
  document.getElementById("inspDeleteBtn").addEventListener("click", () => state.selectedId && deleteSection(state.selectedId));
  document.getElementById("canvasViewport").addEventListener("click", (e) => {
    if (e.target.id === "canvasViewport" || e.target.id === "pfCanvas") selectSection(null);
  });

  /* ==========================================================================
     9. THE 3 START CHOICES: BLANK / 6 ARCHITECTURAL TEMPLATES / SURPRISE ME
     ========================================================================== */

  function setModeBadge(mode, text) {
    state.mode = mode;
    activeModeBadge.textContent = text;
    rerollSurpriseBtn.hidden = mode !== "surprise";
  }

  function startFromBlank() {
    applyPalette("atelier");
    state.theme.shell = "standard";
    state.theme.font = "atelier";
    state.theme.surfaceStyle = "hairline";
    state.theme.radius = "20px";
    state.sections = [];
    state.freeElements = [];
    state.elementOverrides = { desktop: {}, mobile: {} };
    state.groups = [];
    state.selectedId = null;
    window.__pfStudio?.clearSelection?.();
    setModeBadge("blank", "Blank Page");
    setEditMode("edit");
    switchDrawerPanel("sections");
    closeLauncher();
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function applyTemplate(tplId) {
    const tpl = TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    applyPalette(tpl.paletteKey);
    state.theme.font = tpl.font;
    state.theme.headingFont = tpl.headingFont || "";
    state.theme.bodyFont = tpl.bodyFont || "";
    state.theme.surfaceStyle = tpl.surface;
    state.theme.headingStyle = tpl.headingStyle || "clean";
    state.theme.radius = tpl.radius;
    const [first, last, role] = tpl.person;
    state.sections = buildPortfolioByArchitecture(tpl.arch, first, last, role);
    state.freeElements = [];
    state.elementOverrides = { desktop: {}, mobile: {} };
    state.groups = [];
    state.selectedId = null;
    window.__pfStudio?.clearSelection?.();
    state.title = `${first} ${last} — ${tpl.name}`;
    pageTitleInput.value = state.title;
    setModeBadge("template", tpl.name);
    setEditMode("edit");
    closeLauncher();
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function generateSurprisePortfolio(prefs) {
    applyPalette(prefs.color);
    const styleConfig = {
      editorial: { font: "editorial", radius: "20px" },
      atelier: { font: "atelier", radius: "24px" },
      tech: { font: "tech", radius: "10px" },
    }[prefs.style] || { font: "editorial", radius: "20px" };

    state.theme.font = styleConfig.font;
    state.theme.headingFont = "";
    state.theme.bodyFont = "";
    state.theme.surfaceStyle = prefs.layout === "liquid-glass" ? "glass" : prefs.design || "hairline";
    state.theme.headingStyle =
      prefs.layout === "gallery-deck"
        ? "gallery"
        : prefs.layout === "broadsheet" || prefs.layout === "swiss-index" || prefs.layout === "retro-os"
        ? "ruled"
        : "clean";
    state.theme.radius = prefs.design === "brutal" ? "8px" : styleConfig.radius;

    const first = (prefs.firstName || "Alex").trim() || "Alex";
    const last = (prefs.lastName || "Rivera").trim() || "Rivera";
    const slug = `${first}-${last}`.toLowerCase().replace(/[^a-z0-9-]+/g, "") || "my-portfolio";
    studioHandle.value = slug;
    state.handle = slug;
    state.title = `${first} ${last} — Portfolio`;
    pageTitleInput.value = state.title;

    state.sections = buildPortfolioByArchitecture(prefs.layout, first, last, prefs.role);
    state.freeElements = [];
    state.elementOverrides = { desktop: {}, mobile: {} };
    state.groups = [];
    state.selectedId = null;
    window.__pfStudio?.clearSelection?.();
    setModeBadge("surprise", `Surprise • ${prefs.layout}`);
    setEditMode("edit");
    closeLauncher();
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  /* ==========================================================================
     10. LAUNCHER, TEMPLATE PREVIEWS (DISTINCT VISUAL WIREFRAMES) & WIZARD
     ========================================================================== */

  function showLauncher(screen) {
    launcherModal.hidden = false;
    screenChoices.hidden = screen !== "choices";
    screenTemplates.hidden = screen !== "templates";
    screenSurprise.hidden = screen !== "surprise";
  }

  function closeLauncher() {
    launcherModal.hidden = true;
  }

  function buildTemplateMiniGraphic(tpl, pal) {
    const fg = pal.accent;
    const muted = pal.firstName;
    const surf = pal.surface;
    if (tpl.arch === "gallery-deck") {
      return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center;flex:1;margin-top:8px">
        <div style="display:flex;flex-direction:column;gap:5px">
          <div style="width:45%;height:6px;border-radius:99px;background:#22c55e;opacity:.8"></div>
          <div style="width:85%;height:10px;border-radius:3px;background:${muted};opacity:.55"></div>
          <div style="width:75%;height:10px;border-radius:3px;background:${fg}"></div>
        </div>
        <div style="position:relative;height:56px">
          <div style="position:absolute;inset:4px 12px;border-radius:8px;background:#EA580C;transform:rotate(-8deg)"></div>
          <div style="position:absolute;inset:4px 12px;border-radius:8px;background:#4F46E5;transform:rotate(7deg);opacity:.85"></div>
        </div>
      </div>`;
    }
    if (tpl.arch === "retro-os") {
      return `<div style="display:flex;flex-direction:column;gap:6px;flex:1;margin-top:8px">
        <div style="height:8px;background:${surf};border:1.5px solid ${pal.text};border-radius:3px"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;flex:1">
          <div style="background:${surf};border:1.5px solid ${pal.text};border-radius:4px;box-shadow:2px 2px 0 ${pal.text}"></div>
          <div style="background:${fg};border:1.5px solid ${pal.text};border-radius:4px;box-shadow:2px 2px 0 ${pal.text}"></div>
        </div>
      </div>`;
    }
    if (tpl.arch === "broadsheet") {
      return `<div style="display:flex;flex-direction:column;gap:5px;flex:1;margin-top:6px">
        <div style="height:12px;border-top:1px solid ${pal.text};border-bottom:2px double ${pal.text}"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;flex:1">
          <div style="border-right:1px solid rgba(0,0,0,.2);background:rgba(0,0,0,.06)"></div>
          <div style="border-right:1px solid rgba(0,0,0,.2);background:rgba(0,0,0,.06)"></div>
          <div style="background:${fg};opacity:.25"></div>
        </div>
      </div>`;
    }
    if (tpl.arch === "liquid-glass") {
      return `<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:6px;flex:1;margin-top:8px;padding:6px;border-radius:8px;background:linear-gradient(135deg,#312E81,#0E7490,#831843)">
        <div style="background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);border-radius:7px"></div>
        <div style="background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);border-radius:7px"></div>
      </div>`;
    }
    if (tpl.arch === "bento") {
      return `<div style="display:grid;grid-template-columns:1.4fr 1fr;grid-template-rows:1fr 1fr;gap:6px;flex:1;margin-top:8px">
        <div style="grid-row:span 2;background:${surf};border-radius:8px;border:1px solid rgba(128,128,128,.22)"></div>
        <div style="background:${fg};border-radius:8px"></div>
        <div style="background:${surf};border-radius:8px;border:1px solid rgba(128,128,128,.22)"></div>
      </div>`;
    }
    if (tpl.arch === "sidebar") {
      return `<div style="display:grid;grid-template-columns:38% 1fr;gap:8px;flex:1;margin-top:8px">
        <div style="background:${surf};border-right:2px solid ${fg};border-radius:6px"></div>
        <div style="display:flex;flex-direction:column;gap:5px">
          <div style="flex:1;background:${surf};border-radius:6px"></div>
          <div style="flex:1;background:${surf};border-radius:6px"></div>
        </div>
      </div>`;
    }
    if (tpl.arch === "swiss-index") {
      return `<div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">
        <div style="height:2px;background:${fg}"></div>
        <div style="height:7px;background:${muted};opacity:.35;border-radius:2px"></div>
        <div style="height:7px;background:${muted};opacity:.35;border-radius:2px"></div>
        <div style="height:7px;background:${muted};opacity:.35;border-radius:2px"></div>
      </div>`;
    }
    if (tpl.arch === "masonry") {
      return `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;flex:1;margin-top:8px">
        <div style="background:${fg};border-radius:7px;height:66px"></div>
        <div style="background:${surf};border-radius:7px;height:44px;border:1px solid rgba(128,128,128,.25)"></div>
        <div style="background:${muted};opacity:.45;border-radius:7px;height:58px"></div>
      </div>`;
    }
    if (tpl.arch === "dual-split") {
      return `<div style="display:grid;grid-template-columns:1fr 1fr;flex:1;margin-top:8px;border-radius:8px;overflow:hidden;border:1px solid rgba(128,128,128,.25)">
        <div style="background:${pal.bg}"></div>
        <div style="background:${fg}"></div>
      </div>`;
    }
    // editorial portrait
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:8px">
      <div style="width:42px;height:42px;border-radius:11px;background:${surf};border:1px solid ${fg}"></div>
      <div style="width:52%;height:8px;border-radius:99px;background:${fg};opacity:.8"></div>
    </div>`;
  }

  function renderTemplateCards(filter = "all") {
    const grid = document.getElementById("modalTemplateGrid");
    grid.innerHTML = "";
    TEMPLATES.filter((t) => filter === "all" || t.category === filter).forEach((tpl) => {
      const pal = PALETTES[tpl.paletteKey];
      const card = document.createElement("div");
      card.className = "modal-tpl-card";
      card.innerHTML = `
        <div>
          <div class="mtpl-preview" style="background:${pal.bg};color:${pal.text}">
            <div class="mtpl-meta">
              <span>${escapeHtml(tpl.badge)}</span>
              <span>${pal.isDark ? "DARK" : "LIGHT"}</span>
            </div>
            ${buildTemplateMiniGraphic(tpl, pal)}
          </div>
        </div>
        <div class="mtpl-foot">
          <div>
            <h4>${escapeHtml(tpl.name)}</h4>
            <p>${escapeHtml(tpl.subtitle)}</p>
          </div>
          <button class="btn-use-tpl" data-use-tpl="${tpl.id}">Use →</button>
        </div>
      `;
      card.querySelector("[data-use-tpl]").addEventListener("click", () => applyTemplate(tpl.id));
      grid.appendChild(card);
    });
  }

  function renderSidebarCatalogs() {
    const sideTpls = document.getElementById("sidebarTemplateList");
    sideTpls.innerHTML = "";
    TEMPLATES.forEach((tpl) => {
      const pal = PALETTES[tpl.paletteKey];
      const btn = document.createElement("button");
      btn.className = "side-tpl-card";
      btn.innerHTML = `
        <div class="side-tpl-top">
          <strong>${escapeHtml(tpl.name)}</strong>
          <span class="mini-pal-dots">
            <i style="background:${pal.bg}"></i><i style="background:${pal.surface}"></i><i style="background:${pal.accent}"></i>
          </span>
        </div>
        <small>${escapeHtml(tpl.badge)}</small>
      `;
      btn.addEventListener("click", () => applyTemplate(tpl.id));
      sideTpls.appendChild(btn);
    });

    const sidePals = document.getElementById("sidebarPalettes");
    sidePals.innerHTML = "";
    Object.entries(PALETTES).forEach(([key, pal]) => {
      const btn = document.createElement("button");
      btn.className = "mini-pal-btn";
      btn.innerHTML = `
        <span class="mini-pal-dots"><i style="background:${pal.bg}"></i><i style="background:${pal.text}"></i><i style="background:${pal.accent}"></i></span>
        <span>${escapeHtml(pal.name.split(" ")[0])}</span>
      `;
      btn.addEventListener("click", () => {
        window.__pfStudio?.recordHistory?.();
        applyPalette(key);
        renderPortfolio();
        window.__pfStudio?.recordHistory?.();
      });
      sidePals.appendChild(btn);
    });
  }

  // Event Bindings
  document.getElementById("openLauncherBtn").addEventListener("click", () => showLauncher("choices"));
  document.getElementById("closeLauncherBtn").addEventListener("click", closeLauncher);
  document.getElementById("blankToChoicesBtn").addEventListener("click", () => showLauncher("choices"));
  document.getElementById("chooseBlankBtn").addEventListener("click", startFromBlank);
  document.getElementById("chooseTemplatesBtn").addEventListener("click", () => showLauncher("templates"));
  document.getElementById("chooseSurpriseBtn").addEventListener("click", () => showLauncher("surprise"));
  document.querySelectorAll("[data-back-choices]").forEach((b) => b.addEventListener("click", () => showLauncher("choices")));
  document.getElementById("sideStartBlankBtn").addEventListener("click", startFromBlank);
  document.getElementById("sideBrowseTemplatesBtn").addEventListener("click", () => showLauncher("templates"));
  document.getElementById("sideSurpriseMeBtn").addEventListener("click", () => showLauncher("surprise"));
  document.getElementById("openSurpriseWizardBtn").addEventListener("click", () => showLauncher("surprise"));

  document.querySelectorAll("#modalTplFilters .filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#modalTplFilters .filter-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      renderTemplateCards(chip.dataset.tplFilter);
    });
  });

  function bindChoiceGroup(id, sel, attr, key) {
    const box = document.getElementById(id);
    box.querySelectorAll(sel).forEach((btn) => {
      btn.addEventListener("click", () => {
        box.querySelectorAll(sel).forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.surprisePrefs[key] = btn.dataset[attr];
        updateSurpriseSummary();
      });
    });
  }

  bindChoiceGroup("prefRoleGroup", ".pref-chip", "role", "role");
  bindChoiceGroup("prefColorGroup", ".pal-card", "color", "color");
  bindChoiceGroup("prefLayoutGroup", ".opt-card", "layout", "layout");
  bindChoiceGroup("prefDesignGroup", ".opt-card", "design", "design");
  bindChoiceGroup("prefStyleGroup", ".opt-card", "style", "style");

  function updateSurpriseSummary() {
    const p = state.surprisePrefs;
    const palName = PALETTES[p.color]?.name || p.color;
    document.getElementById("surpriseSummary").innerHTML = `Ready: <strong>${escapeHtml(palName)}</strong> • <strong>${escapeHtml(p.layout)}</strong> layout • <strong>${escapeHtml(p.design)}</strong> surface`;
  }

  function randomizeSurprisePrefs() {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    state.surprisePrefs.role = pick(Object.keys(ROLE_DATA));
    state.surprisePrefs.color = pick(Object.keys(PALETTES));
    state.surprisePrefs.layout = pick(["gallery-deck", "bento", "retro-os", "broadsheet", "liquid-glass", "sidebar", "swiss-index", "masonry", "dual-split"]);
    state.surprisePrefs.design = pick(["hairline", "elevated", "brutal"]);
    state.surprisePrefs.style = pick(["editorial", "atelier", "tech"]);

    const sync = (sel, attr, val) => document.querySelectorAll(sel).forEach((el) => el.classList.toggle("active", el.dataset[attr] === val));
    sync("#prefRoleGroup .pref-chip", "role", state.surprisePrefs.role);
    sync("#prefColorGroup .pal-card", "color", state.surprisePrefs.color);
    sync("#prefLayoutGroup .opt-card", "layout", state.surprisePrefs.layout);
    sync("#prefDesignGroup .opt-card", "design", state.surprisePrefs.design);
    sync("#prefStyleGroup .opt-card", "style", state.surprisePrefs.style);
    updateSurpriseSummary();
    const wizMeyu = document.getElementById("surpriseWizardMeyu");
    if (wizMeyu && typeof wizMeyu.setPose === "function") {
      wizMeyu.setPose("thinking", { animation: "nod" });
      window.setTimeout(() => wizMeyu.setPose("encouraging", { animation: "breathe" }), 900);
    }
  }

  document.getElementById("randomizePrefsBtn").addEventListener("click", randomizeSurprisePrefs);
  document.getElementById("surpriseForm").addEventListener("submit", (e) => {
    e.preventDefault();
    state.surprisePrefs.firstName = document.getElementById("prefFirstName").value.trim() || "Alex";
    state.surprisePrefs.lastName = document.getElementById("prefLastName").value.trim() || "Rivera";
    closeLauncher();
    runWithStudioLoading("Meyu is assembling your tailored portfolio", () => {
      generateSurprisePortfolio(state.surprisePrefs);
    });
  });

  rerollSurpriseBtn.addEventListener("click", () => {
    const layouts = ["gallery-deck", "bento", "retro-os", "broadsheet", "liquid-glass", "sidebar", "swiss-index", "masonry", "dual-split"];
    state.surprisePrefs.layout = layouts[(layouts.indexOf(state.surprisePrefs.layout) + 1) % layouts.length];
    document.querySelectorAll("#prefLayoutGroup .opt-card").forEach((el) => el.classList.toggle("active", el.dataset.layout === state.surprisePrefs.layout));
    updateSurpriseSummary();
    runWithStudioLoading("Meyu is remixing your layout", () => {
      generateSurprisePortfolio(state.surprisePrefs);
    }, 260);
  });

  document.getElementById("instantRandomBtn").addEventListener("click", () => {
    state.surprisePrefs.firstName = document.getElementById("prefFirstName").value.trim() || "Alex";
    state.surprisePrefs.lastName = document.getElementById("prefLastName").value.trim() || "Rivera";
    randomizeSurprisePrefs();
    runWithStudioLoading("Meyu is crafting a wildcard portfolio", () => {
      generateSurprisePortfolio(state.surprisePrefs);
    }, 300);
  });

  // Left Drawer & Theme Controls
  function switchDrawerPanel(name) {
    document.querySelectorAll(".rail-btn").forEach((b) => b.classList.toggle("active", b.dataset.panel === name));
    document.querySelectorAll(".drawer-section").forEach((s) => s.classList.toggle("active", s.id === `panel-${name}`));
  }

  document.querySelectorAll(".rail-btn").forEach((b) => b.addEventListener("click", () => switchDrawerPanel(b.dataset.panel)));
  document.querySelectorAll("[data-add-section]").forEach((b) => b.addEventListener("click", () => addSectionToPage(b.dataset.addSection)));
  document.querySelectorAll("[data-quick-section]").forEach((b) => b.addEventListener("click", () => addSectionToPage(b.dataset.quickSection)));

  document.querySelectorAll("#pageShellSelector .seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      window.__pfStudio?.recordHistory?.();
      state.theme.shell = b.dataset.shell;
      renderPortfolio();
      window.__pfStudio?.recordHistory?.();
    });
  });

  document.getElementById("inputPageBg").addEventListener("input", (e) => { state.theme.bg = e.target.value; applyThemeToCanvas(); });
  document.getElementById("inputPageBg").addEventListener("change", () => window.__pfStudio?.recordHistory?.());
  document.getElementById("inputCardBg").addEventListener("input", (e) => { state.theme.surface = e.target.value; applyThemeToCanvas(); });
  document.getElementById("inputCardBg").addEventListener("change", () => window.__pfStudio?.recordHistory?.());
  document.getElementById("inputInkColor").addEventListener("input", (e) => { state.theme.text = e.target.value; applyThemeToCanvas(); });
  document.getElementById("inputInkColor").addEventListener("change", () => window.__pfStudio?.recordHistory?.());
  document.getElementById("inputAccentColor").addEventListener("input", (e) => { state.theme.accent = e.target.value; applyThemeToCanvas(); });
  document.getElementById("inputAccentColor").addEventListener("change", () => window.__pfStudio?.recordHistory?.());

  document.querySelectorAll("#fontSelector .seg-btn").forEach((b) =>
    b.addEventListener("click", () => {
      window.__pfStudio?.recordHistory?.();
      state.theme.font = b.dataset.font;
      state.theme.headingFont = "";
      state.theme.bodyFont = "";
      applyThemeToCanvas();
      window.__pfStudio?.recordHistory?.();
    })
  );
  document.getElementById("globalHeadingFont")?.addEventListener("change", (e) => {
    window.__pfStudio?.recordHistory?.();
    state.theme.headingFont = e.target.value;
    applyThemeToCanvas();
    window.__pfStudio?.recordHistory?.();
  });
  document.getElementById("globalBodyFont")?.addEventListener("change", (e) => {
    window.__pfStudio?.recordHistory?.();
    state.theme.bodyFont = e.target.value;
    applyThemeToCanvas();
    window.__pfStudio?.recordHistory?.();
  });
  document.querySelectorAll("#surfaceSelector .seg-btn").forEach((b) => b.addEventListener("click", () => { window.__pfStudio?.recordHistory?.(); state.theme.surfaceStyle = b.dataset.surface; applyThemeToCanvas(); window.__pfStudio?.recordHistory?.(); }));
  document.querySelectorAll("#headingStyleSelector .seg-btn").forEach((b) => b.addEventListener("click", () => { window.__pfStudio?.recordHistory?.(); state.theme.headingStyle = b.dataset.hstyle; applyThemeToCanvas(); window.__pfStudio?.recordHistory?.(); }));
  document.querySelectorAll("#radiusSelector .seg-btn").forEach((b) => b.addEventListener("click", () => { window.__pfStudio?.recordHistory?.(); state.theme.radius = b.dataset.radius; applyThemeToCanvas(); window.__pfStudio?.recordHistory?.(); }));
  document.getElementById("clearCanvasBtn").addEventListener("click", startFromBlank);

  function syncViewportAttributes() {
    studioApp.dataset.device = state.device;
    studioApp.dataset.mode = state.editMode;
    state.viewport = state.editMode === "edit" ? "edit" : state.device;
    studioApp.dataset.viewport = state.viewport;
    document.querySelectorAll("[data-dev]").forEach((t) => t.classList.toggle("active", t.dataset.dev === state.device));
    document.querySelectorAll("[data-editmode]").forEach((t) => t.classList.toggle("active", t.dataset.editmode === state.editMode));
  }

  function setDevice(dev) {
    state.device = dev;
    syncViewportAttributes();
    renderPortfolio();
  }

  function setEditMode(mode) {
    state.editMode = mode;
    if (mode !== "edit") {
      state.selectedId = null;
      window.__pfStudio?.clearSelection?.();
    }
    syncViewportAttributes();
    renderPortfolio();
    if (mode === "preview") {
      requestAnimationFrame(() => window.__pfStudio?.replayAllAnimations?.());
    }
  }

  function setViewport(vp) {
    if (vp === "edit") {
      setEditMode("edit");
    } else if (vp === "desktop" || vp === "mobile") {
      state.device = vp;
      setEditMode("preview");
    }
  }

  document.querySelectorAll("[data-dev]").forEach((t) => t.addEventListener("click", () => setDevice(t.dataset.dev)));
  document.querySelectorAll("[data-editmode]").forEach((t) => t.addEventListener("click", () => setEditMode(t.dataset.editmode)));

  // Standalone Export HTML (embeds active portfolio stylesheet so file works anywhere!)
  function collectEmbeddedCss() {
    try {
      return Array.from(document.styleSheets)
        .filter((sheet) => sheet.href && sheet.href.includes("studio.css"))
        .flatMap((sheet) => Array.from(sheet.cssRules || []).map((r) => r.cssText))
        .join("\n");
    } catch {
      return "";
    }
  }

  function downloadHtml() {
    if (state.sections.length === 0 && state.freeElements.length === 0) {
      showMeyuToast({
        pose: "confused",
        tone: "error",
        title: "Your canvas is empty",
        message: "Add a section, load a starter template, or ask Meyu to build a layout before exporting.",
      });
      return;
    }
    const t = state.theme;
    const bgDark = isHexDark(t.bg);
    const accentDark = isHexDark(t.accent);
    const clone = sectionsRoot.cloneNode(true);
    const freeClone = document.getElementById("freeLayer")?.cloneNode(true);
    [clone, freeClone].forEach((root) => {
      if (!root) return;
      root.querySelectorAll(".sec-toolbar, .pf-upload-overlay, .el-handle, .el-lock-badge, .el-quick-bar").forEach((n) => n.remove());
      root.querySelectorAll("[contenteditable]").forEach((n) => n.removeAttribute("contenteditable"));
      root.querySelectorAll(".is-selected, .is-el-selected, .is-el-grouped, .is-inline-editing").forEach((n) => {
        n.classList.remove("is-selected", "is-el-selected", "is-el-grouped", "is-inline-editing");
      });
      // Strip inline editor transform so responsive media-query CSS handles both desktop & mobile cleanly
      root.querySelectorAll("[data-el-id]").forEach((n) => {
        if (!n.classList.contains("free-el")) n.removeAttribute("style");
      });
    });

    const resolvedFonts = getResolvedFonts();

    const embeddedCss = collectEmbeddedCss();
    const responsiveOverridesCss = window.__pfStudio?.buildExportOverridesCss?.() || "";
    const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>${escapeHtml(pageTitleInput.value || "Portfolio")}</title>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bricolage+Grotesque:wght@400;600;700;800&family=Caveat:wght@500;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:ital,wght@0,400;0,500;0,700;1,400&family=DM+Serif+Display:ital@0;1&family=Dancing+Script:wght@500;700&family=Fira+Code:wght@400;600;700&family=Fraunces:ital,wght@0,400;0,700;1,400&family=IBM+Plex+Mono:wght@400;600;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Manrope:wght@400;500;600;700;800&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Montserrat:wght@300;400;500;600;700;800;900&family=Oswald:wght@400;500;600;700&family=Outfit:wght@400;500;600;700;800&family=Pacifico&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700;800&family=Righteous&family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&family=Syne:wght@600;700;800&family=Unbounded:wght@500;700;800&display=swap" rel="stylesheet"/>
<style>${embeddedCss}
body{background:${t.bg};color:${t.text};height:auto;overflow:auto}.pf-canvas{border-radius:0;border:none;box-shadow:none;min-height:100vh;--pf-bg:${t.bg};--pf-surface:${t.surface};--pf-header-bg:${hexToRgba(t.bg, 0.92)};--pf-text:${t.text};--pf-muted:${t.muted};--pf-accent:${t.accent};--pf-on-accent:${accentDark ? "#fff" : "#181716"};--pf-first-name:${t.firstName};--pf-border:${bgDark ? "rgba(255,255,255,.14)" : "rgba(17,17,17,.12)"};--pf-radius:${t.radius};--pf-font-body:${resolvedFonts.body};--pf-font-heading:${resolvedFonts.heading};--pf-font-serif:${resolvedFonts.serif}}
${responsiveOverridesCss}</style>
</head><body><div class="pf-canvas" data-shell="${t.shell}" data-font="${t.font}" data-surface="${t.surfaceStyle}" data-heading-style="${t.headingStyle || "clean"}">${clone.innerHTML}${freeClone ? freeClone.outerHTML : ""}</div></body></html>`;

    const slug = (studioHandle.value || "portfolio").trim().replace(/[^a-z0-9-_]/gi, "") || "portfolio";
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-portfolio.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showMeyuToast({
      pose: "celebrating",
      tone: "success",
      title: "Portfolio exported!",
      message: `Saved ${slug}-portfolio.html — ready to upload anywhere.`,
      duration: 3600,
    });
  }

  document.getElementById("exportHtmlBtn").addEventListener("click", downloadHtml);
  document.getElementById("downloadFromModalBtn").addEventListener("click", downloadHtml);

  const publishModal = document.getElementById("publishModal");
  const publishedUrlText = document.getElementById("publishedUrlText");
  const copyUrlBtn = document.getElementById("copyUrlBtn");

  document.getElementById("publishStudioBtn").addEventListener("click", () => {
    if (state.sections.length === 0 && state.freeElements.length === 0) {
      showMeyuToast({
        pose: "confused",
        tone: "error",
        title: "Nothing to publish yet",
        message: "Add at least one section or choose a starter template so visitors have something to see.",
      });
      return;
    }
    const slug = (studioHandle.value || "your-name").trim().toLowerCase().replace(/[^a-z0-9-_]/g, "") || "your-name";
    studioHandle.value = slug;
    publishedUrlText.textContent = `https://portforyow.com/${slug}`;
    copyUrlBtn.textContent = "Copy Link";
    const pubMeyu = document.getElementById("publishMeyu");
    if (pubMeyu && typeof pubMeyu.setPose === "function") {
      pubMeyu.setPose("celebrating", { animation: "celebrate" });
    }
    publishModal.hidden = false;
  });
  document.getElementById("closePublishBtn").addEventListener("click", () => (publishModal.hidden = true));
  copyUrlBtn.addEventListener("click", () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(publishedUrlText.textContent)
        .then(() => {
          copyUrlBtn.textContent = "Copied ✓";
        })
        .catch(() => {
          showMeyuToast({
            pose: "confused",
            tone: "error",
            title: "Clipboard access blocked",
            message: "You can select and copy your portfolio URL directly from the box above.",
          });
        });
    } else {
      showMeyuToast({
        pose: "confused",
        tone: "error",
        title: "Copy manually",
        message: "Your browser doesn't allow one-click clipboard copy here — select the URL directly.",
      });
    }
  });
  document.getElementById("previewLiveFromModalBtn").addEventListener("click", () => {
    publishModal.hidden = true;
    setViewport("desktop");
  });

  // Expose Studio Bridge for Direct Manipulation Engine (studio-canvas.js) & Meyu AI (meyu-ai.js)
  window.__pfStudio = {
    state,
    PALETTES,
    TEMPLATES,
    ROLE_DATA,
    createSection,
    buildPortfolioByArchitecture,
    applyPalette,
    applyTemplate,
    startFromBlank,
    setModeBadge,
    renderPortfolio,
    applyThemeToCanvas,
    triggerImageUpload,
    selectSection,
    switchDrawerPanel,
    setDevice,
    setEditMode,
    escapeHtml,
    showMeyuToast,
    runWithStudioLoading,
    afterRender: null,
    clearSelection: null,
    recordHistory: null,
    buildExportOverridesCss: null,
    addFreeElement: null,
    undo: null,
    redo: null,
    getSelectedElementIds: null,
  };

  // Preload Meyu studio expressions for smooth pose transitions
  window.MeyuMascot?.preload([
    "welcome",
    "presenting",
    "working",
    "encouraging",
    "celebrating",
    "thinking",
    "confused",
    "sleeping",
  ]);

  // Init
  syncViewportAttributes();
  renderTemplateCards("all");
  renderSidebarCatalogs();
  updateSurpriseSummary();
  applyPalette("noir");
  renderPortfolio();

  const params = new URLSearchParams(window.location.search);
  const urlTpl = params.get("template");
  const urlMode = params.get("mode");
  if (urlTpl && TEMPLATES.some((t) => t.id === urlTpl)) applyTemplate(urlTpl);
  else if (urlTpl) {
    showLauncher("templates");
    showMeyuToast({
      pose: "confused",
      tone: "error",
      title: "Template not found",
      message: `Meyu couldn't find "${urlTpl}" — pick any available starter template instead.`,
    });
  }
  else if (urlMode === "blank") startFromBlank();
  else if (urlMode === "templates") showLauncher("templates");
  else if (urlMode === "surprise") showLauncher("surprise");
  else showLauncher("choices");
})();
