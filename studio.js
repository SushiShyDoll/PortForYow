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
    terminal: {
      name: "Phosphor CLI",
      isDark: true,
      bg: "#070C0A",
      surface: "#0E1713",
      text: "#D8F5E5",
      muted: "#6E9C85",
      accent: "#22C55E",
      firstName: "#86EFAC",
    },
    brutal: {
      name: "Acid Brutalist",
      isDark: false,
      bg: "#F6F2E9",
      surface: "#FFFDF8",
      text: "#111111",
      muted: "#4A473E",
      accent: "#FFE500",
      firstName: "#E11D48",
    },
    wabi: {
      name: "Wabi-Sabi Washi",
      isDark: false,
      bg: "#F6F3EC",
      surface: "#FBF9F4",
      text: "#1F1D1A",
      muted: "#6E685F",
      accent: "#B83B2A",
      firstName: "#7D756A",
    },
    polaroid: {
      name: "Warm Linen Desk",
      isDark: false,
      bg: "#F2ECE4",
      surface: "#FFFFFF",
      text: "#231F1C",
      muted: "#6F655D",
      accent: "#C8643B",
      firstName: "#8B7E74",
    },
    cyber: {
      name: "Cyber-Grid HUD",
      isDark: true,
      bg: "#06080F",
      surface: "#0D1220",
      text: "#E6F4FF",
      muted: "#7B93B2",
      accent: "#00F0B5",
      firstName: "#38BDF8",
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
      "blank-navbar": {
        brand: "Your Brand",
        navItems: [
          { label: "Work", href: "#top" },
          { label: "About", href: "#top" },
          { label: "Contact", href: "#pf-contact" },
        ],
        showCta: true,
        ctaText: "Get in Touch",
      },
      "blank-hero": {
        label: "BLANK HERO",
        title: "Your Headline Here",
        subtitle: "Write your opening statement, add blocks below, or drop freeform elements anywhere on this canvas.",
        align: "center",
        minHeight: "tall",
        showBorder: false,
        blocks: [],
      },
      "blank-full": {
        label: "BLANK SECTION",
        title: "Custom Section",
        subtitle: "Click to edit directly or add text, photos, buttons, and cards below.",
        align: "left",
        minHeight: "medium",
        showBorder: true,
        blocks: [],
      },
      "blank-half": {
        colSpan: 6,
        label: "HALF SECTION",
        title: "Split Column",
        subtitle: "Drop another section beside this or add blocks inside.",
        align: "left",
        minHeight: "medium",
        showBorder: true,
        blocks: [],
      },
      "blank-third": {
        colSpan: 4,
        label: "THIRD BLOCK",
        title: "Column Block",
        subtitle: "Pair 3 across or mix with an 8/12 section.",
        align: "left",
        minHeight: "compact",
        showBorder: true,
        blocks: [],
      },
      "blank-divider": {
        style: "line",
        height: 48,
        label: "",
      },
      "blank-footer": {
        brand: "Your Name",
        copy: "© 2026 All rights reserved.",
        email: "hello@yourdomain.com",
        links: [
          { label: "GitHub", href: "#top" },
          { label: "LinkedIn", href: "#top" },
          { label: "Back to Top ↑", href: "#top" },
        ],
      },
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
        portrait: "",
        cards: [
          { tag: "Film & Direction", title: "solaris / autumn campaign", image: "" },
          { tag: "Brand System", title: "monolith studio / rebrand", image: "" },
          { tag: "Interactive Web", title: "kinetix / launch site", image: "" },
        ],
        trustLabel: "Collaborated with teams at",
        logos: ["SONIC", "VELOCE", "NORDIC", "AURA", "KINETIX", "STUDIO 04"],
      },
      "terminal-hero": {
        host: "devon@seattle-box",
        uptime: "up 412 days, 06:18",
        name: "Devon Brooks",
        role: "Systems & Security Engineer",
        location: "Seattle, WA",
        availability: "[OK] Accepting advisory & OSS work",
        portrait: "",
        activeCmd: 0,
        commands: [
          {
            cmd: "whoami",
            label: "$ whoami",
            output: [
              "devon.brooks :: Principal Systems & Security Engineer",
              "location     :: Seattle, WA (UTC-8)",
              "focus        :: Rust · eBPF · Linux Kernel · Zero-Trust CLIs",
              "status       :: [OK] Open for advisory & OSS collaborations",
            ],
          },
          {
            cmd: "ls projects/",
            label: "$ ls projects/",
            output: [
              "drwxr-xr-x  tracegrid/     eBPF live syscall visualizer (Rust)",
              "drwxr-xr-x  vault-sh/      Zero-trust SSH ephemeral certs (Go)",
              "drwxr-xr-x  wasm-cage/     Micro-VM sandbox for edge plugins",
            ],
          },
          {
            cmd: "cat stack.json",
            label: "$ cat stack.json",
            output: [
              '{ "languages": ["Rust", "Go", "C", "TypeScript", "Bash"],',
              '  "kernel":    ["eBPF", "io_uring", "WireGuard"],',
              '  "editor":    "Neovim + tmux" }',
            ],
          },
        ],
      },
      "brutal-hero": {
        name: "MINA MORALES",
        role: "CREATIVE TECHNOLOGIST",
        location: "MEXICO CITY",
        headline: "LOUD INTERFACES FOR BRAVE BRANDS.",
        intro: "Mashing raw Swiss grids, WebGL shaders, and kinetic typography into unforgettable web playgrounds.",
        portrait: "",
        stickers: ["CDMX ★ REMOTE", "WEBGL + THREE.JS", "OPEN FOR COMMISSIONS", "NO BORING GRIDS"],
        cards: [
          { num: "01", tag: "WEBGL TOY", title: "SYNTH-POSTER 99", desc: "Browser drum machine that prints brutalist gig posters." },
          { num: "02", tag: "CAMPAIGN", title: "SONORA RADIO LIVE", desc: "Audio-reactive festival stage with kinetic sticker chat." },
          { num: "03", tag: "TYPE TOOL", title: "KINETIC STAMP", desc: "Variable font distortion playground exported to SVG." },
        ],
      },
      "zen-hero": {
        vertical: "間 · KANSO ARCHITECTURAL MONOGRAPH · 京都",
        stamp: "高橋",
        kicker: "SPATIAL ARCHITECTURE & OBJECTS · KYOTO",
        name: "Haruka Takahashi",
        headline: "Architecture shaped by silence, timber, and shadow.",
        intro: "Designing calm residential pavilions, cedar acoustics, and tactile lighting objects that age with grace.",
        portrait: "",
        studies: [
          { num: "I", title: "Kamo River Tea Pavilion", meta: "Cedar & Lime Plaster · 2026", image: "" },
          { num: "II", title: "Shizuka Reading House", meta: "Exposed Concrete & Ash · 2025", image: "" },
          { num: "III", title: "Akari Paper Sconce Series", meta: "Mino Washi & Brass · 2025", image: "" },
        ],
      },
      "polaroid-board": {
        kicker: "ATELIER ARGENTIQUE · LYON, FRANCE",
        name: "Camille Laurent",
        headline: "Sun-bleached film frames & tactile set stories.",
        note: "Notes from the darkroom — pinning 120mm test strips, fabric swatches, and quiet portraits shot on Kodak Portra.",
        portrait: "",
        polaroids: [
          { caption: "Morning light, Arles '26", tag: "PORTRA 400", image: "", tilt: "-3.5deg" },
          { caption: "Self-portrait on studio set", tag: "POLAROID SX-70", image: "", tilt: "2.2deg" },
          { caption: "Maison Lin autumn lookbook", tag: "120MM FILM", image: "", tilt: "-1.8deg" },
          { caption: "Glass & shadows, Marseille", tag: "ILFORD HP5", image: "", tilt: "3.4deg" },
        ],
      },
      "cyber-hero": {
        coords: "52.5200° N, 13.4050° E",
        build: "BUILD // V4.8.2-GPU",
        status: "SYS.ONLINE // Q2 RESEARCH",
        name: "TAREK HADDAD",
        role: "AI SYSTEMS & GRAPHICS ENGINEER",
        headline: "REAL-TIME NEURAL RENDERING & GPU PIPELINES.",
        intro: "Building Gaussian splat engines, WebGPU inference kernels, and high-throughput spatial robotics visualizers in Berlin.",
        portrait: "",
        metrics: [
          { code: "GPU.01", label: "GAUSSIAN SPLAT ENGINE", val: "120 FPS @ 4K" },
          { code: "ML.02", label: "ONNX WEBGPU RUNTIME", val: "4.1ms INFER" },
          { code: "SIM.03", label: "LIDAR POINT CLOUD UI", val: "18M PTS/SEC" },
        ],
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
        portrait: "",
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
        portrait: "",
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
        variant: "timeline",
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
        variant: "cards",
        openIdx: 0,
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
        variant: "split-form",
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
     3. ARCHITECTURE BUILDER — 15 DISTINCT PORTFOLIO LAYOUTS + PERSONA HYDRATION
     ========================================================================== */

  function buildPortfolioByArchitecture(arch, firstName, lastName, roleKey, persona = null) {
    const baseRole = ROLE_DATA[roleKey] || ROLE_DATA.engineer;
    const r = persona
      ? {
          ...baseRole,
          subtitle: (persona.roleTitle || baseRole.subtitle).toUpperCase(),
          shortBio: persona.shortBio || baseRole.shortBio,
          bio1: persona.bio1 || baseRole.bio1,
          bio2: persona.bio2 || baseRole.bio2,
          quote: persona.quote || baseRole.quote,
          aboutQuote: persona.aboutQuote || baseRole.aboutQuote,
          identities: persona.identities || baseRole.identities,
          stats: persona.stats || baseRole.stats,
          projects: persona.projects || baseRole.projects,
          experience: persona.experience || baseRole.experience,
          skills: persona.skills || baseRole.skills,
          technologies: persona.technologies || baseRole.technologies,
          dualLeft: persona.dualLeft || baseRole.dualLeft,
          dualRight: persona.dualRight || baseRole.dualRight,
          indexRows:
            persona.projects && persona.projects.length
              ? persona.projects.map((p, idx) => ({
                  year: String(2026 - Math.floor(idx / 2)),
                  name: p.title,
                  category: p.tags?.[0] || "Featured",
                  stack: (p.tags || []).join(" • "),
                  link: p.status === "live" ? "Live ↗" : "Preview ↗",
                }))
              : baseRole.indexRows,
          masonry:
            persona.projects && persona.projects.length
              ? [
                  ...persona.projects.map((p, idx) => ({
                    title: p.title,
                    category: `${(p.tags || ["Work"])[0]} • 2026`,
                    ratio: idx === 0 ? "tall" : idx === 1 ? "wide" : "square",
                    image: p.image || "",
                  })),
                  ...baseRole.masonry.slice(0, 3),
                ]
              : baseRole.masonry,
        }
      : baseRole;

    const fullName = `${firstName} ${lastName}`.trim();
    const mono = (firstName || "A").charAt(0).toUpperCase();
    const emailSlug = `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z0-9.]+/g, "");
    const portrait = persona?.portrait || "";
    const email = persona?.email || `${emailSlug}@email.com`;
    const phone = persona?.phone || "+1 (415) 555-0192";
    const location = persona?.location || "Manila & Remote";
    const availability = persona?.availability || "Open to opportunities";
    const contactOverrides = { email, phone, location, availability };

    // Sync sidebar identity data (used whenever shell === 'sidebar')
    state.sidebarData = {
      monogram: mono,
      portrait,
      name: fullName,
      role: r.subtitle,
      bio: r.shortBio,
      availability,
      socials: ["GH", "IN", "DR", "✉"],
    };

    if (arch === "terminal-cli") {
      state.theme.shell = "standard";
      return [
        createSection("terminal-hero", {
          host: persona?.terminalHost || `${firstName.toLowerCase()}@workstation`,
          uptime: persona?.terminalUptime || "up 214 days, 09:42",
          name: fullName,
          role: persona?.roleTitle || r.subtitle,
          location,
          availability,
          portrait,
          activeCmd: 0,
          commands: persona?.terminalCommands
            ? JSON.parse(JSON.stringify(persona.terminalCommands))
            : [
                {
                  cmd: "whoami",
                  label: "$ whoami",
                  output: [
                    `${fullName.toLowerCase().replace(/\s+/g, ".")} :: ${persona?.roleTitle || r.subtitle}`,
                    `location :: ${location}`,
                    `bio      :: ${r.shortBio}`,
                    `status   :: [OK] ${availability}`,
                  ],
                },
                {
                  cmd: "ls projects/",
                  label: "$ ls projects/",
                  output: (r.projects || []).map(
                    (p) => `drwxr-xr-x  ${p.title.toLowerCase().replace(/\s+/g, "-")}/   ${p.desc.slice(0, 56)}`
                  ),
                },
                {
                  cmd: "cat stack.json",
                  label: "$ cat stack.json",
                  output: [
                    `{ "skills": ${JSON.stringify((r.skills || []).slice(0, 4))},`,
                    `  "tools":  ${JSON.stringify((r.technologies || []).slice(0, 5).map((t) => t.name))} }`,
                  ],
                },
              ],
        }),
        createSection("index-table", {
          headingFirst: "SHIPPED",
          headingSecond: "REPOSITORIES",
          items: JSON.parse(JSON.stringify(r.indexRows)),
        }),
        createSection("experience", {
          headingFirst: "SYSTEM",
          headingSecond: "CHANGELOG",
          variant: "git-log",
          items: JSON.parse(JSON.stringify(r.experience)),
        }),
        createSection("contact", {
          headingFirst: "SSH",
          headingSecond: "CONNECT",
          variant: "terminal-prompt",
          ...contactOverrides,
        }),
      ];
    }

    if (arch === "brutal-zine") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono, ctaText: "SAY HI ★" }),
        createSection("brutal-hero", {
          name: fullName.toUpperCase(),
          role: (persona?.roleTitle || r.subtitle).toUpperCase(),
          location: location.toUpperCase(),
          headline: persona?.headline || "LOUD INTERFACES FOR BRAVE BRANDS.",
          intro: r.shortBio,
          portrait,
          stickers: persona?.brutalStickers
            ? [...persona.brutalStickers]
            : [location.toUpperCase(), "OPEN FOR COMMISSIONS", "100% HANDCRAFTED", "NO BORING GRIDS"],
          cards: persona?.brutalCards
            ? JSON.parse(JSON.stringify(persona.brutalCards))
            : (r.projects || []).slice(0, 3).map((p, idx) => ({
                num: `0${idx + 1}`,
                tag: (p.tags?.[0] || "PROJECT").toUpperCase(),
                title: p.title,
                desc: p.desc,
              })),
        }),
        createSection("projects", {
          headingFirst: "SELECTED",
          headingSecond: "EXPERIMENTS",
          variant: "brutal-posters",
          columns: 3,
          items: JSON.parse(JSON.stringify(r.projects)),
        }),
        createSection("experience", {
          headingFirst: "ZINE",
          headingSecond: "TIMELINE",
          variant: "stickers",
          items: JSON.parse(JSON.stringify(r.experience)),
        }),
        createSection("skills", { headingFirst: "CORE", headingSecond: "ARSENAL", columns: 3, items: [...r.skills] }),
        createSection("contact", { headingFirst: "DROP A", headingSecond: "LINE ★", variant: "postcard", ...contactOverrides }),
      ];
    }

    if (arch === "zen-minimal") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono, ctaText: "INQUIRE" }),
        createSection("zen-hero", {
          vertical: persona?.zenVertical || `間 · ${fullName.toUpperCase()} MONOGRAPH · 2026`,
          stamp: persona?.zenStamp || mono,
          kicker: `${(persona?.roleTitle || r.subtitle).toUpperCase()} · ${location.toUpperCase()}`,
          name: fullName,
          headline: persona?.headline || "Quiet craft shaped by space, rhythm, and light.",
          intro: `${r.bio1}`,
          portrait,
          studies: persona?.zenStudies
            ? JSON.parse(JSON.stringify(persona.zenStudies))
            : (r.projects || []).slice(0, 3).map((p, idx) => ({
                num: ["I", "II", "III"][idx] || String(idx + 1),
                title: p.title,
                meta: `${(p.tags || []).join(" · ")} · 2026`,
                image: p.image || "",
              })),
        }),
        createSection("projects", {
          headingFirst: "BUILT",
          headingSecond: "MONOGRAPHS",
          variant: "spotlight",
          items: JSON.parse(JSON.stringify(r.projects)),
        }),
        createSection("experience", {
          headingFirst: "SELECTED",
          headingSecond: "CHRONOLOGY",
          variant: "ledger",
          items: JSON.parse(JSON.stringify(r.experience)),
        }),
        createSection("contact", { headingFirst: "STUDIO", headingSecond: "CORRESPONDENCE", variant: "big-email", ...contactOverrides }),
      ];
    }

    if (arch === "polaroid-board") {
      state.theme.shell = "standard";
      return [
        createSection("pill-nav", { initial: mono, avatar: portrait, brand: `${firstName.toLowerCase()}.atelier` }),
        createSection("polaroid-board", {
          kicker: `${(persona?.roleTitle || r.subtitle).toUpperCase()} · ${location.toUpperCase()}`,
          name: fullName,
          headline: persona?.headline || "Tactile frames, stories & favorite snapshots.",
          note: r.shortBio,
          portrait,
          polaroids: persona?.polaroids
            ? JSON.parse(JSON.stringify(persona.polaroids))
            : (r.projects || []).slice(0, 4).map((p, idx) => ({
                caption: p.title,
                tag: (p.tags?.[0] || "SNAPSHOT").toUpperCase(),
                image: p.image || portrait || "",
                tilt: ["-3.2deg", "2.4deg", "-1.8deg", "3.1deg"][idx % 4],
              })),
        }),
        createSection("projects", {
          headingFirst: "Archive",
          headingSecond: "stories.",
          variant: "accordion",
          openIdx: 0,
          items: JSON.parse(JSON.stringify(r.projects)),
        }),
        createSection("experience", {
          headingFirst: "Selected",
          headingSecond: "Exhibitions & Roles",
          variant: "stickers",
          items: JSON.parse(JSON.stringify(r.experience)),
        }),
        createSection("contact", { headingFirst: "Write a", headingSecond: "Postcard", variant: "postcard", ...contactOverrides }),
      ];
    }

    if (arch === "cyber-hud") {
      state.theme.shell = "standard";
      return [
        createSection("cyber-hero", {
          coords: persona?.hudCoords || "52.5200° N, 13.4050° E",
          build: persona?.hudBuild || "SYS // V4.8.2",
          status: availability,
          name: fullName.toUpperCase(),
          role: (persona?.roleTitle || r.subtitle).toUpperCase(),
          headline: persona?.headline || "REAL-TIME NEURAL RENDERING & GPU PIPELINES.",
          intro: r.shortBio,
          portrait,
          metrics: persona?.hudMetrics
            ? JSON.parse(JSON.stringify(persona.hudMetrics))
            : (r.stats || []).slice(0, 3).map((st, idx) => ({
                code: `SYS.0${idx + 1}`,
                label: st.label.toUpperCase(),
                val: st.val,
              })),
        }),
        createSection("projects", {
          headingFirst: "ACTIVE",
          headingSecond: "MODULES",
          variant: "hud-modules",
          columns: 3,
          items: JSON.parse(JSON.stringify(r.projects)),
        }),
        createSection("technologies", {
          headingFirst: "COMPUTE",
          headingSecond: "STACK",
          columns: 6,
          items: JSON.parse(JSON.stringify(r.technologies)),
        }),
        createSection("experience", {
          headingFirst: "MISSION",
          headingSecond: "HISTORY",
          variant: "git-log",
          items: JSON.parse(JSON.stringify(r.experience)),
        }),
        createSection("contact", { headingFirst: "OPEN", headingSecond: "UPLINK", variant: "terminal-prompt", ...contactOverrides }),
      ];
    }

    if (arch === "gallery-deck") {
      state.theme.shell = "standard";
      return [
        createSection("pill-nav", { initial: mono, avatar: portrait, brand: `${firstName.toLowerCase()}.studio` }),
        createSection("deck-hero", {
          initial: mono,
          portrait,
          status: availability,
          dimLine: roleKey === "engineer" ? "Thoughtful" : "Modern",
          boldLine: roleKey === "engineer" ? "software craft" : "visual renaissance",
          intro: `Hello, I'm ${firstName} — ${r.shortBio}`,
          cards: [
            { tag: r.projects[0]?.tags?.[0] || "Featured", title: (r.projects[0]?.title || "project one").toLowerCase(), image: r.projects[0]?.image || "" },
            { tag: r.projects[1]?.tags?.[0] || "Campaign", title: (r.projects[1]?.title || "project two").toLowerCase(), image: r.projects[1]?.image || "" },
            { tag: r.projects[2]?.tags?.[0] || "Studio", title: (r.projects[2]?.title || "project three").toLowerCase(), image: r.projects[2]?.image || "" },
          ],
        }),
        createSection("projects", { headingFirst: "Latest", headingSecond: "projects.", variant: "cards", columns: 2, items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("services", {
          tools: (r.technologies || []).slice(0, 6).map((t) => t.glyph),
        }),
        createSection("experience", { headingFirst: "Career", headingSecond: "roadmap.", variant: "roadmap", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("faq-split", { ctaInitial: mono }),
        createSection("statement-footer", {
          email,
          location: `Based in ${location}`,
          wordmark: firstName.toUpperCase(),
        }),
      ];
    }

    if (arch === "retro-os") {
      state.theme.shell = "standard";
      return [
        createSection("os-desktop", {
          osName: `${firstName.toUpperCase()}_OS v2.6`,
          portrait,
          readmeTitle: `Hello, I'm ${fullName}.`,
          readmeBody: r.shortBio,
          readmeTag: `STATUS: ${availability.toUpperCase()}`,
          folders: (r.projects || []).map((p, idx) => ({
            name: `0${idx + 1}_${p.title.toLowerCase().replace(/\s+/g, "_")}/`,
            meta: (p.tags || []).join(" • "),
          })),
          toolkit: (r.technologies || []).slice(0, 6).map((t) => t.name),
          contactEmail: email,
        }),
        createSection("projects", { headingFirst: "App", headingSecond: "Inspector", variant: "accordion", openIdx: 0, items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("experience", { headingFirst: "Changelog &", headingSecond: "Git History", variant: "git-log", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("contact", { headingFirst: "Send", headingSecond: "Postcard", variant: "postcard", ...contactOverrides }),
      ];
    }

    if (arch === "broadsheet") {
      state.theme.shell = "standard";
      return [
        createSection("broadsheet-hero", {
          location: location.toUpperCase(),
          portrait,
          masthead: `The ${fullName} Review`,
          tagline: r.quote.replace(/[“”]/g, ""),
          leadHead: persona?.headline || "Designing Quiet Software in an Age of Noise",
          leadBody: `${r.bio1} ${r.bio2}`,
        }),
        createSection("index-table", { headingFirst: "Published", headingSecond: "Works & Archive", items: JSON.parse(JSON.stringify(r.indexRows)) }),
        createSection("projects", { headingFirst: "Featured", headingSecond: "Dossiers", variant: "accordion", openIdx: 0, items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("experience", { headingFirst: "Curriculum", headingSecond: "Vitae", variant: "ledger", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("contact", { headingFirst: "Classifieds &", headingSecond: "Inquiries", variant: "classifieds", ...contactOverrides }),
      ];
    }

    if (arch === "liquid-glass") {
      state.theme.shell = "standard";
      return [
        createSection("pill-nav", { initial: mono, avatar: portrait, brand: fullName.toLowerCase().replace(/\s+/g, ".") }),
        createSection("bento", {
          initial: mono,
          portrait,
          name: fullName,
          role: r.subtitle,
          bio: r.shortBio,
          location,
          availability,
          stats: JSON.parse(JSON.stringify(r.stats)),
          featuredTitle: r.projects[0].title,
          featuredDesc: r.projects[0].desc,
          featuredImage: r.projects[0].image || "",
        }),
        createSection("projects", { headingFirst: "Selected", headingSecond: "Spatial Builds", variant: "bento-projects", items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("services", { tools: (r.technologies || []).slice(0, 6).map((t) => t.glyph) }),
        createSection("experience", { headingFirst: "Experience", headingSecond: "Roadmap", variant: "roadmap", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("contact", { headingFirst: "Get in", headingSecond: "Touch", variant: "bento-cta", ...contactOverrides }),
      ];
    }

    if (arch === "bento") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono }),
        createSection("bento", {
          initial: mono,
          portrait,
          name: fullName,
          role: r.subtitle,
          bio: r.shortBio,
          location,
          availability,
          stats: JSON.parse(JSON.stringify(r.stats)),
          featuredTitle: r.projects[0].title,
          featuredDesc: r.projects[0].desc,
          featuredImage: r.projects[0].image || "",
        }),
        createSection("projects", { headingFirst: "Selected", headingSecond: "Case Studies", variant: "spotlight", items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("experience", { variant: "timeline", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("contact", { variant: "bento-cta", ...contactOverrides }),
      ];
    }

    if (arch === "sidebar") {
      state.theme.shell = "sidebar";
      return [
        createSection("about", {
          photo: portrait,
          pullQuote: r.aboutQuote,
          bio1: r.bio1,
          bio2: r.bio2,
          showLearnMore: false,
          stories: JSON.parse(JSON.stringify(r.stories)),
        }),
        createSection("experience", { variant: "timeline", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("projects", { variant: "cards", columns: 2, items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("technologies", { columns: 4, items: JSON.parse(JSON.stringify(r.technologies)) }),
        createSection("contact", { variant: "split-form", ...contactOverrides }),
      ];
    }

    if (arch === "dual-split") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono }),
        createSection("dual-hero", {
          initial: mono,
          portrait,
          leftTag: r.dualLeft.tag,
          leftTitle: r.dualLeft.title,
          leftDesc: r.dualLeft.desc,
          rightTag: r.dualRight.tag,
          rightTitle: r.dualRight.title,
          rightDesc: r.dualRight.desc,
        }),
        createSection("projects", { headingFirst: "CRAFTED", headingSecond: "WORK", variant: "bento-projects", items: JSON.parse(JSON.stringify(r.projects)) }),
        createSection("experience", { headingFirst: "CAREER", headingSecond: "TRACK", variant: "roadmap", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("skills", { columns: 3, items: [...r.skills] }),
        createSection("contact", { variant: "bento-cta", ...contactOverrides }),
      ];
    }

    if (arch === "swiss-index") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono }),
        createSection("hero", {
          layout: "split",
          portrait,
          firstName: firstName.toUpperCase(),
          lastName: lastName.toUpperCase(),
          subtitle: r.subtitle,
          identities: [...r.identities],
          quote: r.quote,
          showSocials: false,
        }),
        createSection("index-table", { items: JSON.parse(JSON.stringify(r.indexRows)) }),
        createSection("experience", { variant: "ledger", items: JSON.parse(JSON.stringify(r.experience)) }),
        createSection("skills", { columns: 3, items: [...r.skills] }),
        createSection("contact", { variant: "big-email", ...contactOverrides }),
      ];
    }

    if (arch === "masonry") {
      state.theme.shell = "standard";
      return [
        createSection("navbar", { monogram: mono }),
        createSection("hero", {
          layout: "split",
          portrait,
          firstName: firstName.toUpperCase(),
          lastName: lastName.toUpperCase(),
          subtitle: r.subtitle,
          identities: [...r.identities],
          quote: r.quote,
        }),
        createSection("masonry", { items: JSON.parse(JSON.stringify(r.masonry)) }),
        createSection("about", {
          photo: portrait,
          pullQuote: r.aboutQuote,
          bio1: r.bio1,
          bio2: r.bio2,
          stories: JSON.parse(JSON.stringify(r.stories)),
        }),
        createSection("contact", { variant: "big-email", ...contactOverrides }),
      ];
    }

    // Default: 'editorial' (Noir Editorial centered portrait + typewriter + full stacked sections)
    state.theme.shell = "standard";
    return [
      createSection("navbar", { monogram: mono }),
      createSection("hero", {
        layout: "centered",
        portrait,
        firstName: firstName.toUpperCase(),
        lastName: lastName.toUpperCase(),
        subtitle: r.subtitle,
        identities: [...r.identities],
        quote: r.quote,
      }),
      createSection("about", {
        photo: portrait,
        pullQuote: r.aboutQuote,
        bio1: r.bio1,
        bio2: r.bio2,
        stories: JSON.parse(JSON.stringify(r.stories)),
      }),
      createSection("skills", { columns: 3, items: [...r.skills] }),
      createSection("technologies", { columns: 6, items: JSON.parse(JSON.stringify(r.technologies)) }),
      createSection("projects", { columns: 3, items: JSON.parse(JSON.stringify(r.projects)) }),
      createSection("certifications", { items: JSON.parse(JSON.stringify(r.certs)) }),
      createSection("contact", { ...contactOverrides }),
    ];
  }

  /* ==========================================================================
     4. 15 GENUINELY DISTINCT READY-MADE TEMPLATES (HYDRATED FROM CATALOG)
     ========================================================================== */

  const TEMPLATES = (window.PORTFORYOW_CATALOG || []).map((entry) => ({
    id: entry.id,
    name: entry.name,
    category: entry.studioCategory,
    arch: entry.arch,
    badge: entry.styleBadge,
    subtitle: `${entry.persona.firstName} ${entry.persona.lastName} · ${entry.persona.roleTitle} (${entry.persona.location}) — ${entry.inspiredBy}`,
    paletteKey: entry.paletteKey,
    font: entry.font,
    headingFont: entry.headingFont,
    bodyFont: entry.bodyFont,
    surface: entry.surface,
    headingStyle: entry.headingStyle,
    radius: entry.radius,
    person: [entry.persona.firstName, entry.persona.lastName, entry.persona.roleKey],
    persona: entry.persona,
  }));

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
    richTextMap: {},
    inlineTextMap: {},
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
      "terminal-hero": "Shell",
      "brutal-hero": "Zine",
      "zen-hero": "Monograph",
      "polaroid-board": "Desk",
      "cyber-hero": "HUD",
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
                    <span class="deck-cta-av">${d.portrait ? `<img src="${d.portrait}" alt="${escapeHtml(d.initial || "R")}" />` : escapeHtml(d.initial || "R")}</span>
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
                  <span style="display:block;font-size:0.7rem;color:#888;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px" ${ce} data-bind="emailLabel">${escapeHtml(d.emailLabel || "Email")}</span>
                  <span class="sf-email" ${ce} data-bind="email">${escapeHtml(d.email)}</span>
                </div>
                <div style="font-size:0.82rem;color:#999" ${ce} data-bind="location">${escapeHtml(d.location)}</div>
                <div class="pf-socials-row">
                  ${(d.socials || ["IG", "YT", "X", "IN"]).map((s, i) => `<span class="pf-social-circle" style="background:#181818;color:#fff;border-color:rgba(255,255,255,.2)" ${ce} data-list="socials" data-idx="${i}">${escapeHtml(s)}</span>`).join("")}
                </div>
              </div>
              <div class="sf-wordmark" ${ce} data-bind="wordmark">${escapeHtml(d.wordmark)}</div>
            </div>
          </footer>
        `;

      case "terminal-hero": {
        const cmds = d.commands || [];
        const activeIdx = Math.max(0, Math.min(Number(d.activeCmd) || 0, Math.max(0, cmds.length - 1)));
        const activeCmd = cmds[activeIdx] || { cmd: "whoami", label: "$ whoami", output: [] };
        return `
          <section class="pf-terminal-section" id="${sec.id}">
            <div class="term-grid">
              <div class="term-shell-win">
                <div class="term-topbar">
                  <span class="term-dots"><i></i><i></i><i></i></span>
                  <span class="term-host" ${ce} data-bind="host">${escapeHtml(d.host)}</span>
                  <span class="term-uptime" ${ce} data-bind="uptime">${escapeHtml(d.uptime)}</span>
                </div>
                <div class="term-tabs" role="tablist">
                  ${cmds
                    .map(
                      (c, i) => `
                    <button type="button" class="term-tab ${i === activeIdx ? "active" : ""}" data-action="switch-terminal-cmd" data-idx="${i}" ${ce} data-nested="commands" data-idx="${i}" data-field="label">
                      ${escapeHtml(c.label || `$ ${c.cmd}`)}
                    </button>
                  `
                    )
                    .join("")}
                </div>
                <div class="term-body">
                  <div class="term-prompt-line">
                    <span class="term-prompt-host">${escapeHtml(d.host)}:~$</span>
                    <span class="term-prompt-cmd" ${ce} data-nested="commands" data-idx="${activeIdx}" data-field="cmd">${escapeHtml(activeCmd.cmd)}</span>
                    <span class="term-cursor"></span>
                  </div>
                  <div class="term-output">
                    ${(activeCmd.output || [])
                      .map((line, li) => `<div class="term-line" ${ce} data-nested-list="commands" data-idx="${activeIdx}" data-field="output" data-sub-idx="${li}">${escapeHtml(line)}</div>`)
                      .join("")}
                  </div>
                </div>
              </div>
              <aside class="term-portrait-card">
                <div class="term-avatar-frame">
                  ${
                    d.portrait
                      ? `<img src="${d.portrait}" alt="${escapeHtml(d.name)}" />`
                      : `<span class="term-avatar-init">${escapeHtml((d.name || "D").charAt(0))}</span>`
                  }
                  <button type="button" class="pf-upload-overlay" data-upload="terminal-portrait">📷 Photo</button>
                </div>
                <span class="term-id-tag" ${ce} data-bind="uidTag">${escapeHtml(d.uidTag || "UID // 1000")}</span>
                <h1 class="term-name" ${ce} data-bind="name">${escapeHtml(d.name)}</h1>
                <p class="term-role" ${ce} data-bind="role">${escapeHtml(d.role)}</p>
                <div class="term-meta-rows">
                  <div><span ${ce} data-bind="locLabel">${escapeHtml(d.locLabel || "LOC")}</span><strong ${ce} data-bind="location">${escapeHtml(d.location)}</strong></div>
                  <div><span ${ce} data-bind="stsLabel">${escapeHtml(d.stsLabel || "STS")}</span><strong ${ce} data-bind="availability">${escapeHtml(d.availability)}</strong></div>
                </div>
              </aside>
            </div>
          </section>
        `;
      }

      case "brutal-hero":
        return `
          <section class="pf-brutal-section" id="${sec.id}">
            <div class="brutal-ticker">
              ${(d.stickers || [])
                .map((st, i) => `<span class="brutal-sticker" ${ce} data-list="stickers" data-idx="${i}">${escapeHtml(st)}</span>`)
                .join("")}
            </div>
            <div class="brutal-top-grid">
              <div class="brutal-poster-head">
                <span class="brutal-badge-row">
                  <strong ${ce} data-bind="name">${escapeHtml(d.name)}</strong>
                  <span ${ce} data-bind="role">${escapeHtml(d.role)}</span>
                </span>
                <h1 class="brutal-headline" ${ce} data-bind="headline">${escapeHtml(d.headline)}</h1>
                <p class="brutal-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                <a href="#pf-contact" class="brutal-cta-btn" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "START A PROJECT →")}</a>
              </div>
              <div class="brutal-portrait-card">
                <div class="brutal-photo-wrap">
                  ${
                    d.portrait
                      ? `<img src="${d.portrait}" alt="${escapeHtml(d.name)}" />`
                      : `<span class="brutal-photo-init">${escapeHtml((d.name || "M").charAt(0))}</span>`
                  }
                  <button type="button" class="pf-upload-overlay" data-upload="brutal-portrait">📷 Photo</button>
                </div>
                <div class="brutal-photo-foot">
                  <span ${ce} data-bind="location">${escapeHtml(d.location)}</span>
                  <span ${ce} data-bind="issueLabel">${escapeHtml(d.issueLabel || "ISSUE 2026")}</span>
                </div>
              </div>
            </div>
            <div class="brutal-cards-row">
              ${(d.cards || [])
                .map(
                  (c, i) => `
                <article class="brutal-zine-card bz-${i}">
                  <div class="bz-top">
                    <span class="bz-num" ${ce} data-nested="cards" data-idx="${i}" data-field="num">${escapeHtml(c.num)}</span>
                    <span class="bz-tag" ${ce} data-nested="cards" data-idx="${i}" data-field="tag">${escapeHtml(c.tag)}</span>
                  </div>
                  <h3 ${ce} data-nested="cards" data-idx="${i}" data-field="title">${escapeHtml(c.title)}</h3>
                  <p ${ce} data-nested="cards" data-idx="${i}" data-field="desc">${escapeHtml(c.desc)}</p>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;

      case "zen-hero":
        return `
          <section class="pf-zen-section" id="${sec.id}">
            <div class="zen-layout">
              <div class="zen-marginalia" aria-hidden="true">
                <span class="zen-vertical-text" ${ce} data-bind="vertical">${escapeHtml(d.vertical)}</span>
                <span class="zen-hanko" ${ce} data-bind="stamp">${escapeHtml(d.stamp)}</span>
              </div>
              <div class="zen-main">
                <div class="zen-top-split">
                  <div class="zen-hero-lead">
                    <span class="zen-kicker" ${ce} data-bind="kicker">${escapeHtml(d.kicker)}</span>
                    <h1 class="zen-headline" ${ce} data-bind="headline">${escapeHtml(d.headline)}</h1>
                    <p class="zen-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                    <div class="zen-author-line">
                      <strong ${ce} data-bind="name">${escapeHtml(d.name)}</strong>
                      <a href="#pf-contact" class="zen-link" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "Correspondence →")}</a>
                    </div>
                  </div>
                  <div class="zen-portrait-frame">
                    ${
                      d.portrait
                        ? `<img src="${d.portrait}" alt="${escapeHtml(d.name)}" />`
                        : `<div class="pf-photo-placeholder"><span class="big-init">${escapeHtml((d.name || "H").charAt(0))}</span><span>Portrait</span></div>`
                    }
                    <button type="button" class="pf-upload-overlay" data-upload="zen-portrait">📷 Photo</button>
                  </div>
                </div>
                <div class="zen-studies-grid">
                  ${(d.studies || [])
                    .map(
                      (st, i) => `
                    <article class="zen-study-card">
                      <div class="zen-study-img">
                        ${st.image ? `<img src="${st.image}" alt="${escapeHtml(st.title)}" />` : `<span class="zen-study-num">${escapeHtml(st.num)}</span>`}
                        <button type="button" class="pf-upload-overlay" data-upload="zen-study" data-idx="${i}">📷 Photo</button>
                      </div>
                      <div class="zen-study-meta">
                        <span class="zen-roman" ${ce} data-nested="studies" data-idx="${i}" data-field="num">${escapeHtml(st.num)}</span>
                        <div>
                          <strong ${ce} data-nested="studies" data-idx="${i}" data-field="title">${escapeHtml(st.title)}</strong>
                          <small ${ce} data-nested="studies" data-idx="${i}" data-field="meta">${escapeHtml(st.meta)}</small>
                        </div>
                      </div>
                    </article>
                  `
                    )
                    .join("")}
                </div>
              </div>
            </div>
          </section>
        `;

      case "polaroid-board":
        return `
          <section class="pf-polaroid-section" id="${sec.id}">
            <div class="pol-desk-header">
              <div class="pol-desk-note">
                <span class="pol-kicker" ${ce} data-bind="kicker">${escapeHtml(d.kicker)}</span>
                <h1 class="pol-headline" ${ce} data-bind="headline">${escapeHtml(d.headline)}</h1>
                <p class="pol-note-copy" ${ce} data-bind="note">${escapeHtml(d.note)}</p>
              </div>
              <div class="pol-author-card">
                <div class="pol-tape"></div>
                <div class="pol-author-photo">
                  ${
                    d.portrait
                      ? `<img src="${d.portrait}" alt="${escapeHtml(d.name)}" />`
                      : `<span class="pol-init">${escapeHtml((d.name || "C").charAt(0))}</span>`
                  }
                  <button type="button" class="pf-upload-overlay" data-upload="polaroid-portrait">📷 Photo</button>
                </div>
                <span class="pol-handwriting" ${ce} data-bind="name">${escapeHtml(d.name)}</span>
              </div>
            </div>
            <div class="pol-prints-grid">
              ${(d.polaroids || [])
                .map(
                  (p, i) => `
                <figure class="pol-print-card" style="--pol-tilt:${escapeHtml(p.tilt || "0deg")}">
                  <span class="pol-tape"></span>
                  <div class="pol-print-img">
                    ${
                      p.image
                        ? `<img src="${p.image}" alt="${escapeHtml(p.caption)}" />`
                        : `<span class="pol-placeholder">${escapeHtml(p.tag || "FILM")}</span>`
                    }
                    <button type="button" class="pf-upload-overlay" data-upload="polaroid-shot" data-idx="${i}">📷 Photo</button>
                  </div>
                  <figcaption class="pol-print-cap">
                    <span class="pol-handwriting" ${ce} data-nested="polaroids" data-idx="${i}" data-field="caption">${escapeHtml(p.caption)}</span>
                    <small ${ce} data-nested="polaroids" data-idx="${i}" data-field="tag">${escapeHtml(p.tag)}</small>
                  </figcaption>
                </figure>
              `
                )
                .join("")}
            </div>
          </section>
        `;

      case "cyber-hero":
        return `
          <section class="pf-cyber-section" id="${sec.id}">
            <div class="cyber-hud-bar">
              <span ${ce} data-bind="coords">${escapeHtml(d.coords)}</span>
              <span class="cyber-live-badge"><i class="pf-avail-dot"></i><span ${ce} data-bind="status">${escapeHtml(d.status)}</span></span>
              <span ${ce} data-bind="build">${escapeHtml(d.build)}</span>
            </div>
            <div class="cyber-main-grid">
              <div class="cyber-copy-col">
                <span class="cyber-role-tag" ${ce} data-bind="role">${escapeHtml(d.role)}</span>
                <h1 class="cyber-headline" ${ce} data-bind="headline">${escapeHtml(d.headline)}</h1>
                <p class="cyber-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                <div class="cyber-metrics-grid">
                  ${(d.metrics || [])
                    .map(
                      (m, i) => `
                    <div class="cyber-metric-card">
                      <span class="cm-code" ${ce} data-nested="metrics" data-idx="${i}" data-field="code">${escapeHtml(m.code)}</span>
                      <strong class="cm-val" ${ce} data-nested="metrics" data-idx="${i}" data-field="val">${escapeHtml(m.val)}</strong>
                      <small class="cm-label" ${ce} data-nested="metrics" data-idx="${i}" data-field="label">${escapeHtml(m.label)}</small>
                    </div>
                  `
                    )
                    .join("")}
                </div>
              </div>
              <aside class="cyber-dossier-card">
                <div class="cyber-dossier-top">
                  <span ${ce} data-bind="dossierLabel">${escapeHtml(d.dossierLabel || "OPERATOR // PROFILE")}</span>
                  <span ${ce} data-bind="dossierId">${escapeHtml(d.dossierId || "ID:042")}</span>
                </div>
                <div class="cyber-portrait-box">
                  ${
                    d.portrait
                      ? `<img src="${d.portrait}" alt="${escapeHtml(d.name)}" />`
                      : `<span class="cyber-init">${escapeHtml((d.name || "T").charAt(0))}</span>`
                  }
                  <button type="button" class="pf-upload-overlay" data-upload="cyber-portrait">📷 Photo</button>
                </div>
                <div class="cyber-dossier-foot">
                  <strong ${ce} data-bind="name">${escapeHtml(d.name)}</strong>
                  <a href="#pf-contact" class="cyber-uplink-btn" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "OPEN UPLINK ↗")}</a>
                </div>
              </aside>
            </div>
          </section>
        `;

      case "os-desktop":
        return `
          <section class="pf-os-section" id="${sec.id}">
            <div class="os-menubar">
              <div class="os-menu-items">
                <span>❖</span>
                <span ${ce} data-bind="osName">${escapeHtml(d.osName)}</span>
                <span ${ce} data-bind="menu1">${escapeHtml(d.menu1 || "File")}</span><span ${ce} data-bind="menu2">${escapeHtml(d.menu2 || "Work")}</span><span ${ce} data-bind="menu3">${escapeHtml(d.menu3 || "Contact")}</span>
              </div>
              <span ${ce} data-bind="clock">${escapeHtml(d.clock)}</span>
            </div>
            <div class="os-desktop-grid">
              <article class="os-window">
                <div class="os-win-bar">
                  <span class="os-dots"><i></i><i></i><i></i></span>
                  <span ${ce} data-bind="win1Title">${escapeHtml(d.win1Title || "README.txt")}</span>
                  <span>—</span>
                </div>
                <div class="os-win-body">
                  <div class="os-readme-head">
                    ${
                      d.portrait
                        ? `<div class="os-avatar-chip"><img src="${d.portrait}" alt="${escapeHtml(d.readmeTitle)}" /><button type="button" class="pf-upload-overlay" data-upload="os-portrait">📷</button></div>`
                        : ""
                    }
                    <h2 ${ce} data-bind="readmeTitle">${escapeHtml(d.readmeTitle)}</h2>
                  </div>
                  <p ${ce} data-bind="readmeBody">${escapeHtml(d.readmeBody)}</p>
                  <span class="pf-tech-chip" ${ce} data-bind="readmeTag">${escapeHtml(d.readmeTag)}</span>
                </div>
              </article>

              <article class="os-window">
                <div class="os-win-bar">
                  <span class="os-dots"><i></i><i></i><i></i></span>
                  <span ${ce} data-bind="win2Title">${escapeHtml(d.win2Title || "SELECTED_WORK/")}</span>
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
                  <span ${ce} data-bind="win3Title">${escapeHtml(d.win3Title || "TOOLKIT.cfg")}</span>
                  <span ${ce} data-bind="win3Status">${escapeHtml(d.win3Status || "OK")}</span>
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
                  <span ${ce} data-bind="win4Title">${escapeHtml(d.win4Title || "CONTACT.app")}</span>
                  <span>↗</span>
                </div>
                <div class="os-win-body">
                  <p style="margin-bottom:10px" ${ce} data-bind="contactLabel">${escapeHtml(d.contactLabel || "Direct dispatch:")}</p>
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
                ${
                  d.portrait
                    ? `<figure class="bs-portrait-plate"><img src="${d.portrait}" alt="${escapeHtml(d.masthead)}" /><button type="button" class="pf-upload-overlay" data-upload="broadsheet-portrait">📷 Photo</button></figure>`
                    : ""
                }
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

      case "blank-navbar": {
        const navLinks = Array.isArray(d.navItems) ? d.navItems : [];
        return `
          <header class="pf-blank-nav">
            <div class="pf-blank-nav-inner">
              <strong class="pf-blank-brand" ${ce} data-bind="brand">${escapeHtml(d.brand || "Your Brand")}</strong>
              <nav class="pf-nav-links">
                ${navLinks.map((l, idx) => `<a href="${escapeHtml(l.href || "#top")}" ${ce} data-nested="navItems" data-idx="${idx}" data-field="label">${escapeHtml(l.label)}</a>`).join("")}
              </nav>
              ${d.showCta ? `<a class="pf-blank-cta" href="#pf-contact" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "Get in Touch")}</a>` : ""}
            </div>
          </header>
        `;
      }

      case "blank-hero":
      case "blank-full":
      case "blank-half":
      case "blank-third": {
        const heightClass = `bh-${escapeHtml(d.minHeight || "medium")}`;
        const alignClass = `ba-${escapeHtml(d.align || "left")}`;
        const blocks = Array.isArray(d.blocks) ? d.blocks : [];
        return `
          <section class="pf-container pf-blank-sec ${heightClass} ${alignClass} ${d.showBorder ? "has-frame" : ""}" id="${sec.id}">
            <div class="pf-blank-box">
              <span class="pf-blank-kicker" ${ce} data-bind="label">${escapeHtml(d.label || "BLANK SECTION")}</span>
              <h2 class="pf-blank-title" ${ce} data-bind="title">${escapeHtml(d.title || "Section Title")}</h2>
              <p class="pf-blank-sub" ${ce} data-bind="subtitle">${escapeHtml(d.subtitle || "")}</p>
              ${
                blocks.length
                  ? `<div class="pf-blank-blocks">
                      ${blocks
                        .map((blk, i) => {
                          const rmBtn = `<button type="button" class="pf-blk-rm" data-action="rm-blank-block" data-idx="${i}" title="Remove block">✕</button>`;
                          if (blk.kind === "heading") {
                            return `<div class="pf-blk-item">${rmBtn}<h3 class="pf-blk-h" ${ce} data-nested="blocks" data-idx="${i}" data-field="text">${escapeHtml(blk.text)}</h3></div>`;
                          }
                          if (blk.kind === "button") {
                            return `<div class="pf-blk-item">${rmBtn}<a href="#pf-contact" class="pf-cta-pill" ${ce} data-nested="blocks" data-idx="${i}" data-field="text">${escapeHtml(blk.text)}</a></div>`;
                          }
                          if (blk.kind === "photo") {
                            return `<div class="pf-blk-item pf-blk-photo-wrap">${rmBtn}<div class="pf-blk-photo">${blk.image ? `<img src="${blk.image}" alt="${escapeHtml(blk.caption || "Photo")}" />` : `<span>Upload photo</span>`}<button type="button" class="pf-upload-overlay" data-upload="blank-block-photo" data-idx="${i}">📷 Photo</button></div></div>`;
                          }
                          if (blk.kind === "card") {
                            return `<div class="pf-blk-item pf-blk-card pf-card-surface">${rmBtn}<strong ${ce} data-nested="blocks" data-idx="${i}" data-field="title">${escapeHtml(blk.title)}</strong><p ${ce} data-nested="blocks" data-idx="${i}" data-field="text">${escapeHtml(blk.text)}</p></div>`;
                          }
                          return `<div class="pf-blk-item">${rmBtn}<p class="pf-blk-p" ${ce} data-nested="blocks" data-idx="${i}" data-field="text">${escapeHtml(blk.text)}</p></div>`;
                        })
                        .join("")}
                    </div>`
                  : ""
              }
              <div class="pf-blank-adder">
                <span>Add block:</span>
                <button type="button" data-action="add-blank-block" data-kind="heading">+ Heading</button>
                <button type="button" data-action="add-blank-block" data-kind="text">+ Text</button>
                <button type="button" data-action="add-blank-block" data-kind="photo">+ Photo</button>
                <button type="button" data-action="add-blank-block" data-kind="button">+ Button</button>
                <button type="button" data-action="add-blank-block" data-kind="card">+ Card</button>
              </div>
            </div>
          </section>
        `;
      }

      case "blank-divider": {
        const h = Number(d.height) || 48;
        const st = d.style || "line";
        return `
          <div class="pf-blank-divider style-${escapeHtml(st)}" style="min-height:${h}px" id="${sec.id}">
            ${st !== "spacer" ? `<span class="pf-div-rule"></span>` : ""}
            ${d.label ? `<span class="pf-div-label" ${ce} data-bind="label">${escapeHtml(d.label)}</span>` : ""}
            ${st !== "spacer" && d.label ? `<span class="pf-div-rule"></span>` : ""}
          </div>
        `;
      }

      case "blank-footer": {
        const links = Array.isArray(d.links) ? d.links : [];
        return `
          <footer class="pf-blank-footer" id="pf-contact">
            <div class="pf-blank-footer-inner">
              <div>
                <strong class="pf-bf-brand" ${ce} data-bind="brand">${escapeHtml(d.brand || "Your Name")}</strong>
                <span class="pf-bf-copy" ${ce} data-bind="copy">${escapeHtml(d.copy || "© 2026 All rights reserved.")}</span>
              </div>
              <div class="pf-bf-links">
                ${links.map((l, idx) => `<a href="${escapeHtml(l.href || "#top")}" ${ce} data-nested="links" data-idx="${idx}" data-field="label">${escapeHtml(l.label)}</a>`).join("")}
                ${d.email ? `<button type="button" class="pf-copy-btn" data-action="copy-email" ${ce} data-bind="email">${escapeHtml(d.email)}</button>` : ""}
              </div>
            </div>
          </footer>
        `;
      }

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
            <span class="tw-prefix" ${ce} data-bind="twPrefix">${escapeHtml(d.twPrefix || "A")}</span>
            <span class="tw-word" data-tw-words="${escapeHtml((d.identities || ["Creator"]).join("|"))}">${escapeHtml((d.identities && d.identities[0]) || "Creator")}</span>
            <span class="tw-cursor"></span>
          </div>
        `;
        const socialsHtml = d.showSocials
          ? `<div class="pf-find-divider" ${ce} data-bind="socialsLabel">${escapeHtml(d.socialsLabel || "FIND ME ON")}</div>
             <div class="pf-socials-row">${(d.socials || ["FB", "IN", "IG", "GH"]).map((s, i) => `<span class="pf-social-circle" ${ce} data-list="socials" data-idx="${i}">${escapeHtml(s)}</span>`).join("")}</div>`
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
                  <a href="#pf-contact" class="pf-cta-pill" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "Let's Collaborate →")}</a>
                </div>
              </div>

              <!-- Status & Location Tile -->
              <div class="bento-tile bento-status-tile pf-card-surface">
                <span class="bento-kicker" ${ce} data-bind="locationKicker">${escapeHtml(d.locationKicker || "Currently Based In")}</span>
                <div>
                  <strong style="display:block;font-size:1.1rem;margin-bottom:8px" ${ce} data-bind="location">${escapeHtml(d.location)}</strong>
                  <span style="font-size:0.8rem;font-weight:600"><i class="pf-avail-dot"></i><span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                </div>
              </div>

              <!-- Highlight Metrics Tile -->
              <div class="bento-tile bento-stats-tile pf-card-surface">
                <span class="bento-kicker" ${ce} data-bind="statsKicker">${escapeHtml(d.statsKicker || "By The Numbers")}</span>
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
                  <span class="bento-kicker" ${ce} data-bind="linksKicker">${escapeHtml(d.linksKicker || "Find Me Elsewhere")}</span>
                  <h3 style="margin:0;font-family:var(--pf-font-heading);font-size:1.35rem;line-height:1.15" ${ce} data-bind="linksHeading">${escapeHtml(d.linksHeading || "Let's build something memorable together.")}</h3>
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

      case "experience": {
        const variant = d.variant || "timeline";
        const headingHtml = `
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
            <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
          </h2>
        `;

        if (variant === "git-log") {
          const hashes = ["a8f9b2c", "e41d70f", "9c3a51e", "7b2e04a", "4d8f19c"];
          return `
            <section class="pf-container" id="${sec.id}">
              ${headingHtml}
              <div class="pf-git-log">
                <div class="git-cmd-bar"><span>$ git log --graph --decorate --stat career/main</span><span>BRANCH: main</span></div>
                ${(d.items || [])
                  .map(
                    (item, i) => `
                  <article class="git-commit-row">
                    <div class="git-rail" aria-hidden="true">
                      <span class="git-dot"></span>
                      <span class="git-line"></span>
                    </div>
                    <div class="git-commit-card">
                      <div class="git-meta-line">
                        <span class="git-hash">commit ${hashes[i % hashes.length]}</span>
                        ${i === 0 ? `<span class="git-branch-pill">HEAD -&gt; main</span>` : ""}
                        <span class="git-date" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</span>
                      </div>
                      <h3 class="git-msg"><span class="git-feat">feat(role):</span> <span ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</span> <em class="git-at">@</em> <span ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</span></h3>
                      <p class="git-body" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                      <div class="git-tags">
                        ${(item.tags || []).map((t, ti) => `<span class="git-tag" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                      </div>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </section>
          `;
        }

        if (variant === "roadmap") {
          return `
            <section class="pf-container" id="${sec.id}">
              ${headingHtml}
              <div class="pf-roadmap-track">
                ${(d.items || [])
                  .map(
                    (item, i) => `
                  <article class="roadmap-node pf-card-surface">
                    <div class="rm-pin-row">
                      <span class="rm-dot">0${i + 1}</span>
                      <span class="rm-period" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</span>
                    </div>
                    <h3 class="rm-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</h3>
                    <p class="rm-org" ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</p>
                    <p class="rm-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                    <div class="pf-tech-chips">
                      ${(item.tags || []).map((t, ti) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </section>
          `;
        }

        if (variant === "ledger") {
          return `
            <section class="pf-container" id="${sec.id}">
              ${headingHtml}
              <div class="pf-exp-ledger">
                ${(d.items || [])
                  .map(
                    (item, i) => `
                  <article class="ledger-entry">
                    <div class="ledger-date" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</div>
                    <div class="ledger-title-col">
                      <h3 ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</h3>
                      <span ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</span>
                    </div>
                    <div class="ledger-desc-col">
                      <p ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                      <small>${(item.tags || []).map((t, ti) => `<span ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join(" · ")}</small>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </section>
          `;
        }

        if (variant === "stickers") {
          return `
            <section class="pf-container" id="${sec.id}">
              ${headingHtml}
              <div class="pf-exp-stickers">
                ${(d.items || [])
                  .map(
                    (item, i) => `
                  <article class="exp-sticker-card sc-${i % 3}">
                    <span class="exp-sticker-pin" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</span>
                    <h3 ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</h3>
                    <strong class="exp-sticker-org" ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</strong>
                    <p ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                    <div class="pf-tech-chips">
                      ${(item.tags || []).map((t, ti) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </section>
          `;
        }

        return `
          <section class="pf-container" id="${sec.id}">
            ${headingHtml}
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
                      ${(item.tags || []).map((t, ti) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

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
              <span ${ce} data-bind="colYear">${escapeHtml(d.colYear || "Year")}</span><span ${ce} data-bind="colProject">${escapeHtml(d.colProject || "Project")}</span><span class="idx-cat" ${ce} data-bind="colCat">${escapeHtml(d.colCat || "Category")}</span><span class="idx-stack" ${ce} data-bind="colStack">${escapeHtml(d.colStack || "Stack")}</span><span style="text-align:right" ${ce} data-bind="colLink">${escapeHtml(d.colLink || "Link")}</span>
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
                ? `<div class="pf-learn-more-wrap"><button type="button" class="pf-learn-btn" data-action="toggle-learn-more" ${ce} data-bind="${d.expanded ? "showLessText" : "learnMoreText"}">${escapeHtml(d.expanded ? d.showLessText || "SHOW LESS ▲" : d.learnMoreText || "LEARN MORE ▼")}</button></div>${storiesHtml}`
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

      case "projects": {
        const variant = d.variant || "cards";
        const headingHtml = `
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
            <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
          </h2>
        `;

        if (variant === "spotlight") {
          return `
            <section class="pf-container" id="${sec.id}">
              ${headingHtml}
              <div class="pf-proj-spotlights">
                ${(d.items || [])
                  .map(
                    (proj, i) => `
                  <article class="proj-spotlight-row ${i % 2 === 1 ? "is-flipped" : ""}">
                    <div class="proj-spot-media">
                      ${
                        proj.image
                          ? `<img src="${proj.image}" alt="${escapeHtml(proj.title)}" />`
                          : `<div class="proj-spot-fallback"><span>0${i + 1}</span><strong>${escapeHtml(proj.title)}</strong></div>`
                      }
                      <button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷 Upload Cover</button>
                    </div>
                    <div class="proj-spot-copy">
                      <div class="proj-spot-kicker">
                        <span class="proj-spot-num">0${i + 1}</span>
                        <span ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                      </div>
                      <h3 class="proj-spot-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                      <p class="proj-spot-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                      <div class="pf-tech-chips">
                        ${(proj.tags || []).map((t, ti) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                      </div>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </section>
          `;
        }

        if (variant === "bento-projects") {
          return `
            <section class="pf-container" id="${sec.id}">
              ${headingHtml}
              <div class="pf-proj-bento">
                ${(d.items || [])
                  .map(
                    (proj, i) => `
                  <article class="proj-bento-tile pf-card-surface ${i === 0 ? "is-featured" : ""}">
                    <div class="proj-bento-media">
                      ${
                        proj.image
                          ? `<img src="${proj.image}" alt="${escapeHtml(proj.title)}" />`
                          : `<span class="pf-proj-placeholder-tag">${escapeHtml(proj.title)}</span>`
                      }
                      <span class="proj-bento-idx">0${i + 1}</span>
                      <button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷 Cover</button>
                    </div>
                    <div class="proj-bento-body">
                      <span class="pf-proj-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                      <h3 class="pf-proj-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                      <p class="pf-proj-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                      <div class="pf-tech-chips">
                        ${(proj.tags || []).map((t, ti) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                      </div>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </section>
          `;
        }

        if (variant === "accordion") {
          const openIdx = typeof d.openIdx === "number" ? d.openIdx : 0;
          return `
            <section class="pf-container" id="${sec.id}">
              ${headingHtml}
              <div class="pf-proj-accordion">
                ${(d.items || [])
                  .map((proj, i) => {
                    const isOpen = openIdx === i;
                    return `
                    <article class="proj-acc-row ${isOpen ? "is-open" : ""}">
                      <button type="button" class="proj-acc-head" data-action="toggle-proj-acc" data-idx="${i}">
                        <span class="proj-acc-num">0${i + 1}</span>
                        <strong class="proj-acc-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</strong>
                        <span class="proj-acc-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                        <span class="proj-acc-toggle">${isOpen ? "−" : "+"}</span>
                      </button>
                      ${
                        isOpen
                          ? `<div class="proj-acc-panel">
                              <div class="proj-acc-copy">
                                <p ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                                <div class="pf-tech-chips">
                                  ${(proj.tags || []).map((t, ti) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                                </div>
                              </div>
                              <div class="proj-acc-thumb">
                                ${proj.image ? `<img src="${proj.image}" alt="${escapeHtml(proj.title)}" />` : `<span>${escapeHtml(proj.title)}</span>`}
                                <button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷 Photo</button>
                              </div>
                            </div>`
                          : ""
                      }
                    </article>`;
                  })
                  .join("")}
              </div>
            </section>
          `;
        }

        if (variant === "brutal-posters") {
          return `
            <section class="pf-container" id="${sec.id}">
              ${headingHtml}
              <div class="pf-proj-brutal">
                ${(d.items || [])
                  .map(
                    (proj, i) => `
                  <article class="proj-brutal-card pb-${i % 3}">
                    <div class="pb-head">
                      <span class="pb-num">NO. 0${i + 1}</span>
                      <span class="pb-badge" ${ce} data-nested="items" data-idx="${i}" data-field="statusLabel">${escapeHtml(proj.statusLabel || (proj.status === "dev" ? "IN BUILD" : "SHIPPED ★"))}</span>
                    </div>
                    <h3 class="pb-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                    <span class="pb-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                    <p class="pb-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                    <div class="pb-tags">
                      ${(proj.tags || []).map((t, ti) => `<span ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </section>
          `;
        }

        if (variant === "hud-modules") {
          return `
            <section class="pf-container" id="${sec.id}">
              ${headingHtml}
              <div class="pf-proj-hud">
                ${(d.items || [])
                  .map(
                    (proj, i) => `
                  <article class="proj-hud-card">
                    <div class="phud-bar">
                      <span>MOD.0${i + 1} // ${escapeHtml((proj.tags?.[0] || "SYS").toUpperCase())}</span>
                      <span class="phud-status" ${ce} data-nested="items" data-idx="${i}" data-field="statusLabel">${escapeHtml(proj.statusLabel || (proj.status === "dev" ? "● BETA" : "● ONLINE"))}</span>
                    </div>
                    ${
                      proj.image
                        ? `<div class="phud-media"><img src="${proj.image}" alt="${escapeHtml(proj.title)}" /><button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷</button></div>`
                        : ""
                    }
                    <h3 class="phud-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                    <span class="phud-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                    <p class="phud-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                    <div class="phud-tags">
                      ${(proj.tags || []).map((t, ti) => `<span ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </section>
          `;
        }

        return `
          <section class="pf-container" id="${sec.id}">
            ${headingHtml}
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
                        ? `<span class="pf-status-badge"><i class="pf-status-dot"></i><span ${ce} data-nested="items" data-idx="${i}" data-field="statusLabel">${escapeHtml(proj.statusLabel || "IN DEVELOPMENT")}</span></span>`
                        : proj.status === "live"
                        ? `<span class="pf-status-badge"><i class="pf-status-dot live"></i><span ${ce} data-nested="items" data-idx="${i}" data-field="statusLabel">${escapeHtml(proj.statusLabel || "LIVE")}</span></span>`
                        : ""
                    }
                    <button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷 Upload Cover</button>
                  </div>
                  <div class="pf-proj-body">
                    <h3 class="pf-proj-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                    <p class="pf-proj-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</p>
                    <p class="pf-proj-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                    <div class="pf-tech-chips">
                      ${(proj.tags || []).map((t, ti) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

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
                    <span class="pf-cert-link" ${ce} data-nested="items" data-idx="${cert.origIdx}" data-field="linkLabel">${escapeHtml(cert.linkLabel || "View ↗")}</span>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      case "contact": {
        const variant = d.variant || "split-form";

        if (variant === "terminal-prompt") {
          return `
            <section class="pf-container" id="pf-contact">
              <div class="ct-terminal-box">
                <div class="ct-term-head">
                  <span class="term-dots"><i></i><i></i><i></i></span>
                  <span>ssh-dispatch :: ${escapeHtml(d.email)}</span>
                  <span>TLS 1.3</span>
                </div>
                <div class="ct-term-body">
                  <div class="ct-term-prompt"><span>$</span> contact --to <strong ${ce} data-bind="email">${escapeHtml(d.email)}</strong> --loc "<span ${ce} data-bind="location">${escapeHtml(d.location)}</span>"</div>
                  <p class="ct-term-note" ${ce} data-bind="intro"># ${escapeHtml(d.intro)}</p>
                  <form class="ct-term-form" data-action="demo-terminal-contact">
                    <div class="ct-term-field">
                      <label>&gt; from_email:</label>
                      <input type="email" placeholder="you@domain.com" required />
                    </div>
                    <div class="ct-term-field">
                      <label>&gt; payload:</label>
                      <input type="text" placeholder="Tell me about the system or project..." required />
                    </div>
                    <div class="ct-term-actions">
                      <button type="submit" class="ct-term-run" ${ce} data-bind="submitLabel">${escapeHtml(d.submitLabel || "RUN DISPATCH ↵")}</button>
                      <button type="button" class="pf-copy-btn" data-action="copy-email" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy Email")}</button>
                      <span class="ct-term-status" data-term-status ${ce} data-bind="statusNote">${escapeHtml(d.statusNote || `[READY] ${d.availability}`)}</span>
                    </div>
                  </form>
                </div>
              </div>
            </section>
          `;
        }

        if (variant === "big-email") {
          return `
            <section class="pf-container" id="pf-contact">
              <div class="ct-big-email">
                <div class="ct-big-top">
                  <span class="ct-big-kicker"><i class="pf-avail-dot"></i><span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                  <span class="ct-big-loc" ${ce} data-bind="location">${escapeHtml(d.location)}</span>
                </div>
                <p class="ct-big-lead" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                <div class="ct-big-mail-row">
                  <span class="ct-big-address" ${ce} data-bind="email">${escapeHtml(d.email)}</span>
                  <button type="button" class="ct-big-copy" data-action="copy-email" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy Email ↗")}</button>
                </div>
                <div class="ct-big-foot">
                  <span ${ce} data-bind="phone">${escapeHtml(d.phone)}</span>
                  <span ${ce} data-bind="footNote">${escapeHtml(d.footNote || "Direct correspondence preferred · Replies within 24h")}</span>
                </div>
              </div>
            </section>
          `;
        }

        if (variant === "classifieds") {
          return `
            <section class="pf-container" id="pf-contact">
              <div class="ct-classifieds">
                <div class="ct-class-head">
                  <span ${ce} data-bind="classHead">${escapeHtml(d.classHead || "CLASSIFIEDS & COMMISSIONS")}</span>
                  <span>NO. 26 — <span ${ce} data-bind="location">${escapeHtml(d.location)}</span></span>
                </div>
                <div class="ct-class-grid">
                  <div class="ct-class-ad">
                    <span class="ct-class-stamp" ${ce} data-bind="classStamp">${escapeHtml(d.classStamp || "OPEN DESK")}</span>
                    <h3 ${ce} data-bind="classTitle">${escapeHtml(d.classTitle || "WANTED: Thoughtful collaborations, editorial direction & enduring digital work.")}</h3>
                    <p ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                    <div class="ct-class-leaders">
                      <div><span ${ce} data-bind="mailLabel">${escapeHtml(d.mailLabel || "ELECTRONIC MAIL")}</span><i></i><strong ${ce} data-bind="email">${escapeHtml(d.email)}</strong></div>
                      <div><span ${ce} data-bind="phoneLabel">${escapeHtml(d.phoneLabel || "TELEPHONE")}</span><i></i><strong ${ce} data-bind="phone">${escapeHtml(d.phone)}</strong></div>
                      <div><span ${ce} data-bind="availLabel">${escapeHtml(d.availLabel || "AVAILABILITY")}</span><i></i><strong ${ce} data-bind="availability">${escapeHtml(d.availability)}</strong></div>
                    </div>
                  </div>
                  <div class="ct-class-slip">
                    <span class="ct-slip-kicker" ${ce} data-bind="slipKicker">${escapeHtml(d.slipKicker || "DIRECT DISPATCH SLIP")}</span>
                    <button type="button" class="pf-copy-btn" data-action="copy-email" style="width:100%;padding:12px" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy Editorial Address")}</button>
                    <small ${ce} data-bind="slipNote">${escapeHtml(d.slipNote || "Clip or write directly to request a private monograph & fee schedule.")}</small>
                  </div>
                </div>
              </div>
            </section>
          `;
        }

        if (variant === "bento-cta") {
          return `
            <section class="pf-container" id="pf-contact">
              <h2 class="pf-sec-title">
                <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
                <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
              </h2>
              <div class="ct-bento-grid">
                <div class="ct-bento-card ct-bento-main pf-card-surface">
                  <span class="bento-kicker"><i class="pf-avail-dot"></i><span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                  <h3 ${ce} data-bind="intro">${escapeHtml(d.intro)}</h3>
                  <div class="ct-bento-actions">
                    <button type="button" class="pf-cta-pill" data-action="copy-email" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || `Copy ${d.email}`)}</button>
                  </div>
                </div>
                <div class="ct-bento-card pf-card-surface">
                  <span class="bento-kicker" ${ce} data-bind="directLabel">${escapeHtml(d.directLabel || "Direct Line")}</span>
                  <strong class="ct-bento-val" ${ce} data-bind="email">${escapeHtml(d.email)}</strong>
                  <small ${ce} data-bind="phone">${escapeHtml(d.phone)}</small>
                </div>
                <div class="ct-bento-card pf-card-surface">
                  <span class="bento-kicker" ${ce} data-bind="basedLabel">${escapeHtml(d.basedLabel || "Based In")}</span>
                  <strong class="ct-bento-val" ${ce} data-bind="location">${escapeHtml(d.location)}</strong>
                  <small ${ce} data-bind="asyncNote">${escapeHtml(d.asyncNote || "Async-friendly worldwide")}</small>
                </div>
              </div>
            </section>
          `;
        }

        if (variant === "postcard") {
          return `
            <section class="pf-container" id="pf-contact">
              <div class="ct-postcard">
                <form class="ct-post-left" data-action="demo-contact-form">
                  <span class="ct-post-kicker" ${ce} data-bind="postKicker">${escapeHtml(d.postKicker || "AIR MAIL · WRITE A NOTE")}</span>
                  <h3 class="ct-post-title" ${ce} data-bind="intro">${escapeHtml(d.intro)}</h3>
                  <input type="text" class="ct-post-input" placeholder="Your name or studio..." />
                  <textarea class="ct-post-input" rows="3" placeholder="Write your message on this side..."></textarea>
                  <button type="submit" class="pf-send-btn" ${ce} data-bind="submitLabel">${escapeHtml(d.submitLabel || "SEND POSTCARD ✈")}</button>
                </form>
                <div class="ct-post-right">
                  <div class="ct-stamp-box">
                    <span ${ce} data-bind="stampLabel">${escapeHtml(d.stampLabel || "POSTAGE")}</span>
                    <strong ${ce} data-bind="stampYear">${escapeHtml(d.stampYear || "2026")}</strong>
                  </div>
                  <div class="ct-address-lines">
                    <span class="ct-addr-line"><small>TO:</small> <strong ${ce} data-bind="email">${escapeHtml(d.email)}</strong></span>
                    <span class="ct-addr-line"><small>LOC:</small> <span ${ce} data-bind="location">${escapeHtml(d.location)}</span></span>
                    <span class="ct-addr-line"><small>TEL:</small> <span ${ce} data-bind="phone">${escapeHtml(d.phone)}</span></span>
                    <span class="ct-addr-line"><small>STS:</small> <span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                  </div>
                  <button type="button" class="pf-copy-btn" data-action="copy-email" style="align-self:flex-start;margin-top:12px" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy Address")}</button>
                </div>
              </div>
            </section>
          `;
        }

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
                        <span class="pf-contact-label" ${ce} data-bind="emailLabel">${escapeHtml(d.emailLabel || "Email")}</span>
                        <span class="pf-contact-val" ${ce} data-bind="email">${escapeHtml(d.email)}</span>
                      </div>
                    </div>
                    <button type="button" class="pf-copy-btn" data-action="copy-email" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy")}</button>
                  </div>
                  <div class="pf-contact-row">
                    <div class="pf-contact-left">
                      <span class="pf-contact-icon">☎</span>
                      <div>
                        <span class="pf-contact-label" ${ce} data-bind="phoneLabel">${escapeHtml(d.phoneLabel || "Phone")}</span>
                        <span class="pf-contact-val" ${ce} data-bind="phone">${escapeHtml(d.phone)}</span>
                      </div>
                    </div>
                  </div>
                  <div class="pf-contact-row">
                    <div class="pf-contact-left">
                      <span class="pf-contact-icon">⌖</span>
                      <div>
                        <span class="pf-contact-label" ${ce} data-bind="locLabel">${escapeHtml(d.locLabel || "Location")}</span>
                        <span class="pf-contact-val" ${ce} data-bind="location">${escapeHtml(d.location)}</span>
                      </div>
                    </div>
                  </div>
                  <div class="pf-contact-row">
                    <div class="pf-contact-left">
                      <span class="pf-contact-icon">●</span>
                      <div>
                        <span class="pf-contact-label" ${ce} data-bind="availLabel">${escapeHtml(d.availLabel || "Availability")}</span>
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
                  <h3 ${ce} data-bind="formHeading">${escapeHtml(d.formHeading || "SEND A MESSAGE")}</h3>
                  <div class="pf-form-row2">
                    <input type="text" class="pf-form-input" placeholder="Your Name" />
                    <input type="email" class="pf-form-input" placeholder="Your Email" />
                  </div>
                  <textarea class="pf-form-input" rows="4" placeholder="Tell me about your project or opportunity..."></textarea>
                  <button type="submit" class="pf-send-btn" ${ce} data-bind="submitLabel">${escapeHtml(d.submitLabel || "SEND MESSAGE")}</button>
                </form>
              `
                  : ""
              }
            </div>
          </section>
        `;
      }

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
            ${
              s.portrait
                ? `<div class="pf-aside-avatar"><img src="${s.portrait}" alt="${escapeHtml(s.name)}" /></div>`
                : `<div class="pf-monogram" ${ce} data-aside="monogram">${escapeHtml(s.monogram)}</div>`
            }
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
            ${(s.socials || ["GH", "IN", "DR", "✉"]).map((ic, idx) => `<span class="pf-social-circle" ${ce} data-aside-social="${idx}">${escapeHtml(ic)}</span>`).join("")}
          </div>
        </div>
      </aside>
    `;
  }

  const NON_SPLITTABLE_TYPES = new Set(["navbar", "pill-nav", "blank-navbar", "statement-footer", "blank-footer", "os-desktop"]);
  let draggedSectionId = null;
  let sectionDragGhost = null;
  let activeDropTarget = null; // { kind: "slot", afterId, remSpan, el } | { kind: "section", targetId, zone, el }

  function clearSectionDragIndicators() {
    sectionsRoot.removeAttribute("data-dragging-section");
    sectionsRoot.querySelectorAll(".is-sec-dragging").forEach((el) => el.classList.remove("is-sec-dragging"));
    sectionsRoot.querySelectorAll("[data-drop-zone]").forEach((el) => el.removeAttribute("data-drop-zone"));
    sectionsRoot.querySelectorAll(".is-drop-active").forEach((el) => el.classList.remove("is-drop-active"));
    if (sectionDragGhost) {
      sectionDragGhost.remove();
      sectionDragGhost = null;
    }
    activeDropTarget = null;
  }

  function startPointerSectionDrag(e, wrap, sec) {
    if (state.editMode !== "edit" || e.button > 0) return;
    e.preventDefault();
    e.stopPropagation();

    draggedSectionId = sec.id;
    wrap.classList.add("is-sec-dragging");
    sectionsRoot.setAttribute("data-dragging-section", "true");

    sectionDragGhost = document.createElement("div");
    sectionDragGhost.className = "sec-drag-ghost";
    sectionDragGhost.textContent = `◫ Moving ${sec.type.toUpperCase()} — drop on slot or section edge`;
    sectionDragGhost.style.left = `${e.clientX + 14}px`;
    sectionDragGhost.style.top = `${e.clientY + 14}px`;
    document.body.appendChild(sectionDragGhost);

    const onMove = (ev) => {
      if (!draggedSectionId) return;
      if (sectionDragGhost) {
        sectionDragGhost.style.left = `${ev.clientX + 14}px`;
        sectionDragGhost.style.top = `${ev.clientY + 14}px`;
      }

      // Auto-scroll canvas viewport near top/bottom edges while dragging
      const vp = document.getElementById("canvasViewport");
      if (vp) {
        const vr = vp.getBoundingClientRect();
        if (ev.clientY < vr.top + 60) vp.scrollTop -= 14;
        else if (ev.clientY > vr.bottom - 60) vp.scrollTop += 14;
      }

      // Clear previous hover highlights
      sectionsRoot.querySelectorAll("[data-drop-zone]").forEach((el) => el.removeAttribute("data-drop-zone"));
      sectionsRoot.querySelectorAll(".is-drop-active").forEach((el) => el.classList.remove("is-drop-active"));
      activeDropTarget = null;

      const hitEls = document.elementsFromPoint(ev.clientX, ev.clientY);
      const slotEl = hitEls.find((el) => el.classList?.contains("pf-split-slot"));
      if (slotEl && slotEl.dataset.slotAfter && slotEl.dataset.slotAfter !== draggedSectionId) {
        slotEl.classList.add("is-drop-active");
        activeDropTarget = {
          kind: "slot",
          afterId: slotEl.dataset.slotAfter,
          remSpan: Number(slotEl.dataset.slotRem) || 6,
          el: slotEl,
        };
        if (sectionDragGhost) sectionDragGhost.textContent = `◫ Drop into open ${activeDropTarget.remSpan}/12 split slot`;
        return;
      }

      const targetWrap = hitEls.find(
        (el) => el.classList?.contains("pf-section-wrap") && el.dataset.secId && el.dataset.secId !== draggedSectionId
      );
      if (targetWrap) {
        const targetSec = state.sections.find((s) => s.id === targetWrap.dataset.secId);
        if (targetSec && isSplittableSection(targetSec)) {
          const rect = targetWrap.getBoundingClientRect();
          const relX = (ev.clientX - rect.left) / Math.max(1, rect.width);
          const relY = (ev.clientY - rect.top) / Math.max(1, rect.height);
          let zone = "right";
          if (relY < 0.22) zone = "top";
          else if (relY > 0.78) zone = "bottom";
          else if (relX < 0.48) zone = "left";
          else zone = "right";

          targetWrap.dataset.dropZone = zone;
          activeDropTarget = { kind: "section", targetId: targetSec.id, zone, el: targetWrap };
          if (sectionDragGhost) {
            const msg =
              zone === "left"
                ? `◫ Drop Left of ${targetSec.type.toUpperCase()} to Split`
                : zone === "right"
                ? `◫ Drop Right of ${targetSec.type.toUpperCase()} to Split`
                : zone === "top"
                ? `↑ Move Above ${targetSec.type.toUpperCase()}`
                : `↓ Move Below ${targetSec.type.toUpperCase()}`;
            sectionDragGhost.textContent = msg;
          }
        }
      }
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      const dragId = draggedSectionId;
      const drop = activeDropTarget;
      draggedSectionId = null;
      clearSectionDragIndicators();

      if (!dragId || !drop) return;
      if (drop.kind === "slot") {
        dropSectionIntoSplitSlot(dragId, drop.afterId, drop.remSpan);
      } else if (drop.kind === "section") {
        if (drop.zone === "left" || drop.zone === "right") {
          dropSectionBesideTarget(dragId, drop.targetId, drop.zone);
        } else {
          dropSectionVertical(dragId, drop.targetId, drop.zone);
        }
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function dropSectionIntoSplitSlot(dragId, afterSecId, targetSpan) {
    if (!dragId || dragId === afterSecId) return;
    const fromIdx = state.sections.findIndex((s) => s.id === dragId);
    if (fromIdx === -1) return;
    const dragged = state.sections[fromIdx];
    if (!isSplittableSection(dragged)) return;
    window.__pfStudio?.recordHistory?.();
    state.sections.splice(fromIdx, 1);
    const afterIdx = state.sections.findIndex((s) => s.id === afterSecId);
    if (afterIdx === -1) {
      state.sections.push(dragged);
    } else {
      dragged.data.colSpan = targetSpan;
      state.sections.splice(afterIdx + 1, 0, dragged);
    }
    state.selectedId = dragged.id;
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function dropSectionBesideTarget(dragId, targetId, side) {
    if (!dragId || dragId === targetId) return;
    const fromIdx = state.sections.findIndex((s) => s.id === dragId);
    if (fromIdx === -1) return;
    const dragged = state.sections[fromIdx];
    const target = state.sections.find((s) => s.id === targetId);
    if (!isSplittableSection(dragged) || !isSplittableSection(target)) return;

    window.__pfStudio?.recordHistory?.();
    state.sections.splice(fromIdx, 1);
    const targetIdx = state.sections.findIndex((s) => s.id === targetId);
    const targetSpan = getSectionSpan(target);

    if (targetSpan >= 12) {
      // Split full-width target into a balanced 50/50 side-by-side row
      target.data.colSpan = 6;
      dragged.data.colSpan = 6;
    } else if (targetSpan >= 7) {
      dragged.data.colSpan = 12 - targetSpan;
    } else if (targetSpan === 6) {
      dragged.data.colSpan = 6;
    } else {
      // Make room cleanly (e.g. 3-col 4/4/4 or 6/6)
      target.data.colSpan = 6;
      dragged.data.colSpan = 6;
    }

    const insertAt = side === "left" ? targetIdx : targetIdx + 1;
    state.sections.splice(insertAt, 0, dragged);
    state.selectedId = dragged.id;
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function dropSectionVertical(dragId, targetId, edge) {
    if (!dragId || dragId === targetId) return;
    const fromIdx = state.sections.findIndex((s) => s.id === dragId);
    if (fromIdx === -1) return;
    const dragged = state.sections[fromIdx];
    const target = state.sections.find((s) => s.id === targetId);
    if (!target) return;

    window.__pfStudio?.recordHistory?.();
    state.sections.splice(fromIdx, 1);
    const targetIdx = state.sections.findIndex((s) => s.id === targetId);
    // Dropping above/below a full-width section restores dragged section to full width
    if (getSectionSpan(target) >= 12) {
      delete dragged.data.colSpan;
    }
    const insertAt = edge === "top" ? targetIdx : targetIdx + 1;
    state.sections.splice(insertAt, 0, dragged);
    state.selectedId = dragged.id;
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function isSplittableSection(sec) {
    return Boolean(sec && !NON_SPLITTABLE_TYPES.has(sec.type));
  }

  function getSectionSpan(sec) {
    if (!isSplittableSection(sec)) return 12;
    const raw = Number(sec.data?.colSpan);
    if ([4, 5, 6, 7, 8].includes(raw)) return raw;
    return 12;
  }

  function buildSectionElement(sec, { inSplitRow = false, effectiveSpan = 12, canSwapNext = false } = {}) {
    const wrap = document.createElement("div");
    wrap.className = `pf-section-wrap${sec.id === state.selectedId ? " is-selected" : ""}${inSplitRow ? " is-split-col" : ""}`;
    wrap.dataset.secId = sec.id;
    wrap.dataset.colSpan = String(effectiveSpan);
    if (inSplitRow) {
      wrap.style.setProperty("--pf-col-span", String(effectiveSpan));
    }
    if (sec.data.sectionBg) {
      wrap.style.background = sec.data.sectionBg;
    }

    const splittable = isSplittableSection(sec);
    const span = getSectionSpan(sec);
    const dragGripHtml = splittable
      ? `<button type="button" class="sec-tb-drag" title="Drag section to reorder or drop beside another section">⋮⋮</button>`
      : "";
    const splitControlsHtml = splittable
      ? span < 12
        ? `<span class="sec-span-badge">${span}/12</span>
           ${canSwapNext ? `<button type="button" class="sec-tb-btn" data-tb="swap" title="Swap Left / Right">⇄</button>` : ""}
           <button type="button" class="sec-tb-btn" data-tb="full" title="Expand to Full Width">↔ Full</button>`
        : `<button type="button" class="sec-tb-btn" data-tb="split" title="Split Row Side-by-Side">◫ Split</button>`
      : "";

    wrap.innerHTML = `
      <div class="sec-toolbar">
        ${dragGripHtml}
        <span class="sec-toolbar-label">${escapeHtml(sec.type)}</span>
        ${splitControlsHtml}
        <button type="button" class="sec-tb-btn" data-tb="up" title="Move Up">↑</button>
        <button type="button" class="sec-tb-btn" data-tb="down" title="Move Down">↓</button>
        <button type="button" class="sec-tb-btn del" data-tb="del" title="Delete Section">✕</button>
      </div>
      ${renderSectionContent(sec)}
    `;
    bindSectionInteractions(wrap, sec);
    return wrap;
  }

  function buildSplitGhostSlot(lastSecInRow, remSpan, nextSecBelow) {
    const slot = document.createElement("aside");
    slot.className = "pf-split-slot";
    slot.dataset.slotAfter = lastSecInRow.id;
    slot.dataset.slotRem = String(remSpan);
    slot.style.setProperty("--pf-col-span", String(remSpan));
    const quickChoices = [
      ["blank-half", "Blank"],
      ["about", "About"],
      ["projects", "Work"],
      ["skills", "Skills"],
      ["experience", "Experience"],
      ["contact", "Contact"],
    ];
    const canPullNext = Boolean(nextSecBelow && isSplittableSection(nextSecBelow));
    slot.innerHTML = `
      <div class="split-slot-inner">
        <span class="split-slot-kicker">SPLIT ROW · ${remSpan}/12 OPEN</span>
        <strong>Drop a section here or add beside ${escapeHtml(lastSecInRow.type.toUpperCase())}</strong>
        ${
          canPullNext
            ? `<button type="button" class="split-slot-pull" data-slot-pull="${escapeHtml(nextSecBelow.id)}">↑ Pull "${escapeHtml(nextSecBelow.type.toUpperCase())}" Beside</button>`
            : ""
        }
        <div class="split-slot-chips">
          ${quickChoices
            .map(([t, lbl]) => `<button type="button" class="split-slot-chip" data-slot-add="${t}">+ ${lbl}</button>`)
            .join("")}
        </div>
        <button type="button" class="split-slot-cancel" data-slot-expand="${escapeHtml(lastSecInRow.id)}">↔ Expand to Full Width</button>
      </div>
    `;

    // Drag-and-Drop target: drop ANY full section right into this open split slot!
    slot.addEventListener("dragover", (e) => {
      if (!draggedSectionId || draggedSectionId === lastSecInRow.id) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      slot.classList.add("is-drop-active");
    });
    slot.addEventListener("dragleave", () => {
      slot.classList.remove("is-drop-active");
    });
    slot.addEventListener("drop", (e) => {
      e.preventDefault();
      const dragId = draggedSectionId || e.dataTransfer.getData("text/plain");
      clearSectionDragIndicators();
      draggedSectionId = null;
      if (dragId) dropSectionIntoSplitSlot(dragId, lastSecInRow.id, remSpan);
    });

    slot.querySelectorAll("[data-slot-add]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        insertSectionBeside(lastSecInRow.id, btn.dataset.slotAdd, remSpan);
      });
    });

    const pullBtn = slot.querySelector("[data-slot-pull]");
    if (pullBtn) {
      pullBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setSectionSpan(nextSecBelow.id, remSpan);
      });
    }

    const expBtn = slot.querySelector("[data-slot-expand]");
    if (expBtn) {
      expBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setSectionSpan(lastSecInRow.id, 12);
      });
    }

    return slot;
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
          window.__pfStudio?.syncInlineRichText?.(el);
        });
      });
      shellEl.querySelectorAll("[data-aside-social]").forEach((el) => {
        el.addEventListener("input", () => {
          const idx = Number(el.dataset.asideSocial);
          if (Array.isArray(state.sidebarData.socials) && !Number.isNaN(idx)) {
            state.sidebarData.socials[idx] = el.textContent.trim();
          }
          window.__pfStudio?.syncInlineRichText?.(el);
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

    const isEdit = state.editMode === "edit";
    let i = 0;
    while (i < state.sections.length) {
      const sec = state.sections[i];
      const span = getSectionSpan(sec);

      if (span >= 12) {
        mountTarget.appendChild(buildSectionElement(sec));
        i++;
        continue;
      }

      // Collect consecutive partial-width sections that fit into a 12-col split row
      const rowItems = [];
      let sum = 0;
      while (i < state.sections.length) {
        const cand = state.sections[i];
        const cSpan = getSectionSpan(cand);
        if (cSpan >= 12 || sum + cSpan > 12) break;
        rowItems.push({ sec: cand, span: cSpan });
        sum += cSpan;
        i++;
        if (sum === 12) break;
      }

      const rowEl = document.createElement("div");
      rowEl.className = `pf-split-row${rowItems.length === 1 && !isEdit ? " is-single-fallback" : ""}`;

      rowItems.forEach((entry, idx) => {
        const effSpan = rowItems.length === 1 && !isEdit ? 12 : entry.span;
        const canSwapNext = rowItems.length > 1 && idx < rowItems.length - 1;
        rowEl.appendChild(
          buildSectionElement(entry.sec, {
            inSplitRow: true,
            effectiveSpan: effSpan,
            canSwapNext,
          })
        );
      });

      const remaining = 12 - sum;
      if (isEdit && remaining >= 4 && rowItems.length > 0) {
        const lastSec = rowItems[rowItems.length - 1].sec;
        const nextSec = state.sections[i] || null;
        rowEl.appendChild(buildSplitGhostSlot(lastSec, remaining, nextSec));
      }

      mountTarget.appendChild(rowEl);
    }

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

    // Section Pointer Drag-and-Drop (works smoothly with mouse, trackpad, and touch!)
    const dragGrip = wrap.querySelector(".sec-tb-drag");
    if (dragGrip && isSplittableSection(sec)) {
      dragGrip.addEventListener("pointerdown", (e) => startPointerSectionDrag(e, wrap, sec));
    }

    // Inline Blank Section block adder & remover
    wrap.querySelectorAll("[data-action='add-blank-block']").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        window.__pfStudio?.recordHistory?.();
        if (!Array.isArray(sec.data.blocks)) sec.data.blocks = [];
        const kind = btn.dataset.kind;
        if (kind === "heading") sec.data.blocks.push({ kind: "heading", text: "Subheading Title" });
        else if (kind === "button") sec.data.blocks.push({ kind: "button", text: "Call to Action →" });
        else if (kind === "photo") sec.data.blocks.push({ kind: "photo", image: "", caption: "Photo" });
        else if (kind === "card") sec.data.blocks.push({ kind: "card", title: "Highlight Card", text: "Add a short summary, metric, or project detail here." });
        else sec.data.blocks.push({ kind: "text", text: "Write your custom paragraph or story right here." });
        renderPortfolio();
        window.__pfStudio?.recordHistory?.();
      });
    });

    wrap.querySelectorAll("[data-action='rm-blank-block']").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        window.__pfStudio?.recordHistory?.();
        if (Array.isArray(sec.data.blocks)) {
          sec.data.blocks.splice(Number(btn.dataset.idx), 1);
        }
        renderPortfolio();
        window.__pfStudio?.recordHistory?.();
      });
    });

    wrap.querySelectorAll("[data-tb]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (btn.dataset.tb === "up") moveSection(sec.id, -1);
        if (btn.dataset.tb === "down") moveSection(sec.id, 1);
        if (btn.dataset.tb === "del") deleteSection(sec.id);
        if (btn.dataset.tb === "split") splitSectionForBeside(sec.id, 7);
        if (btn.dataset.tb === "full") unpairSection(sec.id);
        if (btn.dataset.tb === "swap") moveSection(sec.id, 1);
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
        window.__pfStudio?.syncInlineRichText?.(lnk);
      });
    });

    wrap.querySelectorAll("[contenteditable='true']").forEach((el) => {
      el.addEventListener("input", () => {
        if (el.dataset.bind) sec.data[el.dataset.bind] = el.textContent.trim();
        else if (el.dataset.list) sec.data[el.dataset.list][Number(el.dataset.idx)] = el.textContent.trim();
        else if (el.dataset.nestedList) {
          const arr = sec.data[el.dataset.nestedList]?.[Number(el.dataset.idx)]?.[el.dataset.field];
          if (Array.isArray(arr)) arr[Number(el.dataset.subIdx)] = el.textContent.trim();
        } else if (el.dataset.nested) sec.data[el.dataset.nested][Number(el.dataset.idx)][el.dataset.field] = el.textContent.trim();
        window.__pfStudio?.syncInlineRichText?.(el);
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
        if (learnBtn.getAttribute("contenteditable") === "true" || e.detail >= 2) return;
        e.stopPropagation();
        sec.data.expanded = !sec.data.expanded;
        renderPortfolio();
      });
    }

    wrap.querySelectorAll("[data-action='toggle-faq']").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (btn.closest(".is-inline-editing") || e.target.closest("[contenteditable='true']") || e.detail >= 2) return;
        e.stopPropagation();
        const idx = Number(btn.dataset.idx);
        sec.data.openIdx = sec.data.openIdx === idx ? -1 : idx;
        renderPortfolio();
      });
    });

    wrap.querySelectorAll("[data-action='filter-cert'], [data-action='filter-index']").forEach((tab) => {
      tab.addEventListener("click", (e) => {
        if (tab.getAttribute("contenteditable") === "true" || tab.closest(".is-inline-editing") || e.detail >= 2) return;
        e.stopPropagation();
        sec.data.activeCategory = tab.dataset.cat;
        renderPortfolio();
      });
    });

    wrap.querySelectorAll("[data-action='toggle-proj-acc']").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (btn.closest(".is-inline-editing") || e.target.closest("[contenteditable='true']") || e.detail >= 2) return;
        e.stopPropagation();
        const idx = Number(btn.dataset.idx);
        sec.data.openIdx = sec.data.openIdx === idx ? -1 : idx;
        renderPortfolio();
      });
    });

    wrap.querySelectorAll("[data-action='copy-email']").forEach((copyBtn) => {
      copyBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.editMode === "edit") return;
        const origLabel = copyBtn.textContent;
        navigator.clipboard?.writeText(sec.data.email || "");
        copyBtn.textContent = "Copied ✓";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.textContent = origLabel;
          copyBtn.classList.remove("copied");
        }, 1800);
      });
    });

    const termForm = wrap.querySelector("[data-action='demo-terminal-contact']");
    if (termForm) {
      termForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (state.editMode === "edit") return;
        const st = termForm.querySelector("[data-term-status]");
        if (st) {
          st.textContent = "> Handshake OK · Packet delivered in 14ms ✓";
          setTimeout(() => {
            st.textContent = `[READY] ${sec.data.availability || "Online"}`;
          }, 2800);
        }
      });
    }

    const demoForm = wrap.querySelector("[data-action='demo-contact-form']");
    if (demoForm) {
      demoForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (state.editMode === "edit") return;
        const btn = demoForm.querySelector(".pf-send-btn");
        if (btn) {
          const orig = btn.textContent;
          btn.textContent = "MESSAGE SENT ✓";
          setTimeout(() => (btn.textContent = orig), 2000);
        }
      });
    }

    wrap.querySelectorAll("[data-action='switch-terminal-cmd']").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (btn.getAttribute("contenteditable") === "true" || btn.closest(".is-inline-editing") || e.detail >= 2) return;
        e.stopPropagation();
        sec.data.activeCmd = Number(btn.dataset.idx) || 0;
        renderPortfolio();
      });
    });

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
          if (target === "terminal-portrait") sec.data.portrait = dataUrl;
          if (target === "brutal-portrait") sec.data.portrait = dataUrl;
          if (target === "zen-portrait") sec.data.portrait = dataUrl;
          if (target === "zen-study") sec.data.studies[idx].image = dataUrl;
          if (target === "polaroid-portrait") sec.data.portrait = dataUrl;
          if (target === "polaroid-shot") sec.data.polaroids[idx].image = dataUrl;
          if (target === "cyber-portrait") sec.data.portrait = dataUrl;
          if (target === "os-portrait") sec.data.portrait = dataUrl;
          if (target === "broadsheet-portrait") sec.data.portrait = dataUrl;
          if (target === "blank-block-photo" && sec.data.blocks?.[idx]) sec.data.blocks[idx].image = dataUrl;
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

  function setSectionSpan(id, span) {
    const sec = state.sections.find((s) => s.id === id);
    if (!sec || !isSplittableSection(sec)) return;
    window.__pfStudio?.recordHistory?.();
    if (span >= 12) delete sec.data.colSpan;
    else sec.data.colSpan = span;
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function splitSectionForBeside(id, leftSpan = 7) {
    const sec = state.sections.find((s) => s.id === id);
    if (!sec || !isSplittableSection(sec)) return;
    window.__pfStudio?.recordHistory?.();
    sec.data.colSpan = leftSpan;
    state.selectedId = sec.id;
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function pairSectionWithNext(id, leftSpan = 7) {
    const idx = state.sections.findIndex((s) => s.id === id);
    if (idx === -1) return;
    const cur = state.sections[idx];
    const next = state.sections[idx + 1];
    if (!isSplittableSection(cur)) return;
    window.__pfStudio?.recordHistory?.();
    cur.data.colSpan = leftSpan;
    if (next && isSplittableSection(next)) {
      next.data.colSpan = 12 - leftSpan;
    }
    state.selectedId = cur.id;
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function unpairSection(id) {
    const idx = state.sections.findIndex((s) => s.id === id);
    if (idx === -1) return;
    window.__pfStudio?.recordHistory?.();
    const cur = state.sections[idx];
    const prev = state.sections[idx - 1];
    const next = state.sections[idx + 1];
    delete cur.data.colSpan;
    // Also clean up an immediate sibling if it was paired and would become a lone orphan
    if (next && getSectionSpan(next) < 12 && (!state.sections[idx + 2] || getSectionSpan(state.sections[idx + 2]) >= 12)) {
      delete next.data.colSpan;
    } else if (prev && getSectionSpan(prev) < 12 && (!state.sections[idx - 2] || getSectionSpan(state.sections[idx - 2]) >= 12)) {
      delete prev.data.colSpan;
    }
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

  function insertSectionBeside(afterId, type, span = 5) {
    const idx = state.sections.findIndex((s) => s.id === afterId);
    if (idx === -1) return;
    window.__pfStudio?.recordHistory?.();
    const sec = createSection(type, { colSpan: span });
    state.sections.splice(idx + 1, 0, sec);
    state.selectedId = sec.id;
    setViewport("edit");
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
    sectionsRoot.querySelector(`[data-sec-id="${sec.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function addSplitRowPreset(leftType, rightType, leftSpan = 7, rightSpan = 5) {
    window.__pfStudio?.recordHistory?.();
    const leftSec = createSection(leftType, { colSpan: leftSpan });
    state.sections.push(leftSec);
    if (rightType) {
      const rightSec = createSection(rightType, { colSpan: rightSpan });
      state.sections.push(rightSec);
    }
    state.selectedId = leftSec.id;
    setViewport("edit");
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
    sectionsRoot.querySelector(`[data-sec-id="${leftSec.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function addSectionToPage(type) {
    window.__pfStudio?.recordHistory?.();
    const sec = createSection(type);
    if (type === "navbar" || type === "pill-nav" || type === "blank-navbar") state.sections.unshift(sec);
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
        const sp = getSectionSpan(sec);
        const spanTag = sp < 12 ? `<span class="layer-span-pill">${sp}/12</span>` : "";
        row.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px">${escapeHtml(sec.type.toUpperCase())}${spanTag}</span><span>→</span>`;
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

    // Universal Row Width & Side-by-Side Split controls for every splittable section
    if (isSplittableSection(sec)) {
      const curSpan = getSectionSpan(sec);
      const secIdx = state.sections.findIndex((s) => s.id === sec.id);
      const nextSec = state.sections[secIdx + 1];
      const canPairNext = Boolean(nextSec && isSplittableSection(nextSec));
      const splitBox = document.createElement("div");
      splitBox.className = "control-group";
      splitBox.style.marginTop = "14px";
      const spanOpts = [
        [12, "Full"],
        [8, "2/3"],
        [7, "60%"],
        [6, "50%"],
        [5, "40%"],
        [4, "1/3"],
      ];
      splitBox.innerHTML = `
        <label class="control-label">Row Width &amp; Side-by-Side Split</label>
        <div class="segmented-row" style="flex-wrap:wrap;margin-bottom:8px">
          ${spanOpts
            .map(([val, lbl]) => `<button type="button" class="seg-btn ${curSpan === val ? "active" : ""}" data-set-span="${val}">${lbl}</button>`)
            .join("")}
        </div>
        ${
          curSpan === 12
            ? `<div class="segmented-col">
                ${canPairNext ? `<button type="button" class="seg-btn" id="inspPairNextBtn">◫ Split Side-by-Side with "${escapeHtml(nextSec.type.toUpperCase())}"</button>` : ""}
                <button type="button" class="seg-btn" id="inspSplitOpenBtn">◫ Split &amp; Add New Section Beside</button>
              </div>`
            : `<div class="segmented-row" style="margin-bottom:6px">
                <button type="button" class="seg-btn" data-ratio="7">60 / 40</button>
                <button type="button" class="seg-btn" data-ratio="6">50 / 50</button>
                <button type="button" class="seg-btn" data-ratio="5">40 / 60</button>
              </div>
              <div class="segmented-row">
                ${canPairNext ? `<button type="button" class="seg-btn" id="inspSwapSideBtn">⇄ Swap Sides</button>` : ""}
                <button type="button" class="seg-btn" id="inspUnpairBtn">↔ Expand Full</button>
              </div>`
        }
      `;
      inspDynamicControls.appendChild(splitBox);

      splitBox.querySelectorAll("[data-set-span]").forEach((btn) => {
        btn.addEventListener("click", () => setSectionSpan(sec.id, Number(btn.dataset.setSpan)));
      });
      splitBox.querySelector("#inspPairNextBtn")?.addEventListener("click", () => pairSectionWithNext(sec.id, 7));
      splitBox.querySelector("#inspSplitOpenBtn")?.addEventListener("click", () => splitSectionForBeside(sec.id, 7));
      splitBox.querySelector("#inspSwapSideBtn")?.addEventListener("click", () => moveSection(sec.id, 1));
      splitBox.querySelector("#inspUnpairBtn")?.addEventListener("click", () => unpairSection(sec.id));
      splitBox.querySelectorAll("[data-ratio]").forEach((btn) => {
        btn.addEventListener("click", () => pairSectionWithNext(sec.id, Number(btn.dataset.ratio)));
      });
    }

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
    if (sec.type === "blank-navbar") {
      const links = Array.isArray(d.navItems) ? d.navItems : [];
      box.innerHTML = `
        <div class="control-group"><label class="control-label">Brand Text</label><input type="text" class="text-input" id="fBlankBrand" value="${escapeHtml(d.brand || "Your Brand")}" /></div>
        <div class="control-group"><label class="toggle-line"><span>Show CTA Button</span><input type="checkbox" id="fBlankNavCta" ${d.showCta ? "checked" : ""} /></label></div>
        <div class="control-group">
          <label class="control-label">Navbar Links (${links.length})</label>
          <button class="btn-primary-full" id="fAddBlankNavLink" style="margin-bottom:8px">+ Add Link</button>
          <div class="insp-list-editor">
            ${links.map((it, i) => `<div class="insp-item-row"><strong>${escapeHtml(it.label)}</strong><button class="btn-tiny danger" data-rm-bnav="${i}">Remove</button></div>`).join("")}
          </div>
        </div>
      `;
      box.querySelector("#fBlankBrand").addEventListener("input", (e) => { d.brand = e.target.value; renderPortfolio(); });
      box.querySelector("#fBlankNavCta").addEventListener("change", (e) => { d.showCta = e.target.checked; renderPortfolio(); });
      box.querySelector("#fAddBlankNavLink").addEventListener("click", () => {
        if (!Array.isArray(d.navItems)) d.navItems = [];
        d.navItems.push({ label: "New Link", href: "#top" });
        renderPortfolio();
      });
      box.querySelectorAll("[data-rm-bnav]").forEach((btn) => {
        btn.addEventListener("click", () => {
          d.navItems.splice(Number(btn.dataset.rmBnav), 1);
          renderPortfolio();
        });
      });
    } else if (sec.type === "blank-hero" || sec.type === "blank-full" || sec.type === "blank-half" || sec.type === "blank-third") {
      box.innerHTML = `
        <div class="control-group">
          <label class="control-label">Content Alignment</label>
          <div class="segmented-row">
            <button type="button" class="seg-btn ${(d.align || "left") === "left" ? "active" : ""}" data-ba="left">Left</button>
            <button type="button" class="seg-btn ${d.align === "center" ? "active" : ""}" data-ba="center">Center</button>
            <button type="button" class="seg-btn ${d.align === "right" ? "active" : ""}" data-ba="right">Right</button>
          </div>
        </div>
        <div class="control-group">
          <label class="control-label">Section Height</label>
          <div class="segmented-row">
            <button type="button" class="seg-btn ${d.minHeight === "compact" ? "active" : ""}" data-bh="compact">Compact</button>
            <button type="button" class="seg-btn ${(d.minHeight || "medium") === "medium" ? "active" : ""}" data-bh="medium">Medium</button>
            <button type="button" class="seg-btn ${d.minHeight === "tall" ? "active" : ""}" data-bh="tall">Tall Hero</button>
          </div>
        </div>
        <div class="control-group"><label class="toggle-line"><span>Show Card Frame Border</span><input type="checkbox" id="fBlankBorder" ${d.showBorder ? "checked" : ""} /></label></div>
        <p class="inspector-tip">Use the <strong>+ Heading / + Text / + Photo / + Button / + Card</strong> bar inside the section to build your own layout, or drag <strong>⋮⋮</strong> to drop this beside another section.</p>
      `;
      box.querySelectorAll("[data-ba]").forEach((b) => b.addEventListener("click", () => { d.align = b.dataset.ba; renderPortfolio(); }));
      box.querySelectorAll("[data-bh]").forEach((b) => b.addEventListener("click", () => { d.minHeight = b.dataset.bh; renderPortfolio(); }));
      box.querySelector("#fBlankBorder").addEventListener("change", (e) => { d.showBorder = e.target.checked; renderPortfolio(); });
    } else if (sec.type === "blank-divider") {
      box.innerHTML = `
        <div class="control-group">
          <label class="control-label">Divider Style</label>
          <div class="segmented-row">
            <button type="button" class="seg-btn ${(d.style || "line") === "line" ? "active" : ""}" data-ds="line">Solid</button>
            <button type="button" class="seg-btn ${d.style === "dashed" ? "active" : ""}" data-ds="dashed">Dashed</button>
            <button type="button" class="seg-btn ${d.style === "spacer" ? "active" : ""}" data-ds="spacer">Spacer</button>
          </div>
        </div>
        <div class="control-group">
          <label class="control-label">Height (px)</label>
          <div class="segmented-row">
            <button type="button" class="seg-btn ${Number(d.height) === 24 ? "active" : ""}" data-dh="24">24</button>
            <button type="button" class="seg-btn ${(Number(d.height) || 48) === 48 ? "active" : ""}" data-dh="48">48</button>
            <button type="button" class="seg-btn ${Number(d.height) === 80 ? "active" : ""}" data-dh="80">80</button>
            <button type="button" class="seg-btn ${Number(d.height) === 120 ? "active" : ""}" data-dh="120">120</button>
          </div>
        </div>
        <div class="control-group"><label class="control-label">Optional Center Label</label><input type="text" class="text-input" id="fDivLabel" placeholder="e.g. SECTION 02" value="${escapeHtml(d.label || "")}" /></div>
      `;
      box.querySelectorAll("[data-ds]").forEach((b) => b.addEventListener("click", () => { d.style = b.dataset.ds; renderPortfolio(); }));
      box.querySelectorAll("[data-dh]").forEach((b) => b.addEventListener("click", () => { d.height = Number(b.dataset.dh); renderPortfolio(); }));
      box.querySelector("#fDivLabel").addEventListener("input", (e) => { d.label = e.target.value; renderPortfolio(); });
    } else if (sec.type === "blank-footer") {
      const links = Array.isArray(d.links) ? d.links : [];
      box.innerHTML = `
        <div class="control-group"><label class="control-label">Footer Email (optional)</label><input type="text" class="text-input" id="fBfEmail" value="${escapeHtml(d.email || "")}" /></div>
        <div class="control-group">
          <label class="control-label">Footer Links (${links.length})</label>
          <button class="btn-primary-full" id="fAddBfLink" style="margin-bottom:8px">+ Add Footer Link</button>
          <div class="insp-list-editor">
            ${links.map((it, i) => `<div class="insp-item-row"><strong>${escapeHtml(it.label)}</strong><button class="btn-tiny danger" data-rm-bf="${i}">Remove</button></div>`).join("")}
          </div>
        </div>
      `;
      box.querySelector("#fBfEmail").addEventListener("input", (e) => { d.email = e.target.value; renderPortfolio(); });
      box.querySelector("#fAddBfLink").addEventListener("click", () => {
        if (!Array.isArray(d.links)) d.links = [];
        d.links.push({ label: "New Link", href: "#top" });
        renderPortfolio();
      });
      box.querySelectorAll("[data-rm-bf]").forEach((btn) => {
        btn.addEventListener("click", () => {
          d.links.splice(Number(btn.dataset.rmBf), 1);
          renderPortfolio();
        });
      });
    } else if (sec.type === "navbar" || sec.type === "pill-nav") {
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
      const expVariants = [
        ["timeline", "Timeline"],
        ["git-log", "Git Log"],
        ["roadmap", "Roadmap"],
        ["ledger", "Ledger"],
        ["stickers", "Stickers"],
      ];
      box.innerHTML = `
        <div class="control-group"><label class="control-label">Experience Layout</label><div class="segmented-row" style="flex-wrap:wrap">${expVariants.map(([k, lbl]) => `<button class="seg-btn ${(d.variant || "timeline") === k ? "active" : ""}" data-ev="${k}">${lbl}</button>`).join("")}</div></div>
        <div class="control-group"><button class="btn-primary-full" id="fAddExp">+ Add Role / Milestone</button></div>
        <div class="insp-list-editor">
          ${d.items.map((it, i) => `<div class="insp-item-row"><strong>${escapeHtml(it.role)}</strong><button class="btn-tiny danger" data-rm="${i}">Remove</button></div>`).join("")}
        </div>
      `;
      box.querySelectorAll("[data-ev]").forEach((b) => b.addEventListener("click", () => { d.variant = b.dataset.ev; renderPortfolio(); }));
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
      const projVariants = [
        ["cards", "Cards"],
        ["spotlight", "Spotlight"],
        ["bento-projects", "Bento"],
        ["accordion", "Accordion"],
        ["brutal-posters", "Brutal"],
        ["hud-modules", "HUD"],
      ];
      box.innerHTML = `
        <div class="control-group"><label class="control-label">Project Layout</label><div class="segmented-row" style="flex-wrap:wrap">${projVariants.map(([k, lbl]) => `<button class="seg-btn ${(d.variant || "cards") === k ? "active" : ""}" data-pv="${k}">${lbl}</button>`).join("")}</div></div>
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
      box.querySelectorAll("[data-pv]").forEach((b) => b.addEventListener("click", () => { d.variant = b.dataset.pv; renderPortfolio(); }));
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
    } else if (sec.type === "terminal-hero" || sec.type === "brutal-hero" || sec.type === "zen-hero" || sec.type === "polaroid-board" || sec.type === "cyber-hero") {
      box.innerHTML = `
        <div class="control-group"><button class="btn-secondary-full" id="fUpCustomPort">📷 Upload Portrait Photo</button></div>
        <p class="inspector-tip">Click any heading, sticker, caption, or command output directly on the canvas to rewrite it inline.</p>
      `;
      box.querySelector("#fUpCustomPort").addEventListener("click", () => triggerImageUpload((u) => { d.portrait = u; renderPortfolio(); }));
    } else if (sec.type === "contact") {
      const ctVariants = [
        ["split-form", "Split Form"],
        ["big-email", "Big Email"],
        ["bento-cta", "Bento CTA"],
        ["terminal-prompt", "Terminal"],
        ["classifieds", "Classifieds"],
        ["postcard", "Postcard"],
      ];
      box.innerHTML = `
        <div class="control-group"><label class="control-label">Contact Layout</label><div class="segmented-row" style="flex-wrap:wrap">${ctVariants.map(([k, lbl]) => `<button class="seg-btn ${(d.variant || "split-form") === k ? "active" : ""}" data-cv="${k}">${lbl}</button>`).join("")}</div></div>
        <div class="control-group"><label class="toggle-line"><span>Show Message Form</span><input type="checkbox" id="fForm" ${d.showForm ? "checked" : ""} /></label></div>
      `;
      box.querySelectorAll("[data-cv]").forEach((b) => b.addEventListener("click", () => { d.variant = b.dataset.cv; renderPortfolio(); }));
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
    state.richTextMap = {};
    state.inlineTextMap = {};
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
    const persona = tpl.persona || null;
    if (persona?.handle) {
      state.handle = persona.handle;
      studioHandle.value = persona.handle;
    }
    state.sections = buildPortfolioByArchitecture(tpl.arch, first, last, role, persona);
    state.freeElements = [];
    state.elementOverrides = { desktop: {}, mobile: {} };
    state.richTextMap = {};
    state.inlineTextMap = {};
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
    state.richTextMap = {};
    state.inlineTextMap = {};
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
    if (tpl.arch === "terminal-cli") {
      return `<div style="display:flex;flex-direction:column;gap:5px;flex:1;margin-top:8px;padding:8px;border-radius:6px;background:#09120E;border:1px solid rgba(34,197,94,.4);font-family:monospace;font-size:9px;color:#4ADE80">
        <div>$ whoami</div>
        <div style="opacity:.75">&gt; ${escapeHtml(tpl.person[0].toLowerCase())}.sys :: ok</div>
        <div style="height:4px;width:48%;background:#22C55E;border-radius:2px;margin-top:2px"></div>
      </div>`;
    }
    if (tpl.arch === "brutal-zine") {
      return `<div style="display:grid;grid-template-columns:1.2fr 0.8fr;gap:6px;flex:1;margin-top:8px">
        <div style="background:${fg};border:2px solid #111;box-shadow:3px 3px 0 #111;border-radius:3px"></div>
        <div style="background:#FF3D7F;border:2px solid #111;box-shadow:3px 3px 0 #111;border-radius:3px"></div>
      </div>`;
    }
    if (tpl.arch === "zen-minimal") {
      return `<div style="display:grid;grid-template-columns:14px 1fr;gap:8px;flex:1;margin-top:8px;align-items:stretch">
        <div style="border-right:1px solid rgba(31,29,26,.22);display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:2px"><span style="width:9px;height:9px;background:${fg};display:block"></span></div>
        <div style="display:grid;grid-template-columns:1.2fr 0.8fr;gap:6px"><div style="background:rgba(31,29,26,.08)"></div><div style="background:rgba(31,29,26,.16)"></div></div>
      </div>`;
    }
    if (tpl.arch === "polaroid-board") {
      return `<div style="display:flex;gap:8px;justify-content:center;align-items:center;flex:1;margin-top:8px">
        <div style="width:42px;height:48px;background:#FFF;padding:4px 4px 12px;box-shadow:0 4px 10px rgba(0,0,0,.14);transform:rotate(-7deg)"><div style="height:100%;background:#D6CFC7"></div></div>
        <div style="width:42px;height:48px;background:#FFF;padding:4px 4px 12px;box-shadow:0 4px 10px rgba(0,0,0,.14);transform:rotate(5deg)"><div style="height:100%;background:${fg};opacity:.55"></div></div>
      </div>`;
    }
    if (tpl.arch === "cyber-hud") {
      return `<div style="display:grid;grid-template-columns:1.3fr 0.7fr;gap:6px;flex:1;margin-top:8px;padding:6px;border:1px solid rgba(0,240,181,.35);background:#080D18">
        <div style="display:flex;flex-direction:column;gap:4px;justify-content:center"><div style="height:5px;width:72%;background:#00F0B5"></div><div style="height:4px;width:50%;background:#38BDF8;opacity:.6"></div></div>
        <div style="border:1px solid rgba(56,189,248,.45);background:rgba(0,240,181,.08)"></div>
      </div>`;
    }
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
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            ${
              tpl.persona?.portrait
                ? `<img src="${tpl.persona.portrait}" alt="${escapeHtml(tpl.person[0])}" style="width:34px;height:34px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1px solid rgba(128,128,128,.3)" />`
                : ""
            }
            <div style="min-width:0">
              <h4>${escapeHtml(tpl.name)}</h4>
              <p>${escapeHtml(tpl.subtitle)}</p>
            </div>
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
    state.surprisePrefs.layout = pick(["terminal-cli", "brutal-zine", "zen-minimal", "polaroid-board", "cyber-hud", "gallery-deck", "bento", "retro-os", "broadsheet", "liquid-glass", "sidebar", "swiss-index", "masonry", "dual-split"]);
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
    const layouts = ["terminal-cli", "brutal-zine", "zen-minimal", "polaroid-board", "cyber-hud", "gallery-deck", "bento", "retro-os", "broadsheet", "liquid-glass", "sidebar", "swiss-index", "masonry", "dual-split"];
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
  let suppressSectionDrawerClickUntil = 0;

  function insertNewSectionAtTarget(type, dropTarget) {
    window.__pfStudio?.recordHistory?.();
    if (!dropTarget || dropTarget.kind === "canvas") {
      addSectionToPage(type);
      return;
    }
    if (dropTarget.kind === "slot") {
      insertSectionBeside(dropTarget.afterId, type, dropTarget.remSpan);
      return;
    }
    if (dropTarget.kind === "section") {
      const target = state.sections.find((s) => s.id === dropTarget.targetId);
      if (!target) {
        addSectionToPage(type);
        return;
      }
      const sec = createSection(type);
      const targetIdx = state.sections.indexOf(target);
      if ((dropTarget.zone === "left" || dropTarget.zone === "right") && isSplittableSection(sec) && isSplittableSection(target)) {
        const tSpan = getSectionSpan(target);
        if (tSpan >= 12) {
          target.data.colSpan = 6;
          sec.data.colSpan = 6;
        } else if (tSpan >= 7) {
          sec.data.colSpan = 12 - tSpan;
        } else {
          target.data.colSpan = 6;
          sec.data.colSpan = 6;
        }
        const at = dropTarget.zone === "left" ? targetIdx : targetIdx + 1;
        state.sections.splice(at, 0, sec);
      } else {
        const at = dropTarget.zone === "top" ? targetIdx : targetIdx + 1;
        state.sections.splice(at, 0, sec);
      }
      state.selectedId = sec.id;
      setViewport("edit");
      renderPortfolio();
      window.__pfStudio?.recordHistory?.();
    }
  }

  function buildSectionDragPreviewGhost(label, secType) {
    const ghost = document.createElement("div");
    ghost.className = "comp-drag-ghost sec-preview-drag-ghost";
    const head = `<div class="sec-preview-drag-head"><span class="comp-ghost-badge" style="background:#4E7276">+</span><span>${escapeHtml(label)}</span></div>`;

    if (secType) {
      const previewSec = createSection(secType);
      const html = renderSectionContent(previewSec);
      const frame = document.createElement("div");
      frame.className = "sec-preview-drag-frame";

      const innerCanvas = document.createElement("div");
      innerCanvas.className = "pf-canvas sec-preview-drag-canvas";
      innerCanvas.dataset.font = pfCanvas.dataset.font || state.theme.font || "editorial";
      innerCanvas.dataset.surface = pfCanvas.dataset.surface || state.theme.surfaceStyle || "hairline";
      innerCanvas.dataset.headingStyle = pfCanvas.dataset.headingStyle || state.theme.headingStyle || "clean";
      const cs = window.getComputedStyle(pfCanvas);
      [
        "--pf-bg",
        "--pf-surface",
        "--pf-header-bg",
        "--pf-text",
        "--pf-muted",
        "--pf-accent",
        "--pf-on-accent",
        "--pf-first-name",
        "--pf-border",
        "--pf-radius",
        "--pf-font-body",
        "--pf-font-heading",
        "--pf-font-serif",
      ].forEach((prop) => {
        const val = pfCanvas.style.getPropertyValue(prop) || cs.getPropertyValue(prop);
        if (val) innerCanvas.style.setProperty(prop, val.trim());
      });
      innerCanvas.innerHTML = html;
      innerCanvas.querySelectorAll("[contenteditable]").forEach((n) => n.removeAttribute("contenteditable"));
      frame.appendChild(innerCanvas);
      ghost.innerHTML = head;
      ghost.appendChild(frame);
      return ghost;
    }

    ghost.innerHTML = head;
    return ghost;
  }

  function bindSectionDrawerDrag(btn, { label, secType = null, onDropTarget }) {
    btn.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      const startX = e.clientX;
      const startY = e.clientY;
      let dragging = false;
      let ghost = null;
      let dropTarget = null;

      const cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        if (ghost) {
          ghost.remove();
          ghost = null;
        }
        pfCanvas.classList.remove("is-comp-drop-ready");
        clearSectionDragIndicators();
      };

      const onMove = (ev) => {
        if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
        if (!dragging) {
          dragging = true;
          ghost = buildSectionDragPreviewGhost(label, secType);
          document.body.appendChild(ghost);
        }
        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;

        const vp = document.getElementById("canvasViewport");
        if (vp) {
          const vr = vp.getBoundingClientRect();
          if (ev.clientY < vr.top + 60) vp.scrollTop -= 14;
          else if (ev.clientY > vr.bottom - 60) vp.scrollTop += 14;
        }

        sectionsRoot.querySelectorAll("[data-drop-zone]").forEach((el) => el.removeAttribute("data-drop-zone"));
        sectionsRoot.querySelectorAll(".is-drop-active").forEach((el) => el.classList.remove("is-drop-active"));
        pfCanvas.classList.remove("is-comp-drop-ready");
        dropTarget = null;

        const hitEls = document.elementsFromPoint(ev.clientX, ev.clientY);
        const slotEl = hitEls.find((el) => el.classList?.contains("pf-split-slot"));
        if (slotEl && slotEl.dataset.slotAfter) {
          slotEl.classList.add("is-drop-active");
          dropTarget = {
            kind: "slot",
            afterId: slotEl.dataset.slotAfter,
            remSpan: Number(slotEl.dataset.slotRem) || 6,
          };
          return;
        }

        const targetWrap = hitEls.find((el) => el.classList?.contains("pf-section-wrap") && el.dataset.secId);
        if (targetWrap) {
          const targetSec = state.sections.find((s) => s.id === targetWrap.dataset.secId);
          if (targetSec) {
            const rect = targetWrap.getBoundingClientRect();
            const relX = (ev.clientX - rect.left) / Math.max(1, rect.width);
            const relY = (ev.clientY - rect.top) / Math.max(1, rect.height);
            let zone = "bottom";
            if (!isSplittableSection(targetSec)) {
              zone = relY < 0.5 ? "top" : "bottom";
            } else if (relY < 0.22) zone = "top";
            else if (relY > 0.78) zone = "bottom";
            else if (relX < 0.48) zone = "left";
            else zone = "right";
            targetWrap.dataset.dropZone = zone;
            dropTarget = { kind: "section", targetId: targetSec.id, zone };
            return;
          }
        }

        const cr = pfCanvas.getBoundingClientRect();
        if (ev.clientX >= cr.left && ev.clientX <= cr.right && ev.clientY >= cr.top && ev.clientY <= cr.bottom) {
          pfCanvas.classList.add("is-comp-drop-ready");
          dropTarget = { kind: "canvas" };
        }
      };

      const onUp = () => {
        const wasDragging = dragging;
        const chosen = dropTarget;
        cleanup();
        if (!wasDragging) return;
        suppressSectionDrawerClickUntil = Date.now() + 350;
        if (chosen) onDropTarget(chosen);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
  }

  document.querySelectorAll("[data-add-section]").forEach((b) => {
    const secType = b.dataset.addSection;
    const titleText = b.querySelector("strong")?.textContent?.trim() || secType;
    b.addEventListener("click", () => {
      if (Date.now() < suppressSectionDrawerClickUntil) return;
      addSectionToPage(secType);
    });
    bindSectionDrawerDrag(b, {
      label: `Drop ${titleText}`,
      secType,
      onDropTarget: (target) => insertNewSectionAtTarget(secType, target),
    });
  });

  document.querySelectorAll("[data-quick-section]").forEach((b) => b.addEventListener("click", () => addSectionToPage(b.dataset.quickSection)));

  document.querySelectorAll("[data-add-split]").forEach((b) => {
    const preset = b.dataset.addSplit;
    const titleText = b.querySelector("strong")?.textContent?.trim() || "Split Row";
    const runPreset = () => {
      if (preset === "work-about") addSplitRowPreset("projects", "about", 7, 5);
      else if (preset === "about-skills") addSplitRowPreset("about", "skills", 6, 6);
      else if (preset === "exp-certs") addSplitRowPreset("experience", "certifications", 7, 5);
      else if (preset === "blank-pair") addSplitRowPreset("blank-half", "blank-half", 6, 6);
      else addSplitRowPreset("projects", null, 7, 5);
    };
    b.addEventListener("click", () => {
      if (Date.now() < suppressSectionDrawerClickUntil) return;
      runPreset();
    });
    bindSectionDrawerDrag(b, {
      label: `Drop ${titleText}`,
      onDropTarget: () => runPreset(),
    });
  });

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
      root.querySelectorAll(".sec-toolbar, .pf-split-slot, .pf-blank-adder, .pf-blk-rm, .pf-upload-overlay, .el-handle, .el-lock-badge, .el-quick-bar, .icon-linked-badge").forEach((n) => n.remove());
      root.querySelectorAll(".pf-split-row").forEach((row) => {
        const cols = row.querySelectorAll(":scope > .pf-section-wrap");
        if (cols.length === 1) {
          cols[0].style.setProperty("--pf-col-span", "12");
        }
      });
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

  function serializePortfolioData() {
    return {
      mode: state.mode,
      title: (pageTitleInput?.value || state.title || "My Personal Portfolio").trim(),
      handle: (studioHandle?.value || state.handle || "your-name").trim(),
      paletteKey: state.paletteKey,
      theme: JSON.parse(JSON.stringify(state.theme)),
      sidebarData: JSON.parse(JSON.stringify(state.sidebarData)),
      sections: JSON.parse(JSON.stringify(state.sections)),
      freeElements: JSON.parse(JSON.stringify(state.freeElements)),
      elementOverrides: JSON.parse(JSON.stringify(state.elementOverrides)),
      richTextMap: JSON.parse(JSON.stringify(state.richTextMap || {})),
      inlineTextMap: JSON.parse(JSON.stringify(state.inlineTextMap || {})),
      groups: JSON.parse(JSON.stringify(state.groups)),
      surprisePrefs: JSON.parse(JSON.stringify(state.surprisePrefs)),
    };
  }

  function hydratePortfolioData(record) {
    if (!record) return;
    const saved = record.data && typeof record.data === "object" ? record.data : {};
    const hasContent =
      (Array.isArray(saved.sections) && saved.sections.length > 0) ||
      (Array.isArray(saved.freeElements) && saved.freeElements.length > 0) ||
      Boolean(saved.theme);

    if (hasContent) {
      if (saved.paletteKey && PALETTES[saved.paletteKey]) {
        applyPalette(saved.paletteKey);
      }
      if (saved.theme && typeof saved.theme === "object") {
        Object.assign(state.theme, saved.theme);
      }
      if (saved.sidebarData && typeof saved.sidebarData === "object") {
        Object.assign(state.sidebarData, saved.sidebarData);
      }
      if (saved.surprisePrefs && typeof saved.surprisePrefs === "object") {
        Object.assign(state.surprisePrefs, saved.surprisePrefs);
      }
      state.sections = Array.isArray(saved.sections) ? saved.sections : [];
      state.freeElements = Array.isArray(saved.freeElements) ? saved.freeElements : [];
      state.elementOverrides = saved.elementOverrides || { desktop: {}, mobile: {} };
      state.richTextMap = saved.richTextMap && typeof saved.richTextMap === "object" ? saved.richTextMap : {};
      state.inlineTextMap = saved.inlineTextMap && typeof saved.inlineTextMap === "object" ? saved.inlineTextMap : {};
      state.groups = Array.isArray(saved.groups) ? saved.groups : [];
      state.selectedId = null;
      window.__pfStudio?.clearSelection?.();
      setModeBadge(saved.mode || record.mode || "blank", record.name || "Saved PortForYow");
    } else {
      startFromBlank();
      if (record.theme_bg) state.theme.bg = record.theme_bg;
      if (record.theme_accent) state.theme.accent = record.theme_accent;
      if (record.theme_text) state.theme.text = record.theme_text;
    }

    state.title = record.name || saved.title || "Untitled PortForYow";
    state.handle = record.handle || saved.handle || "my-portfolio";
    if (pageTitleInput) pageTitleInput.value = state.title;
    if (studioHandle) studioHandle.value = state.handle;
    closeLauncher();
    applyThemeToCanvas();
    renderPortfolio();
    window.__pfStudio?.recordHistory?.();
  }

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
    closeLauncher,
    setModeBadge,
    renderPortfolio,
    applyThemeToCanvas,
    serializePortfolioData,
    hydratePortfolioData,
    triggerImageUpload,
    selectSection,
    setSectionSpan,
    pairSectionWithNext,
    splitSectionForBeside,
    unpairSection,
    addSplitRowPreset,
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
    syncInlineRichText: null,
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
  const isEmbed = params.get("embed") === "1";
  const urlId = params.get("id");
  const urlRestore = params.get("restoreDraft") === "1";
  const urlTpl = params.get("template");
  const urlMode = params.get("mode");
  const urlDev = params.get("device");

  if (isEmbed) {
    document.documentElement.dataset.embed = "true";
    studioApp.dataset.embed = "true";
    window.addEventListener("message", (event) => {
      if (event.data && event.data.type === "pf-embed-device") {
        const nextDev = event.data.device === "mobile" ? "mobile" : "desktop";
        setDevice(nextDev);
      }
    });
  }

  if (urlId || urlRestore) {
    // Cloud portfolio or stashed draft will be hydrated by studio-cloud.js
    closeLauncher();
  } else if (urlTpl && TEMPLATES.some((t) => t.id === urlTpl)) {
    applyTemplate(urlTpl);
    if (isEmbed) {
      if (urlDev === "mobile") state.device = "mobile";
      setEditMode("preview");
    }
  } else if (urlTpl) {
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
