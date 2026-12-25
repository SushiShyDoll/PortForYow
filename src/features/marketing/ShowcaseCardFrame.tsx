import type { PortfolioTemplate } from "@/types/template";

interface ShowcaseCardFrameProps {
  item: PortfolioTemplate;
}

export function ShowcaseCardFrame({ item }: ShowcaseCardFrameProps) {
  const p = item.persona;
  const fullName = `${p.firstName} ${p.lastName}`;
  const avatarImg = (
    <img className="pf-avatar-img" src={p.portrait} alt={fullName} loading="lazy" />
  );

  switch (item.id) {
    case "terminal-cli":
      return (
        <div className="piece-frame frame-terminal">
          <div className="pf-mini-nav pf-term-nav">
            <span className="term-dots-mini">
              <i />
              <i />
              <i />
              <em>{p.terminalHost || "devon@box"}</em>
            </span>
            <span className="pf-term-up">{p.terminalUptime || "up 412d"}</span>
          </div>
          <div className="pf-term-grid">
            <div className="pf-term-lines">
              <div className="pf-term-cmd">
                <span>$</span> whoami <b className="pf-term-cur" />
              </div>
              <div>
                &gt; {fullName.toLowerCase()} :: {p.roleTitle}
              </div>
              <div>&gt; loc :: {p.location}</div>
              <div className="pf-term-cmd" style={{ marginTop: 8 }}>
                <span>$</span> ls projects/
              </div>
              <div className="pf-term-dirs">
                <span>tracegrid/</span>
                <span>vault-sh/</span>
                <span>wasm-cage/</span>
              </div>
            </div>
            <div className="pf-term-id">
              <div className="pf-term-avatar">{avatarImg}</div>
              <small>UID // 1000</small>
              <strong>{fullName}</strong>
            </div>
          </div>
        </div>
      );

    case "neo-brutal-zine":
      return (
        <div className="piece-frame frame-brutal">
          <div className="pf-brutal-ribbon">
            <span>{p.location.toUpperCase()}</span>
            <span className="is-pink">WEBGL + SHADERS</span>
            <span>ISSUE &apos;26</span>
          </div>
          <div className="pf-brutal-body">
            <div>
              <div className="pf-brutal-title">{p.headline}</div>
              <div className="pf-brutal-tags">
                {(p.projects || []).slice(0, 2).map((pr) => (
                  <span key={pr.title}>{pr.title}</span>
                ))}
              </div>
            </div>
            <div className="pf-brutal-portrait">
              {avatarImg}
              <small>{p.firstName.toUpperCase()}</small>
            </div>
          </div>
        </div>
      );

    case "wabi-sabi-zen":
      return (
        <div className="piece-frame frame-wabi">
          <div className="pf-wabi-grid">
            <div className="pf-wabi-rail">
              <span className="pf-wabi-vert">{p.zenVertical || "間 · 京都"}</span>
              <span className="pf-wabi-seal">{p.zenStamp || "高"}</span>
            </div>
            <div className="pf-wabi-content">
              <div className="pf-mini-nav">
                <span>{fullName.toUpperCase()}</span>
                <span>KYOTO · ARCH</span>
              </div>
              <div className="pf-wabi-main">
                <div>
                  <div className="pf-wabi-title">{p.headline}</div>
                  <small>
                    {p.projects?.[0]?.title || "Kamo River Pavilion"} ·{" "}
                    {p.projects?.[1]?.title || "Shizuka House"}
                  </small>
                </div>
                <div className="pf-wabi-portrait">{avatarImg}</div>
              </div>
            </div>
          </div>
        </div>
      );

    case "polaroid-studio":
      return (
        <div className="piece-frame frame-polaroid">
          <div className="pf-mini-nav">
            <span>{fullName.toUpperCase()} · LYON</span>
            <span>120MM · PORTRA 400</span>
          </div>
          <div className="pf-pol-desk">
            <div className="pf-pol-copy">
              <div className="pf-pol-title">{p.headline}</div>
              <p>{p.shortBio}</p>
            </div>
            <div className="pf-pol-stack">
              <figure className="pf-mini-pol pol-a">
                <span className="mini-tape" />
                <img
                  src={p.polaroids?.[0]?.image || p.portrait}
                  alt="Film shot"
                  loading="lazy"
                />
                <figcaption>Arles &apos;26</figcaption>
              </figure>
              <figure className="pf-mini-pol pol-b">
                <span className="mini-tape" />
                {avatarImg}
                <figcaption>{p.firstName}</figcaption>
              </figure>
            </div>
          </div>
        </div>
      );

    case "cyber-hud":
      return (
        <div className="piece-frame frame-cyber">
          <div className="pf-cyber-top">
            <span>{p.hudCoords || "52.52°N 13.40°E"}</span>
            <span className="cyber-dot">● {p.availability}</span>
          </div>
          <div className="pf-cyber-grid">
            <div>
              <div className="pf-cyber-title">{p.headline}</div>
              <div className="pf-cyber-specs">
                {(p.hudMetrics || []).slice(0, 2).map((m) => (
                  <div key={m.code}>
                    <small>{m.code}</small>
                    <strong>{m.val}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="pf-cyber-dossier">
              {avatarImg}
              <span>{fullName.toUpperCase()}</span>
            </div>
          </div>
        </div>
      );

    case "kinetic-gallery":
      return (
        <div className="piece-frame frame-kinetic">
          <div className="pf-kin-pillnav">
            <span className="pf-kin-brand">
              {avatarImg}
              <strong>{p.firstName.toLowerCase()}.studio</strong>
            </span>
            <span className="pf-kin-status">● Available</span>
          </div>
          <div className="pf-kin-body">
            <div>
              <div className="pf-kin-title">
                <span>Modern</span>
                <strong>visual craft.</strong>
              </div>
              <small>
                {p.roleTitle} · {p.location}
              </small>
            </div>
            <div className="pf-kin-deck">
              <div className="kd-card kd-0">
                <span>Film</span>
              </div>
              <div className="kd-card kd-1">
                <span>Brand</span>
              </div>
              <div className="kd-card kd-2">
                <span>Web</span>
              </div>
            </div>
          </div>
        </div>
      );

    case "retro-os":
      return (
        <div className="piece-frame frame-retro-os">
          <div className="pf-os-bar">
            <span>❖ {p.firstName.toUpperCase()}_OS v2.6</span>
            <span>ONLINE · 100%</span>
          </div>
          <div className="pf-os-wins">
            <div className="pf-os-win">
              <div className="pf-os-whead">
                <span>README.txt</span>
                <span>—</span>
              </div>
              <div className="pf-os-wbody">
                <div className="pf-os-id">
                  {avatarImg}
                  <div>
                    <strong>Hi, I&apos;m {p.firstName}.</strong>
                    <small>{p.roleTitle}</small>
                  </div>
                </div>
              </div>
            </div>
            <div className="pf-os-win">
              <div className="pf-os-whead is-alt">
                <span>WORK/</span>
                <span>3</span>
              </div>
              <div className="pf-os-files">
                <span>01_pixel_synth/</span>
                <span>02_desknote/</span>
                <span>03_retro_ui/</span>
              </div>
            </div>
          </div>
        </div>
      );

    case "editorial-broadsheet":
      return (
        <div className="piece-frame frame-broadsheet">
          <div className="pf-bs-meta">
            <span>VOL. IV · NO. 26</span>
            <span>{p.location.toUpperCase()}</span>
          </div>
          <div className="pf-bs-head">The {fullName} Review</div>
          <div className="pf-bs-cols">
            <div className="pf-bs-photo">{avatarImg}</div>
            <div className="pf-bs-lead">
              <strong>{p.headline}</strong>
              <p>{p.shortBio}</p>
            </div>
          </div>
        </div>
      );

    case "liquid-glass":
      return (
        <div className="piece-frame frame-aurora">
          <div className="pf-aurora-nav">
            <span className="pf-aurora-id">
              {avatarImg}
              <span>{fullName}</span>
            </span>
            <span className="pf-aurora-tag">SPATIAL UI · XR</span>
          </div>
          <div className="pf-aurora-bento">
            <div className="pf-glass-panel main">
              <div className="pf-mini-display">{p.headline}</div>
              <small>{p.location}</small>
            </div>
            <div className="pf-glass-panel side">
              <strong>{p.stats?.[0]?.val || "5+"}</strong>
              <small>{p.stats?.[0]?.label || "Yrs Spatial"}</small>
              <div className="pf-glass-pill">VisionOS · Rive</div>
            </div>
          </div>
        </div>
      );

    case "noir-editorial":
      return (
        <div className="piece-frame frame-noir">
          <div className="pf-mini-nav">
            <span>{fullName.toUpperCase()}</span>
            <span>INDEX · WORK · CONTACT</span>
          </div>
          <div className="pf-mini-hero-noir pf-noir-with-portrait">
            <div>
              <span className="pf-mini-pill">{p.availability}</span>
              <div className="pf-mini-display">
                Systems engineered with <em>quiet clarity.</em>
              </div>
            </div>
            <div className="pf-noir-portrait">{avatarImg}</div>
          </div>
          <div className="pf-mini-grid-2">
            <div className="pf-mini-cell">
              <small>01 / ARCHITECTURE</small>
              <strong>{p.projects?.[0]?.title || "Kestrel Telemetry"}</strong>
            </div>
            <div className="pf-mini-cell">
              <small>02 / INTERFACE</small>
              <strong>{p.projects?.[1]?.title || "Forma Design Engine"}</strong>
            </div>
          </div>
        </div>
      );

    case "swiss-index":
      return (
        <div className="piece-frame frame-ivory">
          <div className="pf-mini-nav">
            <span>{fullName.toUpperCase()}</span>
            <span>ZURICH · ARCHIVE &apos;26</span>
          </div>
          <div className="pf-swiss-split">
            <div>
              <div className="pf-mini-display">
                Swiss grid &amp; <em>typographic clarity.</em>
              </div>
              <p>{p.shortBio}</p>
            </div>
            <div className="pf-swiss-portrait">{avatarImg}</div>
          </div>
          <div className="pf-swiss-rows">
            <div>
              <span>2026</span>
              <strong>{p.projects?.[0]?.title || "Helvetica Token Spec"}</strong>
              <span>↗</span>
            </div>
            <div>
              <span>2025</span>
              <strong>{p.projects?.[1]?.title || "SBB Transit Archive"}</strong>
              <span>↗</span>
            </div>
          </div>
        </div>
      );

    case "sidebar-command":
      return (
        <div className="piece-frame frame-slate">
          <div className="pf-mini-nav">
            <span>~/{p.handle}</span>
            <span className="pf-status-tag">● SHIPPING</span>
          </div>
          <div className="pf-mini-split">
            <div className="pf-slate-aside">
              <div className="pf-slate-id">
                {avatarImg}
                <div>
                  <strong>{fullName}</strong>
                  <small>{p.location}</small>
                </div>
              </div>
              <div className="pf-mini-display">Anchored bio &amp; engineering log.</div>
              <div className="pf-mini-chips">
                <span>Go</span>
                <span>Rust</span>
                <span>Edge KV</span>
              </div>
            </div>
            <div className="pf-mini-terminal">
              <span>$ deploy --prod</span>
              <span>✓ edge live 18ms</span>
              <span>✓ 35 regions up</span>
              <span>✓ ssl verified</span>
            </div>
          </div>
        </div>
      );

    case "bento-hub":
      return (
        <div className="piece-frame frame-mist">
          <div className="pf-mini-nav">
            <span>{fullName.toUpperCase()} — STUDIO</span>
            <span>{p.location.toUpperCase()}</span>
          </div>
          <div className="pf-mini-atelier-body">
            <div className="pf-mini-atelier-copy">
              <div className="pf-bento-person">
                {avatarImg}
                <div>
                  <span className="pf-mini-kicker">{p.roleTitle.toUpperCase()}</span>
                  <div className="pf-mini-display">
                    Modular work shaped with <em>restraint.</em>
                  </div>
                </div>
              </div>
            </div>
            <div className="pf-mini-atelier-cards">
              <div className="ac-plate ac-1">
                <span>01</span>
              </div>
              <div className="ac-plate ac-2">
                <span>4.9★</span>
              </div>
              <div className="ac-plate ac-3">
                <span>03</span>
              </div>
            </div>
          </div>
        </div>
      );

    case "masonry-wall":
      return (
        <div className="piece-frame frame-sage">
          <div className="pf-mini-nav">
            <span>{fullName.toUpperCase()}</span>
            <span>STILLS · MOTION · 35MM</span>
          </div>
          <div className="pf-mini-sage-grid">
            <div className="sage-photo has-img">{avatarImg}</div>
            <div className="sage-copy">
              <div className="pf-mini-display">
                Light, place, and <em>quiet frames.</em>
              </div>
              <small>{p.shortBio}</small>
            </div>
          </div>
        </div>
      );

    case "dual-craft":
    default:
      return (
        <div className="piece-frame frame-dual-split">
          <div className="pf-dual-mini-left">
            <small>{p.dualLeft?.tag || "VISUAL CRAFT"}</small>
            <strong>{p.dualLeft?.title || "Designer"}</strong>
            <p>{p.dualLeft?.desc || ""}</p>
          </div>
          <div className="pf-dual-mini-center">
            <div className="pf-dual-medallion">{avatarImg}</div>
            <span>{fullName.toUpperCase()}</span>
          </div>
          <div className="pf-dual-mini-right">
            <small>{p.dualRight?.tag || "<ENGINEERING />"}</small>
            <strong>{p.dualRight?.title || "Coder"}</strong>
            <p>{p.dualRight?.desc || ""}</p>
          </div>
        </div>
      );
  }
}
