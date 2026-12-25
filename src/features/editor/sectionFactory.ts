/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SectionInstance, ShellLayout, SidebarData } from "@/types/editor";
import type { TemplatePersona } from "@/types/template";

export const ROLE_DATA: Record<string, any> = {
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
const nextSecId = () =>
  `sec_${Date.now().toString(36)}_${secIdCounter++}_${Math.random().toString(36).slice(2, 6)}`;

export function generateUniqueSectionId(existingIds: Iterable<string>): string {
  const taken = new Set(existingIds);
  let candidate = nextSecId();
  while (taken.has(candidate)) {
    candidate = nextSecId();
  }
  return candidate;
}

export function createSection(type: string, overrides: Record<string, any> = {}): SectionInstance {
  const r = ROLE_DATA.engineer;
  const defaults: Record<string, any> = {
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

export interface BuiltArchitectureResult {
  sections: SectionInstance[];
  sidebarData: SidebarData;
  shell: ShellLayout;
}

export function buildPortfolioByArchitecture(
  arch: string,
  firstName: string,
  lastName: string,
  roleKey: string,
  persona: TemplatePersona | null = null
): BuiltArchitectureResult {
  let shell: ShellLayout = "standard";
  let sidebarData: SidebarData = {
    monogram: "A",
    name: "Alex Rivera",
    role: "SOFTWARE ENGINEER",
    bio: "",
    availability: "Open to opportunities",
    socials: ["GH", "IN", "DR", "✉"],
  };
  const buildSections = (): SectionInstance[] => {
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
            ? persona.projects.map((p: any, idx: number) => ({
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
                ...persona.projects.map((p: any, idx: number) => ({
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
  sidebarData = {
    monogram: mono,
    portrait,
    name: fullName,
    role: r.subtitle,
    bio: r.shortBio,
    availability,
    socials: ["GH", "IN", "DR", "✉"],
  };

  if (arch === "terminal-cli") {
    shell = "standard";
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
                  (p: any) => `drwxr-xr-x  ${p.title.toLowerCase().replace(/\s+/g, "-")}/   ${p.desc.slice(0, 56)}`
                ),
              },
              {
                cmd: "cat stack.json",
                label: "$ cat stack.json",
                output: [
                  `{ "skills": ${JSON.stringify((r.skills || []).slice(0, 4))},`,
                  `  "tools":  ${JSON.stringify((r.technologies || []).slice(0, 5).map((t: any) => t.name))} }`,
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
    shell = "standard";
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
          : (r.projects || []).slice(0, 3).map((p: any, idx: number) => ({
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
    shell = "standard";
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
          : (r.projects || []).slice(0, 3).map((p: any, idx: number) => ({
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
    shell = "standard";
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
          : (r.projects || []).slice(0, 4).map((p: any, idx: number) => ({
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
    shell = "standard";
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
          : (r.stats || []).slice(0, 3).map((st: any, idx: number) => ({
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
    shell = "standard";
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
        tools: (r.technologies || []).slice(0, 6).map((t: any) => t.glyph),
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
    shell = "standard";
    return [
      createSection("os-desktop", {
        osName: `${firstName.toUpperCase()}_OS v2.6`,
        portrait,
        readmeTitle: `Hello, I'm ${fullName}.`,
        readmeBody: r.shortBio,
        readmeTag: `STATUS: ${availability.toUpperCase()}`,
        folders: (r.projects || []).map((p: any, idx: number) => ({
          name: `0${idx + 1}_${p.title.toLowerCase().replace(/\s+/g, "_")}/`,
          meta: (p.tags || []).join(" • "),
        })),
        toolkit: (r.technologies || []).slice(0, 6).map((t: any) => t.name),
        contactEmail: email,
      }),
      createSection("projects", { headingFirst: "App", headingSecond: "Inspector", variant: "accordion", openIdx: 0, items: JSON.parse(JSON.stringify(r.projects)) }),
      createSection("experience", { headingFirst: "Changelog &", headingSecond: "Git History", variant: "git-log", items: JSON.parse(JSON.stringify(r.experience)) }),
      createSection("contact", { headingFirst: "Send", headingSecond: "Postcard", variant: "postcard", ...contactOverrides }),
    ];
  }

  if (arch === "broadsheet") {
    shell = "standard";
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
    shell = "standard";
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
      createSection("services", { tools: (r.technologies || []).slice(0, 6).map((t: any) => t.glyph) }),
      createSection("experience", { headingFirst: "Experience", headingSecond: "Roadmap", variant: "roadmap", items: JSON.parse(JSON.stringify(r.experience)) }),
      createSection("contact", { headingFirst: "Get in", headingSecond: "Touch", variant: "bento-cta", ...contactOverrides }),
    ];
  }

  if (arch === "bento") {
    shell = "standard";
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
    shell = "sidebar";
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
    shell = "standard";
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
    shell = "standard";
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
    shell = "standard";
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
  shell = "standard";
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
  };
  const sections = buildSections();
  return { sections, sidebarData, shell };
}
