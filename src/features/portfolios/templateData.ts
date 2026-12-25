import type { PortfolioTemplate } from "@/types/template";

export const PORTFORYOW_PHOTOS: Record<string, string> = {
  "alex": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "nino": "https://images.unsplash.com/photo-1519244703995-f4e0f30006d5?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "leo": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "maya": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "aria": "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "kai": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "ren": "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "sam": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "clara": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "zara": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "devon": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "mina": "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "haruka": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "camille": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
  "tarek": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&crop=faces&w=480&h=480&q=80"
};

export const PORTFORYOW_COVERS: Record<string, string> = {
  "arch1": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80",
  "arch2": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
  "arch3": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
  "arch4": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80"
};

export const TEMPLATE_CATALOG: PortfolioTemplate[] = [
  {
    "id": "terminal-cli",
    "name": "Terminal CLI Shell",
    "styleBadge": "Interactive Unix Terminal",
    "inspiredBy": "Open-source Unix & Astro Terminal portfolios",
    "disciplines": [
      "engineering",
      "experimental"
    ],
    "studioCategory": "dev",
    "arch": "terminal-cli",
    "paletteKey": "terminal",
    "font": "tech",
    "headingFont": "'JetBrains Mono', monospace",
    "bodyFont": "'IBM Plex Mono', monospace",
    "surface": "hairline",
    "headingStyle": "ruled",
    "radius": "8px",
    "showcaseSpan": "span-7",
    "persona": {
      "firstName": "Devon",
      "lastName": "Brooks",
      "handle": "devon-brooks",
      "roleKey": "engineer",
      "roleTitle": "Systems & Security Engineer",
      "location": "Seattle, WA",
      "email": "devon@kernel-lab.dev",
      "phone": "+1 (206) 555-0194",
      "availability": "Open to staff systems roles",
      "portrait": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Zero-trust daemons & sub-millisecond Rust runtimes.",
      "shortBio": "Low-level systems engineer writing eBPF telemetry collectors, WebAssembly sandboxes, and resilient Unix developer tooling.",
      "bio1": "I build verifiable systems software in Rust, C, and Go — focusing on Linux observability, packet inspection, and fast CLI workflows.",
      "bio2": "Previously architected edge proxy pipelines handling 4M requests/sec with deterministic memory footprints and open-source audit logs.",
      "quote": "“Good tooling gets out of your way and tells you the truth in 12 milliseconds.”",
      "aboutQuote": "Reliability isn't an afterthought — it's the interface.",
      "identities": [
        "Systems Engineer",
        "Rust Maintainer",
        "Security Researcher",
        "CLI Crafter"
      ],
      "stats": [
        {
          "val": "7+",
          "label": "Yrs Systems"
        },
        {
          "val": "14k★",
          "label": "GitHub Stars"
        },
        {
          "val": "0.4ms",
          "label": "P99 Latency"
        }
      ],
      "terminalHost": "devon@seattle-box",
      "terminalUptime": "up 412 days, 06:18",
      "terminalCommands": [
        {
          "cmd": "whoami",
          "label": "$ whoami",
          "output": [
            "devon.brooks :: Principal Systems & Security Engineer",
            "location     :: Seattle, WA (UTC-8)",
            "focus        :: Rust · eBPF · Linux Kernel · Zero-Trust CLIs",
            "status       :: [OK] Accepting advisory & OSS collaborations"
          ]
        },
        {
          "cmd": "ls projects/",
          "label": "$ ls projects/",
          "output": [
            "drwxr-xr-x  tracegrid/     eBPF live syscall visualizer (Rust, 6.2k★)",
            "drwxr-xr-x  vault-sh/      Zero-trust SSH ephemeral certs (Go)",
            "drwxr-xr-x  wasm-cage/     Micro-VM sandbox for edge plugins (C/Rust)",
            "drwxr-xr-x  dot-dotfiles/  Minimal tmux + neovim dev environment"
          ]
        },
        {
          "cmd": "cat stack.json",
          "label": "$ cat stack.json",
          "output": [
            "{ \"languages\": [\"Rust\", \"Go\", \"C\", \"TypeScript\", \"Bash\"],",
            "  \"kernel\":    [\"eBPF\", \"io_uring\", \"Namespaces\", \"WireGuard\"],",
            "  \"editor\":    \"Neovim + tmux\", \"shell\": \"zsh 5.9\" }"
          ]
        }
      ],
      "projects": [
        {
          "title": "TRACEGRID EBPF",
          "role": "Creator & Maintainer",
          "desc": "Real-time Linux syscall and network latency profiler rendered straight in the terminal with zero overhead.",
          "tags": [
            "Rust",
            "eBPF",
            "Linux"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "VAULT-SH PROXY",
          "role": "Security Architect",
          "desc": "Short-lived SSH certificate broker replacing static bastion keys across 900+ production nodes.",
          "tags": [
            "Go",
            "mTLS",
            "CLI"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "WASM-CAGE RUNTIME",
          "role": "Lead Engineer",
          "desc": "Deterministic WebAssembly plugin isolator executing untrusted customer filters under 1.2ms cold start.",
          "tags": [
            "Rust",
            "WASM",
            "Security"
          ],
          "status": "dev",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2024 — PRESENT",
          "role": "Staff Systems Engineer",
          "org": "Bastion Edge Systems",
          "desc": "Designed the eBPF telemetry plane and zero-downtime edge proxy serving 4M req/s globally.",
          "tags": [
            "Rust",
            "eBPF",
            "Kubernetes"
          ]
        },
        {
          "period": "2021 — 2024",
          "role": "Senior Infrastructure Engineer",
          "org": "Cascade Cloud",
          "desc": "Built internal CLI deployment suites and hardened container runtimes across multi-region clusters.",
          "tags": [
            "Go",
            "Linux",
            "WireGuard"
          ]
        }
      ],
      "skills": [
        "RUST SYSTEMS",
        "LINUX EBPF",
        "ZERO-TRUST AUTH",
        "DISTRIBUTED PROXIES",
        "WEBASSEMBLY",
        "CLI ERGONOMICS"
      ],
      "technologies": [
        {
          "glyph": "RS",
          "name": "RUST"
        },
        {
          "glyph": "GO",
          "name": "GOLANG"
        },
        {
          "glyph": "LX",
          "name": "LINUX"
        },
        {
          "glyph": "EB",
          "name": "EBPF"
        },
        {
          "glyph": "DK",
          "name": "DOCKER"
        },
        {
          "glyph": "SH",
          "name": "BASH"
        }
      ]
    }
  },
  {
    "id": "neo-brutal-zine",
    "name": "Neo-Brutalist Zine",
    "styleBadge": "Hard-Offset Sticker Grid",
    "inspiredBy": "Open-source Neo-Brutalist & raw zine templates",
    "disciplines": [
      "creative",
      "experimental"
    ],
    "studioCategory": "creative",
    "arch": "brutal-zine",
    "paletteKey": "brutal",
    "font": "expressive",
    "headingFont": "'Syne', sans-serif",
    "bodyFont": "'Space Mono', monospace",
    "surface": "brutal",
    "headingStyle": "ruled",
    "radius": "4px",
    "showcaseSpan": "span-5",
    "persona": {
      "firstName": "Mina",
      "lastName": "Morales",
      "handle": "mina-morales",
      "roleKey": "creative",
      "roleTitle": "Creative Technologist & WebGL Artist",
      "location": "Mexico City, MX",
      "email": "mina@hyperpop.work",
      "phone": "+52 55 4120 8890",
      "availability": "Booking Q2 experiments",
      "portrait": "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "LOUD INTERFACES FOR BRAVE BRANDS.",
      "shortBio": "Creative technologist mashing raw Swiss grids, WebGL shaders, and kinetic typography into unforgettable web playgrounds.",
      "bio1": "I build expressive campaign sites, interactive album launches, and tactile web toys that refuse to look like another SaaS template.",
      "bio2": "Rooted in Mexico City's independent print zine scene, my work fuses bold graphic contrast with 60fps browser engineering.",
      "quote": "“Polite websites are forgotten by Tuesday. Build something people screenshot.”",
      "aboutQuote": "Contrast, rhythm, and joyful chaos make the web feel alive again.",
      "identities": [
        "Creative Coder",
        "WebGL Artist",
        "Zine Designer",
        "Shader Tinkerer"
      ],
      "stats": [
        {
          "val": "31",
          "label": "Wild Launches"
        },
        {
          "val": "6×",
          "label": "Site of Day"
        },
        {
          "val": "60fps",
          "label": "WebGL Craft"
        }
      ],
      "brutalStickers": [
        "CDMX ★ REMOTE",
        "WEBGL + THREE.JS",
        "OPEN FOR COMMISSIONS",
        "NO BORING GRIDS"
      ],
      "brutalCards": [
        {
          "num": "01",
          "tag": "WEBGL TOY",
          "title": "SYNTH-POSTER 99",
          "desc": "Browser drum machine that prints brutalist gig posters as you jam."
        },
        {
          "num": "02",
          "tag": "CAMPAIGN",
          "title": "SONORA RADIO LIVE",
          "desc": "Audio-reactive live stream stage with kinetic sticker chat."
        },
        {
          "num": "03",
          "tag": "TYPE TOOL",
          "title": "KINETIC STAMP",
          "desc": "Variable font distortion playground exported straight to SVG."
        }
      ],
      "projects": [
        {
          "title": "SYNTH-POSTER 99",
          "role": "Creative Coder",
          "desc": "WebAudio sequencer paired with a procedural risograph poster generator.",
          "tags": [
            "WebAudio",
            "Canvas",
            "SVG"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "SONORA RADIO LIVE",
          "role": "Lead Interactive Dev",
          "desc": "Full-screen festival broadcast experience with real-time GLSL audio shaders.",
          "tags": [
            "Three.js",
            "GLSL",
            "React"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "KINETIC STAMP LAB",
          "role": "Toolmaker",
          "desc": "Open-source variable typography toy for graphic designers and indie labels.",
          "tags": [
            "TypeScript",
            "WebGL"
          ],
          "status": "dev",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2024 — PRESENT",
          "role": "Independent Creative Technologist",
          "org": "Hyperpop Studio",
          "desc": "Directing interactive launches for record labels, museums, and design festivals across LATAM and Europe.",
          "tags": [
            "Three.js",
            "GSAP",
            "Art Direction"
          ]
        },
        {
          "period": "2022 — 2024",
          "role": "Interactive Developer",
          "org": "Norte Digital",
          "desc": "Engineered WebGL product reveals and experimental microsites with 98+ Lighthouse performance.",
          "tags": [
            "JavaScript",
            "WebGL",
            "CSS"
          ]
        }
      ],
      "skills": [
        "GLSL SHADERS",
        "CREATIVE CODING",
        "KINETIC TYPE",
        "WEBAUDIO API",
        "BRAND PLAYGROUNDS",
        "RISOGRAPH PRINT"
      ],
      "technologies": [
        {
          "glyph": "3D",
          "name": "THREE.JS"
        },
        {
          "glyph": "GL",
          "name": "GLSL"
        },
        {
          "glyph": "GS",
          "name": "GSAP"
        },
        {
          "glyph": "TS",
          "name": "TYPESCRIPT"
        },
        {
          "glyph": "SV",
          "name": "SVG ART"
        },
        {
          "glyph": "BL",
          "name": "BLENDER"
        }
      ]
    }
  },
  {
    "id": "wabi-sabi-zen",
    "name": "Wabi-Sabi Zen",
    "styleBadge": "Washi Paper + Vertical Marginalia",
    "inspiredBy": "Japanese architectural monographs & Astro Paper minimalism",
    "disciplines": [
      "editorial",
      "creative"
    ],
    "studioCategory": "editorial",
    "arch": "zen-minimal",
    "paletteKey": "wabi",
    "font": "atelier",
    "headingFont": "'Cormorant Garamond', Georgia, serif",
    "bodyFont": "'Plus Jakarta Sans', sans-serif",
    "surface": "hairline",
    "headingStyle": "clean",
    "radius": "4px",
    "showcaseSpan": "span-5",
    "persona": {
      "firstName": "Haruka",
      "lastName": "Takahashi",
      "handle": "haruka-takahashi",
      "roleKey": "designer",
      "roleTitle": "Spatial Architect & Object Designer",
      "location": "Kyoto, Japan",
      "email": "haruka@kanso-arch.jp",
      "phone": "+81 75-555-0148",
      "availability": "Accepting 2026 commissions",
      "portrait": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Architecture shaped by silence, timber, and shadow.",
      "shortBio": "Kyoto-based spatial architect designing calm residential pavilions, cedar acoustics, and tactile lighting objects.",
      "bio1": "My studio explores the quiet interval (ma) between raw material and daylight — crafting spaces that age with grace over decades.",
      "bio2": "From small-footprint tea rooms in Kyoto to gallery exhibitions in Zurich, every commission begins with hand-drawn light studies.",
      "quote": "“Empty space is not absence; it is where light and breath arrive.”",
      "aboutQuote": "Restraint reveals the grain of wood, stone, and quiet living.",
      "identities": [
        "Spatial Architect",
        "Object Designer",
        "Material Researcher",
        "Exhibition Curator"
      ],
      "stats": [
        {
          "val": "19",
          "label": "Built Works"
        },
        {
          "val": "Kyoto",
          "label": "Home Studio"
        },
        {
          "val": "3",
          "label": "Monographs"
        }
      ],
      "zenVertical": "間 · KANSO ARCHITECTURAL MONOGRAPH · 京都",
      "zenStamp": "高橋",
      "zenStudies": [
        {
          "num": "I",
          "title": "Kamo River Tea Pavilion",
          "meta": "Cedar & Lime Plaster · 2026",
          "image": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80"
        },
        {
          "num": "II",
          "title": "Shizuka Reading House",
          "meta": "Exposed Concrete & Ash · 2025",
          "image": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80"
        },
        {
          "num": "III",
          "title": "Akari Paper Sconce Series",
          "meta": "Mino Washi & Brass · 2025",
          "image": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80"
        }
      ],
      "projects": [
        {
          "title": "KAMO RIVER PAVILION",
          "role": "Principal Architect",
          "desc": "Single-story cedar timber tea sanctuary framed around a moss courtyard and seasonal rainwater basin.",
          "tags": [
            "Architecture",
            "Timber",
            "Kyoto"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "SHIZUKA READING HOUSE",
          "role": "Lead Spatial Designer",
          "desc": "Private acoustic library and light well built for a botanical archivist in northern Kyoto.",
          "tags": [
            "Interiors",
            "Daylight",
            "Stone"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "MINO WASHI LAMP 04",
          "role": "Object Designer",
          "desc": "Hand-folded mulberry paper luminaire casting soft dusk gradients across plaster walls.",
          "tags": [
            "Industrial",
            "Craft",
            "Lighting"
          ],
          "status": "dev",
          "image": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80"
        }
      ],
      "experience": [
        {
          "period": "2023 — PRESENT",
          "role": "Founder & Principal Architect",
          "org": "Kanso Atelier Kyoto",
          "desc": "Directing residential architecture, gallery scenography, and bespoke furniture editions.",
          "tags": [
            "Architecture",
            "Timber",
            "Scenography"
          ]
        },
        {
          "period": "2019 — 2023",
          "role": "Senior Project Architect",
          "org": "Sora & Partners Tokyo",
          "desc": "Led museum interior renovations and timber pavilion bids across Japan and Switzerland.",
          "tags": [
            "CAD",
            "Lighting",
            "Exhibitions"
          ]
        }
      ],
      "skills": [
        "SPATIAL ARCHITECTURE",
        "DAYLIGHT MODELING",
        "TIMBER JOINERY",
        "OBJECT DESIGN",
        "EXHIBITION CURATION",
        "MATERIAL ARCHIVE"
      ],
      "technologies": [
        {
          "glyph": "RH",
          "name": "RHINO 3D"
        },
        {
          "glyph": "GH",
          "name": "GRASSHOPPER"
        },
        {
          "glyph": "CA",
          "name": "AUTOCAD"
        },
        {
          "glyph": "VR",
          "name": "V-RAY"
        },
        {
          "glyph": "ID",
          "name": "INDESIGN"
        },
        {
          "glyph": "WD",
          "name": "WOODCRAFT"
        }
      ]
    }
  },
  {
    "id": "polaroid-studio",
    "name": "Polaroid Scrapbook",
    "styleBadge": "Tilted Polaroid Photo Desk",
    "inspiredBy": "Open-source Framer Motion Polaroid & tactile scrapbook portfolios",
    "disciplines": [
      "creative",
      "experimental"
    ],
    "studioCategory": "creative",
    "arch": "polaroid-board",
    "paletteKey": "polaroid",
    "font": "warm",
    "headingFont": "'Fraunces', Georgia, serif",
    "bodyFont": "'DM Sans', sans-serif",
    "surface": "elevated",
    "headingStyle": "gallery",
    "radius": "10px",
    "showcaseSpan": "span-7",
    "persona": {
      "firstName": "Camille",
      "lastName": "Laurent",
      "handle": "camille-laurent",
      "roleKey": "creative",
      "roleTitle": "Analog Photographer & Set Stylist",
      "location": "Lyon, France",
      "email": "camille@atelier-argentique.fr",
      "phone": "+33 6 12 48 90 33",
      "availability": "Booking editorial shoots",
      "portrait": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Sun-bleached film frames & tactile set stories.",
      "shortBio": "Shooting medium-format campaigns, intimate artist portraits, and handmade zines on 120mm Kodak Portra across Europe.",
      "bio1": "Every commission starts in my darkroom notebook — pinning fabric swatches, Polaroid test shots, and natural-light location scouts.",
      "bio2": "I collaborate with independent fashion houses, ceramicists, and record labels who value grain, warmth, and unhurried presence.",
      "quote": "“A photograph should feel like a postcard you kept inside a favorite book.”",
      "aboutQuote": "Real texture outlives every digital filter.",
      "identities": [
        "Film Photographer",
        "Set Stylist",
        "Darkroom Printer",
        "Zine Maker"
      ],
      "stats": [
        {
          "val": "120mm",
          "label": "Medium Format"
        },
        {
          "val": "42",
          "label": "Print Covers"
        },
        {
          "val": "8",
          "label": "Solo Zines"
        }
      ],
      "polaroids": [
        {
          "caption": "Morning light, Arles '26",
          "tag": "PORTRA 400",
          "image": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80",
          "tilt": "-3.5deg"
        },
        {
          "caption": "Self-portrait on studio set",
          "tag": "POLAROID SX-70",
          "image": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
          "tilt": "2.2deg"
        },
        {
          "caption": "Maison Lin autumn lookbook",
          "tag": "120MM FILM",
          "image": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
          "tilt": "-1.8deg"
        },
        {
          "caption": "Glass & shadows, Marseille",
          "tag": "ILFORD HP5",
          "image": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
          "tilt": "3.4deg"
        }
      ],
      "projects": [
        {
          "title": "MAISON LIN AUTUMN '26",
          "role": "Photographer & Stylist",
          "desc": "28-page tactile lookbook shot entirely on Hasselblad 500C/M in southern France.",
          "tags": [
            "120mm Film",
            "Lookbook",
            "Styling"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "CERAMICS OF LYON",
          "role": "Art Director",
          "desc": "Intimate studio monograph documenting twelve independent stoneware makers.",
          "tags": [
            "Portrait",
            "Editorial",
            "Print"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "BLUE HOUR POSTCARDS",
          "role": "Author & Printer",
          "desc": "Limited hand-numbered box set of 24 silver-gelatin coastal prints.",
          "tags": [
            "Darkroom",
            "Zine"
          ],
          "status": "dev",
          "image": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80"
        }
      ],
      "experience": [
        {
          "period": "2023 — PRESENT",
          "role": "Independent Photographer & Stylist",
          "org": "Atelier Argentique",
          "desc": "Shooting analog campaigns, album sleeves, and editorial essays for European independent brands.",
          "tags": [
            "Medium Format",
            "Set Design",
            "Print"
          ]
        },
        {
          "period": "2020 — 2023",
          "role": "Photo Assistant & Printer",
          "org": "Studio Lumière Paris",
          "desc": "Managed darkroom C-prints and lighting rigs for fashion week lookbooks.",
          "tags": [
            "Darkroom",
            "Lighting",
            "Editorial"
          ]
        }
      ],
      "skills": [
        "MEDIUM FORMAT FILM",
        "SET STYLING",
        "DARKROOM PRINTING",
        "EDITORIAL PORTRAITURE",
        "COLOR TIMING",
        "BOOK DESIGN"
      ],
      "technologies": [
        {
          "glyph": "HB",
          "name": "HASSELBLAD"
        },
        {
          "glyph": "LR",
          "name": "LIGHTROOM"
        },
        {
          "glyph": "C1",
          "name": "CAPTURE ONE"
        },
        {
          "glyph": "PS",
          "name": "PHOTOSHOP"
        },
        {
          "glyph": "ID",
          "name": "INDESIGN"
        },
        {
          "glyph": "SX",
          "name": "POLAROID"
        }
      ]
    }
  },
  {
    "id": "cyber-hud",
    "name": "Cyber-Grid Telemetry",
    "styleBadge": "Industrial HUD + Vector Specs",
    "inspiredBy": "Open-source cybr-ui & industrial telemetry portfolios",
    "disciplines": [
      "engineering",
      "experimental"
    ],
    "studioCategory": "dev",
    "arch": "cyber-hud",
    "paletteKey": "cyber",
    "font": "tech",
    "headingFont": "'Unbounded', sans-serif",
    "bodyFont": "'JetBrains Mono', monospace",
    "surface": "hairline",
    "headingStyle": "ruled",
    "radius": "4px",
    "showcaseSpan": "span-6",
    "persona": {
      "firstName": "Tarek",
      "lastName": "Haddad",
      "handle": "tarek-haddad",
      "roleKey": "data",
      "roleTitle": "AI Systems & Graphics Engineer",
      "location": "Berlin, Germany",
      "email": "tarek@vector-mesh.ai",
      "phone": "+49 30 5557 8210",
      "availability": "SYS.ONLINE // Q2 RESEARCH",
      "portrait": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "REAL-TIME NEURAL RENDERING & GPU PIPELINES.",
      "shortBio": "Building Gaussian splat engines, WebGPU inference kernels, and high-throughput spatial robotics visualizers in Berlin.",
      "bio1": "I bridge machine learning research and real-time computer graphics — turning multi-gigabyte neural fields into interactive 120fps web experiences.",
      "bio2": "Previously built simulation dashboards and CUDA optimization passes for autonomous perception teams across Europe.",
      "quote": "“When compute meets visual craft, complex math becomes immediately intuitive.”",
      "aboutQuote": "Every frame is a tight budget of precision and beauty.",
      "identities": [
        "AI Systems Engineer",
        "WebGPU Developer",
        "Graphics Researcher",
        "CUDA Optimizer"
      ],
      "stats": [
        {
          "val": "120fps",
          "label": "WebGPU Render"
        },
        {
          "val": "8",
          "label": "Papers & Patents"
        },
        {
          "val": "3.4×",
          "label": "Kernel Speedup"
        }
      ],
      "hudCoords": "52.5200° N, 13.4050° E",
      "hudBuild": "BUILD // V4.8.2-GPU",
      "hudMetrics": [
        {
          "code": "GPU.01",
          "label": "GAUSSIAN SPLAT ENGINE",
          "val": "120 FPS @ 4K"
        },
        {
          "code": "ML.02",
          "label": "ONNX WEBGPU RUNTIME",
          "val": "4.1ms INFER"
        },
        {
          "code": "SIM.03",
          "label": "LIDAR POINT CLOUD UI",
          "val": "18M PTS/SEC"
        }
      ],
      "projects": [
        {
          "title": "VECTORMESH WEBGPU",
          "role": "Principal Graphics Dev",
          "desc": "Browser-native 3D Gaussian Splatting viewer streaming 6M primitives at 120fps via WGSL compute shaders.",
          "tags": [
            "WebGPU",
            "WGSL",
            "Rust"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "NEURO-TRACE TELEMETRY",
          "role": "AI Systems Lead",
          "desc": "Live GPU tensor debugger and attention visualizer built for multimodal robotics labs.",
          "tags": [
            "CUDA",
            "PyTorch",
            "TypeScript"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "LIDAR-STREAM CORE",
          "role": "Perception Engineer",
          "desc": "Zero-copy WebSocket binary decoder rendering live autonomous fleet point clouds in Chrome.",
          "tags": [
            "C++",
            "WASM",
            "Three.js"
          ],
          "status": "dev",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2024 — PRESENT",
          "role": "Lead AI & Graphics Engineer",
          "org": "VectorMesh Labs Berlin",
          "desc": "Architected WebGPU neural rendering pipelines and browser-based 3D simulation diagnostics.",
          "tags": [
            "WebGPU",
            "CUDA",
            "Rust"
          ]
        },
        {
          "period": "2021 — 2024",
          "role": "ML Perception Engineer",
          "org": "Kinetik Robotics",
          "desc": "Optimized onboard sensor fusion kernels by 3.4× and built live 3D fleet telemetry tools.",
          "tags": [
            "PyTorch",
            "C++",
            "ROS2"
          ]
        }
      ],
      "skills": [
        "WEBGPU & WGSL",
        "CUDA OPTIMIZATION",
        "NEURAL RENDERING",
        "3D TELEMETRY",
        "PYTORCH INFERENCE",
        "WASM + RUST"
      ],
      "technologies": [
        {
          "glyph": "WG",
          "name": "WEBGPU"
        },
        {
          "glyph": "CU",
          "name": "CUDA"
        },
        {
          "glyph": "PT",
          "name": "PYTORCH"
        },
        {
          "glyph": "RS",
          "name": "RUST"
        },
        {
          "glyph": "C+",
          "name": "C++20"
        },
        {
          "glyph": "3D",
          "name": "THREE.JS"
        }
      ]
    }
  },
  {
    "id": "kinetic-gallery",
    "name": "Kinetic Gallery",
    "styleBadge": "Floating Pill + Tilted Card Deck",
    "inspiredBy": "Modern agency card-deck & architectural rail portfolios",
    "disciplines": [
      "creative",
      "editorial"
    ],
    "studioCategory": "creative",
    "arch": "gallery-deck",
    "paletteKey": "gallery",
    "font": "expressive",
    "headingFont": "'DM Sans', sans-serif",
    "bodyFont": "'Inter', sans-serif",
    "surface": "elevated",
    "headingStyle": "gallery",
    "radius": "22px",
    "showcaseSpan": "span-6",
    "persona": {
      "firstName": "Ren",
      "lastName": "Sato",
      "handle": "ren-sato",
      "roleKey": "creative",
      "roleTitle": "Brand & Motion Director",
      "location": "Tokyo, Japan",
      "email": "ren@satokinetik.jp",
      "phone": "+81 3-5550-2910",
      "availability": "Available for brand sprints",
      "portrait": "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Modern visual craft shaped for kinetic brands.",
      "shortBio": "Tokyo-based brand & motion director building tactile identity systems, launch films, and expressive digital flagships.",
      "bio1": "I help ambitious design-led teams turn static brand guidelines into living motion systems across product, film, and web.",
      "bio2": "Over eight years collaborating with studios in Tokyo, Stockholm, and New York, I have directed 40+ global brand launches.",
      "quote": "“Motion is the body language of a brand.”",
      "aboutQuote": "When typography moves with intention, people feel the craft instantly.",
      "identities": [
        "Motion Director",
        "Brand Designer",
        "Film Editor",
        "Art Director"
      ],
      "stats": [
        {
          "val": "40+",
          "label": "Launches"
        },
        {
          "val": "Tokyo",
          "label": "Studio Base"
        },
        {
          "val": "9",
          "label": "Design Awards"
        }
      ],
      "projects": [
        {
          "title": "SOLARIS AUTUMN FILM",
          "role": "Director & Motion Lead",
          "desc": "60-second kinetic launch film and variable type system for Tokyo audio hardware maker Solaris.",
          "tags": [
            "Direction",
            "Motion",
            "Sound"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "MONOLITH REBRAND",
          "role": "Brand Director",
          "desc": "Complete visual identity, packaging grid, and interactive specimen website for Monolith Coffee.",
          "tags": [
            "Branding",
            "Packaging",
            "Web"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "KINETIX LAUNCH SITE",
          "role": "Interactive Designer",
          "desc": "High-craft product showcase combining smooth card decks with spatial sound previews.",
          "tags": [
            "Figma",
            "Rive",
            "Web"
          ],
          "status": "dev",
          "image": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80"
        }
      ],
      "experience": [
        {
          "period": "2023 — PRESENT",
          "role": "Founder & Motion Director",
          "org": "Sato Kinetik Tokyo",
          "desc": "Directing brand worlds, launch films, and flagship websites for hardware and design startups.",
          "tags": [
            "Motion",
            "Branding",
            "Film"
          ]
        },
        {
          "period": "2020 — 2023",
          "role": "Senior Art Director",
          "org": "Forma Asia",
          "desc": "Led cross-disciplinary identity teams across digital campaigns and exhibition installations.",
          "tags": [
            "Art Direction",
            "Typography",
            "3D"
          ]
        }
      ],
      "skills": [
        "BRAND IDENTITY",
        "MOTION DIRECTION",
        "LAUNCH FILMS",
        "TYPOGRAPHY",
        "INTERACTIVE WEB",
        "3D ART DIRECTION"
      ],
      "technologies": [
        {
          "glyph": "FG",
          "name": "FIGMA"
        },
        {
          "glyph": "AE",
          "name": "AFTER FX"
        },
        {
          "glyph": "RV",
          "name": "RIVE"
        },
        {
          "glyph": "C4",
          "name": "CINEMA 4D"
        },
        {
          "glyph": "DR",
          "name": "DAVINCI"
        },
        {
          "glyph": "FR",
          "name": "FRAMER"
        }
      ]
    }
  },
  {
    "id": "retro-os",
    "name": "Retro Desktop OS",
    "styleBadge": "Playable Desktop Windows",
    "inspiredBy": "Open-source macOS / Classic OS desktop simulator portfolios",
    "disciplines": [
      "engineering",
      "experimental"
    ],
    "studioCategory": "dev",
    "arch": "retro-os",
    "paletteKey": "retro",
    "font": "tech",
    "headingFont": "'Space Grotesk', sans-serif",
    "bodyFont": "'IBM Plex Mono', monospace",
    "surface": "brutal",
    "headingStyle": "ruled",
    "radius": "10px",
    "showcaseSpan": "span-5",
    "persona": {
      "firstName": "Sam",
      "lastName": "Okafor",
      "handle": "sam-okafor",
      "roleKey": "engineer",
      "roleTitle": "Creative Coder & Indie Toolmaker",
      "location": "London, UK",
      "email": "sam@okafor-os.dev",
      "phone": "+44 20 7946 0812",
      "availability": "Building indie web apps",
      "portrait": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Playful web utilities & nostalgic desktop software.",
      "shortBio": "London creative developer crafting tactile browser synths, local-first note apps, and open-source UI kits.",
      "bio1": "I love the warmth and immediacy of classic personal computers — so I build web apps that feel snappy, offline-first, and genuinely fun to click.",
      "bio2": "My open-source projects have been used by 35,000+ makers to build pixel editors, audio tools, and expressive personal sites.",
      "quote": "“Software should feel like a favorite pocket instrument, not a spreadsheet.”",
      "aboutQuote": "Small, joyful tools often outlast giant platforms.",
      "identities": [
        "Indie Toolmaker",
        "Creative Coder",
        "UI Tinkerer",
        "WebAudio Dev"
      ],
      "stats": [
        {
          "val": "18",
          "label": "Open Tools"
        },
        {
          "val": "35k",
          "label": "Monthly Makers"
        },
        {
          "val": "MIT",
          "label": "Open License"
        }
      ],
      "projects": [
        {
          "title": "PIXEL-SYNTH STUDIO",
          "role": "Solo Creator",
          "desc": "Browser chiptune synthesizer with draggable patch cables and instant WAV export.",
          "tags": [
            "WebAudio",
            "Canvas",
            "TS"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "DESKNOTE LOCAL",
          "role": "Lead Builder",
          "desc": "Offline-first markdown desktop workspace with sticky windows and zero account lock-in.",
          "tags": [
            "IndexedDB",
            "React",
            "CSS"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "RETRO-UI KIT",
          "role": "Author",
          "desc": "Accessible classic OS window components, menus, and tactile buttons for modern web apps.",
          "tags": [
            "Open Source",
            "Design System"
          ],
          "status": "live",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2024 — PRESENT",
          "role": "Founder & Indie Developer",
          "org": "Okafor Software Co.",
          "desc": "Shipping playful browser tools, desktop-inspired creative apps, and open-source UI libraries.",
          "tags": [
            "TypeScript",
            "WebAudio",
            "Local-First"
          ]
        },
        {
          "period": "2021 — 2024",
          "role": "Frontend Engineer",
          "org": "Soundbox London",
          "desc": "Built interactive audio waveforms and browser MIDI controllers for 200k musicians.",
          "tags": [
            "React",
            "Canvas",
            "Audio"
          ]
        }
      ],
      "skills": [
        "CREATIVE FRONTEND",
        "WEBAUDIO & MIDI",
        "LOCAL-FIRST APPS",
        "WINDOWED UI",
        "OPEN SOURCE",
        "MICRO-INTERACTIONS"
      ],
      "technologies": [
        {
          "glyph": "TS",
          "name": "TYPESCRIPT"
        },
        {
          "glyph": "RE",
          "name": "REACT"
        },
        {
          "glyph": "WA",
          "name": "WEBAUDIO"
        },
        {
          "glyph": "CV",
          "name": "CANVAS"
        },
        {
          "glyph": "RS",
          "name": "RUST"
        },
        {
          "glyph": "FG",
          "name": "FIGMA"
        }
      ]
    }
  },
  {
    "id": "editorial-broadsheet",
    "name": "Editorial Broadsheet",
    "styleBadge": "Newspaper Masthead & Columns",
    "inspiredBy": "Print broadsheet journals & literary editorial portfolios",
    "disciplines": [
      "editorial"
    ],
    "studioCategory": "editorial",
    "arch": "broadsheet",
    "paletteKey": "newsprint",
    "font": "warm",
    "headingFont": "'Playfair Display', Georgia, serif",
    "bodyFont": "'Lora', Georgia, serif",
    "surface": "hairline",
    "headingStyle": "ruled",
    "radius": "4px",
    "showcaseSpan": "span-7",
    "persona": {
      "firstName": "Clara",
      "lastName": "Vance",
      "handle": "clara-vance",
      "roleKey": "founder",
      "roleTitle": "Editorial Director & Design Essayist",
      "location": "New York, NY",
      "email": "clara@vance-review.co",
      "phone": "+1 (212) 555-0172",
      "availability": "Accepting 2 editorial commissions",
      "portrait": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Designing quiet software & enduring brand narratives.",
      "shortBio": "Editorial director helping cultural institutions, publishers, and founders translate deep ideas into timeless digital publications.",
      "bio1": "Over the past seven years, I have shaped digital flagships, long-form essays, and brand monographs rooted in print typography.",
      "bio2": "My quarterly column on calm technology and editorial craft is read by 48,000 designers, writers, and independent publishers.",
      "quote": "“Clarity of thought shows up first in the rhythm of a page.”",
      "aboutQuote": "Great editorial design respects the reader's time and attention.",
      "identities": [
        "Editorial Director",
        "Design Essayist",
        "Brand Strategist",
        "Publisher"
      ],
      "stats": [
        {
          "val": "48k",
          "label": "Subscribers"
        },
        {
          "val": "22",
          "label": "Publications"
        },
        {
          "val": "NYC",
          "label": "Editorial Desk"
        }
      ],
      "projects": [
        {
          "title": "THE MONOGRAPH ARCHIVE",
          "role": "Editorial Director",
          "desc": "Digital reading room and archival search engine for an independent architecture press.",
          "tags": [
            "Editorial",
            "Typography",
            "Strategy"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "FIELD NOTES QUARTERLY",
          "role": "Founder & Editor",
          "desc": "Print-and-web design journal exploring slow software, books, and public spaces.",
          "tags": [
            "Publishing",
            "Writing",
            "Print"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "CIVIC TYPE ATLAS",
          "role": "Lead Curator",
          "desc": "Interactive historical index of municipal signage and public wayfinding systems.",
          "tags": [
            "Research",
            "Archive"
          ],
          "status": "dev",
          "image": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80"
        }
      ],
      "experience": [
        {
          "period": "2023 — PRESENT",
          "role": "Principal Editorial Director",
          "org": "Vance Review Studio",
          "desc": "Leading brand narrative, digital publications, and design direction for cultural and tech clients.",
          "tags": [
            "Editorial",
            "Brand Strategy",
            "Typography"
          ]
        },
        {
          "period": "2019 — 2023",
          "role": "Managing Design Editor",
          "org": "Meridian Press NY",
          "desc": "Oversaw web journalism templates and launched 14 interactive long-form features.",
          "tags": [
            "Publishing",
            "Design Systems",
            "Writing"
          ]
        }
      ],
      "skills": [
        "EDITORIAL DIRECTION",
        "BRAND NARRATIVE",
        "PRINT TYPOGRAPHY",
        "CONTENT STRATEGY",
        "DIGITAL PUBLISHING",
        "ESSAY WRITING"
      ],
      "technologies": [
        {
          "glyph": "ID",
          "name": "INDESIGN"
        },
        {
          "glyph": "FG",
          "name": "FIGMA"
        },
        {
          "glyph": "MD",
          "name": "MARKDOWN"
        },
        {
          "glyph": "AS",
          "name": "ASTRO"
        },
        {
          "glyph": "NT",
          "name": "NOTION"
        },
        {
          "glyph": "CS",
          "name": "CSS GRID"
        }
      ]
    }
  },
  {
    "id": "liquid-glass",
    "name": "Liquid Glass Aurora",
    "styleBadge": "Frosted Glass + Ambient Glow",
    "inspiredBy": "Modern spatial glassmorphism & VisionOS bento portfolios",
    "disciplines": [
      "creative",
      "experimental"
    ],
    "studioCategory": "creative",
    "arch": "liquid-glass",
    "paletteKey": "aurora",
    "font": "expressive",
    "headingFont": "'Outfit', sans-serif",
    "bodyFont": "'Plus Jakarta Sans', sans-serif",
    "surface": "glass",
    "headingStyle": "clean",
    "radius": "24px",
    "showcaseSpan": "span-7",
    "persona": {
      "firstName": "Zara",
      "lastName": "Chen",
      "handle": "zara-chen",
      "roleKey": "designer",
      "roleTitle": "Spatial UI & XR Designer",
      "location": "Vancouver, Canada",
      "email": "zara@lumen-spatial.io",
      "phone": "+1 (604) 555-0139",
      "availability": "Open to spatial product roles",
      "portrait": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Translucent interfaces built for spatial computing.",
      "shortBio": "Designing frosted glass HUDs, gaze-and-pinch interactions, and luminous design systems for XR headsets and modern web.",
      "bio1": "I specialize in atmospheric UI, depth hierarchy, and ergonomic spatial typography that stays legible over real-world environments.",
      "bio2": "From volumetric music players to ambient smart-home panels, my work explores how light and blur guide calm human interaction.",
      "quote": "“Depth should clarify attention, never compete with it.”",
      "aboutQuote": "Glass interfaces work best when light behaves naturally.",
      "identities": [
        "Spatial Designer",
        "XR Prototyper",
        "Visual Systems",
        "Motion Crafter"
      ],
      "stats": [
        {
          "val": "5+",
          "label": "Yrs Spatial UI"
        },
        {
          "val": "16",
          "label": "XR Prototypes"
        },
        {
          "val": "90Hz",
          "label": "Fluid Motion"
        }
      ],
      "projects": [
        {
          "title": "AURA SPATIAL AUDIO",
          "role": "Lead Spatial Designer",
          "desc": "Translucent 3D listening room and gesture-controlled vinyl shelf for mixed-reality headsets.",
          "tags": [
            "Spatial UI",
            "VisionOS",
            "Motion"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "PRISM GLASS TOKENS",
          "role": "Systems Creator",
          "desc": "Open-source CSS & Figma refraction token kit for adaptive light/dark glassmorphism.",
          "tags": [
            "Design System",
            "CSS",
            "Figma"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "ORBITAL WEATHER",
          "role": "Product Designer",
          "desc": "Ambient volumetric weather globe with soft refraction lenses and real-time wind arcs.",
          "tags": [
            "3D UI",
            "Shaders"
          ],
          "status": "dev",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2024 — PRESENT",
          "role": "Senior Spatial UI Designer",
          "org": "Lumen XR Vancouver",
          "desc": "Designing core glass UI patterns, depth guidelines, and interactive prototypes for spatial apps.",
          "tags": [
            "Spatial UI",
            "Figma",
            "Spline"
          ]
        },
        {
          "period": "2022 — 2024",
          "role": "Product Designer",
          "org": "Aurora Labs",
          "desc": "Crafted dark-mode dashboard ecosystems and animated onboarding flows for 80k creators.",
          "tags": [
            "Product UI",
            "Motion",
            "Systems"
          ]
        }
      ],
      "skills": [
        "SPATIAL UI / XR",
        "GLASSMORPHISM SYSTEMS",
        "MOTION PROTOTYPING",
        "LIGHT & DEPTH",
        "DESIGN TOKENS",
        "3D INTERACTION"
      ],
      "technologies": [
        {
          "glyph": "FG",
          "name": "FIGMA"
        },
        {
          "glyph": "SP",
          "name": "SPLINE 3D"
        },
        {
          "glyph": "RV",
          "name": "RIVE"
        },
        {
          "glyph": "SW",
          "name": "SWIFTUI"
        },
        {
          "glyph": "CS",
          "name": "CSS BLUR"
        },
        {
          "glyph": "BL",
          "name": "BLENDER"
        }
      ]
    }
  },
  {
    "id": "noir-editorial",
    "name": "Noir Monochrome",
    "styleBadge": "Centered Portrait + Hairline Stack",
    "inspiredBy": "Minimalist monochrome engineer portfolios (Noir Minimal)",
    "disciplines": [
      "editorial",
      "engineering"
    ],
    "studioCategory": "editorial",
    "arch": "editorial",
    "paletteKey": "noir",
    "font": "editorial",
    "headingFont": "'Montserrat', sans-serif",
    "bodyFont": "'Montserrat', sans-serif",
    "surface": "hairline",
    "headingStyle": "split-tone",
    "radius": "20px",
    "showcaseSpan": "span-5",
    "persona": {
      "firstName": "Alex",
      "lastName": "Rivera",
      "handle": "alex-rivera",
      "roleKey": "engineer",
      "roleTitle": "Principal Frontend Architect",
      "location": "San Francisco, CA",
      "email": "alex@rivera-craft.dev",
      "phone": "+1 (415) 555-0184",
      "availability": "Available for selective advisory",
      "portrait": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Systems engineered with quiet clarity.",
      "shortBio": "Principal frontend architect building resilient web applications, design engines, and high-craft telemetry interfaces.",
      "bio1": "I architect fast, accessible web platforms with zero bloat — pairing clean TypeScript state machines with refined monochrome visual restraint.",
      "bio2": "Over the past eight years I have led frontend architecture for developer platforms serving millions of daily sessions.",
      "quote": "“Simplicity is the hardest engineering discipline to defend.”",
      "aboutQuote": "Every millisecond shaved and every border removed compounds into trust.",
      "identities": [
        "Frontend Architect",
        "Design Engineer",
        "Open Source Author",
        "System Thinker"
      ],
      "stats": [
        {
          "val": "8+",
          "label": "Yrs Engineering"
        },
        {
          "val": "2.4M",
          "label": "Weekly Users"
        },
        {
          "val": "100",
          "label": "Lighthouse"
        }
      ],
      "projects": [
        {
          "title": "KESTREL TELEMETRY",
          "role": "Principal Architect",
          "desc": "Real-time observability dashboard rendering 100k trace spans smoothly in a monochrome UI.",
          "tags": [
            "TypeScript",
            "Canvas",
            "Perf"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "FORMA DESIGN ENGINE",
          "role": "Lead Engineer",
          "desc": "Multi-brand token compiler and zero-runtime CSS architecture powering 14 web apps.",
          "tags": [
            "React",
            "CSS",
            "Tooling"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "MONO-DOCS CLI",
          "role": "Creator",
          "desc": "Open-source static documentation builder focused on crisp typography and instant search.",
          "tags": [
            "Node.js",
            "Markdown",
            "OSS"
          ],
          "status": "dev",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2024 — PRESENT",
          "role": "Principal Frontend Architect",
          "org": "Kestrel Cloud",
          "desc": "Leading UI architecture, performance budgets, and design-system engineering across core web apps.",
          "tags": [
            "TypeScript",
            "React",
            "Perf"
          ]
        },
        {
          "period": "2021 — 2024",
          "role": "Staff UI Engineer",
          "org": "Forma Systems",
          "desc": "Built visual editor canvas tooling and reduced core JS payload by 48%.",
          "tags": [
            "JavaScript",
            "Design Systems",
            "Accessibility"
          ]
        }
      ],
      "skills": [
        "FRONTEND ARCHITECTURE",
        "WEB PERFORMANCE",
        "DESIGN SYSTEMS",
        "TYPESCRIPT",
        "ACCESSIBILITY",
        "DEVELOPER TOOLS"
      ],
      "technologies": [
        {
          "glyph": "TS",
          "name": "TYPESCRIPT"
        },
        {
          "glyph": "RE",
          "name": "REACT"
        },
        {
          "glyph": "NX",
          "name": "NEXT.JS"
        },
        {
          "glyph": "CS",
          "name": "CSS"
        },
        {
          "glyph": "ND",
          "name": "NODE.JS"
        },
        {
          "glyph": "GT",
          "name": "GIT"
        }
      ]
    }
  },
  {
    "id": "swiss-index",
    "name": "Swiss Archive Index",
    "styleBadge": "Filterable Directory Table",
    "inspiredBy": "International Typographic Style & Swiss grid archives",
    "disciplines": [
      "editorial",
      "engineering"
    ],
    "studioCategory": "editorial",
    "arch": "swiss-index",
    "paletteKey": "ivory",
    "font": "tech",
    "headingFont": "'Space Grotesk', sans-serif",
    "bodyFont": "'Inter', sans-serif",
    "surface": "hairline",
    "headingStyle": "ruled",
    "radius": "6px",
    "showcaseSpan": "span-5",
    "persona": {
      "firstName": "Nino",
      "lastName": "Weber",
      "handle": "nino-weber",
      "roleKey": "engineer",
      "roleTitle": "Design Systems Architect",
      "location": "Zurich, Switzerland",
      "email": "nino@weber-grid.ch",
      "phone": "+41 44 555 01 92",
      "availability": "Consulting for design systems",
      "portrait": "https://images.unsplash.com/photo-1519244703995-f4e0f30006d5?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Swiss grid discipline & typographic clarity.",
      "shortBio": "Zurich design systems architect uniting mathematical grid theory with rock-solid component libraries.",
      "bio1": "I build systematic interfaces where typography, spacing scales, and semantic tokens operate like Swiss railway timetables.",
      "bio2": "Working between design and code, I help European fintech and cultural teams ship coherent multi-platform products.",
      "quote": "“A strong grid liberates creativity by removing arbitrary decisions.”",
      "aboutQuote": "Precision is the quietest form of elegance.",
      "identities": [
        "Systems Architect",
        "Grid Designer",
        "UI Engineer",
        "Type Nerd"
      ],
      "stats": [
        {
          "val": "11",
          "label": "Systems Shipped"
        },
        {
          "val": "Zurich",
          "label": "Studio Base"
        },
        {
          "val": "AA+",
          "label": "Contrast Std"
        }
      ],
      "projects": [
        {
          "title": "HELVETICA TOKEN SPEC",
          "role": "Systems Lead",
          "desc": "Open-source mathematical typography and spacing token generator for multi-brand design teams.",
          "tags": [
            "Tokens",
            "Figma",
            "CSS"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "SBB TRANSIT ARCHIVE",
          "role": "UI Architect",
          "desc": "Filterable historical catalog of Swiss transport graphics, clocks, and timetable typography.",
          "tags": [
            "Archive",
            "TypeScript",
            "Grid"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "MODULAR UI PRIMITIVES",
          "role": "Maintainer",
          "desc": "Zero-dependency accessible table, modal, and filter primitives built for enterprise tools.",
          "tags": [
            "A11y",
            "TypeScript"
          ],
          "status": "live",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2023 — PRESENT",
          "role": "Principal Design Systems Architect",
          "org": "Alpen Digital Zurich",
          "desc": "Unified 9 enterprise banking products under one documented Swiss grid component library.",
          "tags": [
            "Design Systems",
            "Figma",
            "React"
          ]
        },
        {
          "period": "2020 — 2023",
          "role": "UI Engineer",
          "org": "Norma Studio",
          "desc": "Translated print-inspired museum archives into fast, accessible web directories.",
          "tags": [
            "CSS Grid",
            "TypeScript",
            "Typography"
          ]
        }
      ],
      "skills": [
        "SWISS GRID SYSTEMS",
        "DESIGN TOKENS",
        "ACCESSIBLE UI",
        "TYPOGRAPHIC SCALES",
        "COMPONENT APIS",
        "DOCUMENTATION"
      ],
      "technologies": [
        {
          "glyph": "TS",
          "name": "TYPESCRIPT"
        },
        {
          "glyph": "FG",
          "name": "FIGMA"
        },
        {
          "glyph": "CS",
          "name": "CSS GRID"
        },
        {
          "glyph": "SB",
          "name": "STORYBOOK"
        },
        {
          "glyph": "RE",
          "name": "REACT"
        },
        {
          "glyph": "VT",
          "name": "VITE"
        }
      ]
    }
  },
  {
    "id": "sidebar-command",
    "name": "Sticky Sidebar Dev",
    "styleBadge": "Fixed Left Bio + Scroll Log",
    "inspiredBy": "Brittany Chiang & open-source split-sidebar dev portfolios",
    "disciplines": [
      "engineering"
    ],
    "studioCategory": "dev",
    "arch": "sidebar",
    "paletteKey": "midnight",
    "font": "tech",
    "headingFont": "'Bricolage Grotesque', sans-serif",
    "bodyFont": "'Inter', sans-serif",
    "surface": "hairline",
    "headingStyle": "clean",
    "radius": "14px",
    "showcaseSpan": "span-7",
    "persona": {
      "firstName": "Leo",
      "lastName": "Navarro",
      "handle": "leo-navarro",
      "roleKey": "engineer",
      "roleTitle": "Distributed Systems Engineer",
      "location": "Austin, TX",
      "email": "leo@navarro.codes",
      "phone": "+1 (512) 555-0167",
      "availability": "Shipping edge infra @ CloudMesh",
      "portrait": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Anchored bio, clean APIs & live engineering logs.",
      "shortBio": "Full-stack & distributed systems engineer building global edge KV stores, developer SDKs, and resilient cloud pipelines.",
      "bio1": "I love designing clean abstractions for hard infrastructure problems — from consensus queues to intuitive developer dashboards.",
      "bio2": "When I'm not profiling Postgres query plans or writing Go services, I mentor junior developers and contribute to open-source SDKs.",
      "quote": "“Make the right path the easiest path for every developer on the team.”",
      "aboutQuote": "Great documentation and crisp APIs are acts of empathy.",
      "identities": [
        "Backend Engineer",
        "Edge Architect",
        "OSS Contributor",
        "Mentor"
      ],
      "stats": [
        {
          "val": "6+",
          "label": "Yrs Cloud"
        },
        {
          "val": "18ms",
          "label": "Global Edge"
        },
        {
          "val": "320+",
          "label": "OSS PRs"
        }
      ],
      "projects": [
        {
          "title": "HYPERION EDGE KV",
          "role": "Core Engineer",
          "desc": "Geo-replicated key-value store with conflict-free sync and sub-20ms read replicas across 35 regions.",
          "tags": [
            "Rust",
            "Workers",
            "SQLite"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "DEPLOY-PULSE CLI",
          "role": "Creator",
          "desc": "Zero-config release monitor streaming live build logs, SSL checks, and rollback triggers.",
          "tags": [
            "Go",
            "CLI",
            "DevOps"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "QUERY-LENS STUDIO",
          "role": "Lead Builder",
          "desc": "Visual Postgres EXPLAIN plan inspector catching slow index scans before production deploys.",
          "tags": [
            "Postgres",
            "TypeScript"
          ],
          "status": "dev",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2024 — PRESENT",
          "role": "Senior Distributed Systems Engineer",
          "org": "CloudMesh Austin",
          "desc": "Architected multi-region edge caching and developer CLI workflows serving 85k active repos.",
          "tags": [
            "Go",
            "Rust",
            "Postgres"
          ]
        },
        {
          "period": "2021 — 2024",
          "role": "Full-Stack Engineer",
          "org": "SignalForge",
          "desc": "Built webhook delivery pipelines processing 40M daily events with 99.98% reliability.",
          "tags": [
            "TypeScript",
            "Node.js",
            "Redis"
          ]
        }
      ],
      "skills": [
        "DISTRIBUTED SYSTEMS",
        "EDGE COMPUTE",
        "POSTGRESQL TUNING",
        "DEVELOPER SDKS",
        "API DESIGN",
        "CLOUD OBSERVABILITY"
      ],
      "technologies": [
        {
          "glyph": "GO",
          "name": "GOLANG"
        },
        {
          "glyph": "RS",
          "name": "RUST"
        },
        {
          "glyph": "TS",
          "name": "TYPESCRIPT"
        },
        {
          "glyph": "PG",
          "name": "POSTGRES"
        },
        {
          "glyph": "RD",
          "name": "REDIS"
        },
        {
          "glyph": "DK",
          "name": "DOCKER"
        }
      ]
    }
  },
  {
    "id": "bento-hub",
    "name": "Bento Grid Hub",
    "styleBadge": "Modular Asymmetric Bento Tiles",
    "inspiredBy": "Open-source Bento.me & Apple modular dashboard portfolios",
    "disciplines": [
      "creative",
      "editorial"
    ],
    "studioCategory": "creative",
    "arch": "bento",
    "paletteKey": "atelier",
    "font": "atelier",
    "headingFont": "'Instrument Serif', Georgia, serif",
    "bodyFont": "'Plus Jakarta Sans', sans-serif",
    "surface": "elevated",
    "headingStyle": "clean",
    "radius": "24px",
    "showcaseSpan": "span-7",
    "persona": {
      "firstName": "Maya",
      "lastName": "Lin",
      "handle": "maya-lin",
      "roleKey": "designer",
      "roleTitle": "Staff Product Designer",
      "location": "Toronto, Canada",
      "email": "maya@lin-atelier.design",
      "phone": "+1 (416) 555-0145",
      "availability": "Available for Q2 product advisory",
      "portrait": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Modular products shaped with restraint and rhythm.",
      "shortBio": "Staff product designer crafting calm consumer apps, tactile bento interfaces, and expressive brand systems.",
      "bio1": "I turn messy multi-step workflows into warm, approachable products that feel obvious on the very first tap.",
      "bio2": "Over six years partnering with founders from seed to Series C, I have shipped 20+ mobile and web products loved by millions.",
      "quote": "“Warmth and precision aren't opposites — together they create delight.”",
      "aboutQuote": "Every card, corner, and word should earn its place on screen.",
      "identities": [
        "Product Designer",
        "Systems Thinker",
        "Design Advisor",
        "Prototyper"
      ],
      "stats": [
        {
          "val": "6+",
          "label": "Yrs Product"
        },
        {
          "val": "22",
          "label": "Launches"
        },
        {
          "val": "4.9★",
          "label": "App Rating"
        }
      ],
      "projects": [
        {
          "title": "KINETIX AUDIO APP",
          "role": "Lead Product Designer",
          "desc": "Tactile iOS listening companion with gesture vinyl controls and collaborative playlists.",
          "tags": [
            "iOS",
            "Figma",
            "Motion"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "ATELIER TOKEN KIT",
          "role": "Systems Lead",
          "desc": "Warm editorial design system powering web, iOS, and marketing pages from one Figma library.",
          "tags": [
            "Tokens",
            "Design System",
            "CSS"
          ],
          "status": "live",
          "image": ""
        },
        {
          "title": "NOTEBLOOM WORKSPACE",
          "role": "Founding Designer",
          "desc": "Calm visual moodboard and journaling app designed for independent illustrators.",
          "tags": [
            "Product",
            "UX Research"
          ],
          "status": "dev",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2024 — PRESENT",
          "role": "Staff Product Designer",
          "org": "Kinetix Audio Toronto",
          "desc": "Leading mobile design vision, tactile motion specs, and cross-platform design language.",
          "tags": [
            "iOS",
            "Design Systems",
            "Prototyping"
          ]
        },
        {
          "period": "2021 — 2024",
          "role": "Senior Product Designer",
          "org": "Atelier Digital",
          "desc": "Redesigned core onboarding and billing flows, lifting activation by 34%.",
          "tags": [
            "Product UI",
            "Research",
            "Figma"
          ]
        }
      ],
      "skills": [
        "PRODUCT DESIGN",
        "DESIGN SYSTEMS",
        "MOBILE UX",
        "INTERACTIVE PROTOTYPES",
        "BRAND DIRECTION",
        "USER RESEARCH"
      ],
      "technologies": [
        {
          "glyph": "FG",
          "name": "FIGMA"
        },
        {
          "glyph": "FR",
          "name": "FRAMER"
        },
        {
          "glyph": "RV",
          "name": "RIVE"
        },
        {
          "glyph": "PR",
          "name": "PROTOPIE"
        },
        {
          "glyph": "CS",
          "name": "CSS"
        },
        {
          "glyph": "NT",
          "name": "NOTION"
        }
      ]
    }
  },
  {
    "id": "masonry-wall",
    "name": "Masonry Visual Wall",
    "styleBadge": "Staggered Botanical Gallery",
    "inspiredBy": "Open-source photography & staggered masonry portfolios",
    "disciplines": [
      "creative"
    ],
    "studioCategory": "creative",
    "arch": "masonry",
    "paletteKey": "botanical",
    "font": "atelier",
    "headingFont": "'Fraunces', Georgia, serif",
    "bodyFont": "'DM Sans', sans-serif",
    "surface": "hairline",
    "headingStyle": "gallery",
    "radius": "22px",
    "showcaseSpan": "span-5",
    "persona": {
      "firstName": "Aria",
      "lastName": "Solis",
      "handle": "aria-solis",
      "roleKey": "creative",
      "roleTitle": "Editorial Filmmaker & Colorist",
      "location": "Manila & Lisbon",
      "email": "aria@solis-frames.co",
      "phone": "+63 917 555 0188",
      "availability": "Booking documentary & brand shoots",
      "portrait": "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Light, place, and quiet cinema frames.",
      "shortBio": "Directing short documentaries, coastal lookbooks, and natural-light color grades between Manila and Lisbon.",
      "bio1": "My visual practice centers on slow observation — capturing architecture, movement, and honest human portraiture in natural light.",
      "bio2": "From on-location 35mm cinematography to final DaVinci Resolve grading, I build atmospheric visual stories for independent brands.",
      "quote": "“Let the light speak first; edit only what deepens the feeling.”",
      "aboutQuote": "Restraint in color and pacing turns footage into memory.",
      "identities": [
        "Visual Director",
        "Colorist",
        "Cinematographer",
        "Photographer"
      ],
      "stats": [
        {
          "val": "60+",
          "label": "Films & Reels"
        },
        {
          "val": "14",
          "label": "Exhibitions"
        },
        {
          "val": "35mm",
          "label": "Signature Film"
        }
      ],
      "projects": [
        {
          "title": "MIDNIGHT IN MANILA",
          "role": "Director & Colorist",
          "desc": "Intimate 4-minute street documentary profiling late-night jazz musicians and sign painters.",
          "tags": [
            "35mm",
            "DaVinci",
            "Doc"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "LISBON COASTAL TIDES",
          "role": "Cinematographer",
          "desc": "Sun-washed linen campaign film and 120mm still series shot along Sintra's cliffs.",
          "tags": [
            "Direction",
            "Editorial",
            "Film"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "BOTANICA SILENT STUDY",
          "role": "Visual Artist",
          "desc": "Multi-channel gallery installation exploring greenhouse light across four seasons.",
          "tags": [
            "Installation",
            "Color"
          ],
          "status": "dev",
          "image": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80"
        }
      ],
      "experience": [
        {
          "period": "2023 — PRESENT",
          "role": "Founder & Visual Director",
          "org": "Solis Visual Studio",
          "desc": "Directing brand documentaries, editorial stills, and color pipelines across Asia and Europe.",
          "tags": [
            "Direction",
            "DaVinci Resolve",
            "35mm"
          ]
        },
        {
          "period": "2020 — 2023",
          "role": "Senior Colorist & Editor",
          "org": "Framehouse Collective",
          "desc": "Graded festival shorts and commercial reels totaling 8M+ organic views.",
          "tags": [
            "Color Grading",
            "Premiere Pro",
            "Sound"
          ]
        }
      ],
      "skills": [
        "CINEMATOGRAPHY",
        "COLOR GRADING",
        "DOCUMENTARY EDITING",
        "EDITORIAL STILLS",
        "SOUND DESIGN",
        "ART DIRECTION"
      ],
      "technologies": [
        {
          "glyph": "DR",
          "name": "DAVINCI"
        },
        {
          "glyph": "PR",
          "name": "PREMIERE"
        },
        {
          "glyph": "AE",
          "name": "AFTER FX"
        },
        {
          "glyph": "LR",
          "name": "LIGHTROOM"
        },
        {
          "glyph": "35",
          "name": "35MM FILM"
        },
        {
          "glyph": "PS",
          "name": "PHOTOSHOP"
        }
      ]
    }
  },
  {
    "id": "dual-craft",
    "name": "50/50 Dual Identity",
    "styleBadge": "Split Two-Craft Contrast Hero",
    "inspiredBy": "Open-source Adham Dannaway & dual-discipline split portfolios",
    "disciplines": [
      "editorial",
      "engineering"
    ],
    "studioCategory": "dev",
    "arch": "dual-split",
    "paletteKey": "crimson",
    "font": "expressive",
    "headingFont": "'Syne', sans-serif",
    "bodyFont": "'Plus Jakarta Sans', sans-serif",
    "surface": "brutal",
    "headingStyle": "clean",
    "radius": "8px",
    "showcaseSpan": "span-12",
    "persona": {
      "firstName": "Kai",
      "lastName": "Mendoza",
      "handle": "kai-mendoza",
      "roleKey": "designer",
      "roleTitle": "Design Engineer (Design × Code)",
      "location": "Singapore",
      "email": "kai@mendoza-craft.sg",
      "phone": "+65 8123 4590",
      "availability": "Open to founding design-eng roles",
      "portrait": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&crop=faces&w=480&h=480&q=80",
      "headline": "Half visual designer, half production frontend engineer.",
      "shortBio": "Singapore design engineer equally fluent in Figma typography grids and zero-jank React & WebGL production code.",
      "bio1": "I eliminate the handoff gap between studio mockups and shipped software — prototyping directly in production CSS and TypeScript.",
      "bio2": "Over five years building creative tools and publishing platforms, I have crafted signature interactions that feel crisp on every device.",
      "quote": "“The best interface decisions happen when the designer holds the compiler.”",
      "aboutQuote": "Design taste and engineering rigor multiply each other.",
      "identities": [
        "Design Engineer",
        "UI Architect",
        "Creative Dev",
        "Type Crafter"
      ],
      "stats": [
        {
          "val": "50/50",
          "label": "Design × Code"
        },
        {
          "val": "29",
          "label": "Shipped UIs"
        },
        {
          "val": "SG",
          "label": "Home Base"
        }
      ],
      "dualLeft": {
        "tag": "VISUAL CRAFT",
        "title": "Designer",
        "desc": "Art direction, bold editorial typography, brand tokens, and expressive interaction choreography."
      },
      "dualRight": {
        "tag": "<ENGINEERING />",
        "title": "Coder",
        "desc": "TypeScript, React architecture, 60fps CSS/WebGL animations, and accessible production UI."
      },
      "projects": [
        {
          "title": "STUDIO OS CANVAS",
          "role": "Design Engineer",
          "desc": "Direct-manipulation web design canvas supporting snapping guides, multi-select, and live export.",
          "tags": [
            "TypeScript",
            "Canvas",
            "UX"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "MERIDIAN PUBLISHING",
          "role": "Lead Product & Frontend",
          "desc": "High-contrast digital magazine platform with live typography controls and split layouts.",
          "tags": [
            "React",
            "Design System",
            "CSS"
          ],
          "status": "live",
          "image": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80"
        },
        {
          "title": "OPEN TYPE TOOLKIT",
          "role": "Creator",
          "desc": "Interactive variable-font inspector and optical-size previewer used by 12k web designers.",
          "tags": [
            "Open Source",
            "Typography"
          ],
          "status": "live",
          "image": ""
        }
      ],
      "experience": [
        {
          "period": "2024 — PRESENT",
          "role": "Lead Design Engineer",
          "org": "Studio OS Singapore",
          "desc": "Owned both Figma visual direction and production frontend architecture for browser design tools.",
          "tags": [
            "Design Eng",
            "TypeScript",
            "Figma"
          ]
        },
        {
          "period": "2021 — 2024",
          "role": "UI Designer & Frontend Dev",
          "org": "Meridian Digital",
          "desc": "Built interactive editorial layouts and shared animation primitives across 6 publications.",
          "tags": [
            "React",
            "GSAP",
            "CSS"
          ]
        }
      ],
      "skills": [
        "DESIGN ENGINEERING",
        "PRODUCTION CSS",
        "INTERACTION MOTION",
        "DESIGN SYSTEMS",
        "TYPESCRIPT UI",
        "ART DIRECTION"
      ],
      "technologies": [
        {
          "glyph": "FG",
          "name": "FIGMA"
        },
        {
          "glyph": "TS",
          "name": "TYPESCRIPT"
        },
        {
          "glyph": "RE",
          "name": "REACT"
        },
        {
          "glyph": "CS",
          "name": "CSS MOTION"
        },
        {
          "glyph": "GS",
          "name": "GSAP"
        },
        {
          "glyph": "VT",
          "name": "VITE"
        }
      ]
    }
  }
];
