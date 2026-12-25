export type IconCategory = "social" | "dev" | "creative" | "contact" | "ui";
export type IconShape = "circle" | "rounded" | "pill" | "bare";
export type IconColorMode = "brand" | "mono";

export interface AppIconMeta {
  key: string;
  name: string;
  cat: IconCategory;
  /** Primary brand hex color */
  brand: string;
  /** Authentic background in Natural mode (supports gradients or crisp white for multicolor marks) */
  naturalBg: string;
  /** Contrasting foreground in Natural mode */
  naturalFg: string;
  /** Optional subtle border for light-backed multicolor badges */
  naturalBorder?: string;
  placeholder: string;
  isEmail?: boolean;
  /** Clean single-color currentColor SVG (used for Monochrome mode and tinted glyphs) */
  svg: string;
  /** Authentic original-color SVG (used in Natural mode; falls back to `svg` when single-tone) */
  naturalSvg?: string;
}

export const APP_ICONS: Record<string, AppIconMeta> = {
  facebook: {
    key: "facebook",
    name: "Facebook",
    cat: "social",
    brand: "#1877F2",
    naturalBg: "#1877F2",
    naturalFg: "#FFFFFF",
    placeholder: "https://facebook.com/yourname",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>',
  },
  instagram: {
    key: "instagram",
    name: "Instagram",
    cat: "social",
    brand: "#E4405F",
    naturalBg:
      "radial-gradient(circle at 30% 107%, #FDF497 0%, #FDF497 5%, #FD5949 45%, #D6249F 60%, #285AEB 90%)",
    naturalFg: "#FFFFFF",
    placeholder: "https://instagram.com/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>',
    naturalSvg:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="pfIgGrad" cx="30%" cy="107%" r="150%"><stop offset="0%" stop-color="#FDF497"/><stop offset="5%" stop-color="#FDF497"/><stop offset="45%" stop-color="#FD5949"/><stop offset="60%" stop-color="#D6249F"/><stop offset="90%" stop-color="#285AEB"/></radialGradient></defs><path fill="url(#pfIgGrad)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>',
  },
  github: {
    key: "github",
    name: "GitHub",
    cat: "dev",
    brand: "#181717",
    naturalBg: "#181717",
    naturalFg: "#FFFFFF",
    placeholder: "https://github.com/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.08 11.08 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>',
  },
  gmail: {
    key: "gmail",
    name: "Gmail",
    cat: "contact",
    brand: "#EA4335",
    naturalBg: "#FFFFFF",
    naturalFg: "#EA4335",
    naturalBorder: "1px solid rgba(30, 34, 38, 0.14)",
    placeholder: "hello@yourdomain.com",
    isEmail: true,
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4.25-8 5-8-5V6l8 5 8-5v2.25z"/></svg>',
    naturalSvg:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M3.5 20H7V11.5L2 7.75V18.5C2 19.33 2.67 20 3.5 20Z"/><path fill="#34A853" d="M17 20h3.5c.83 0 1.5-.67 1.5-1.5V7.75L17 11.5V20Z"/><path fill="#FBBC04" d="M17 5.5v6l5-3.75V6c0-1.85-2.12-2.91-3.6-1.8L17 5.5Z"/><path fill="#EA4335" d="M7 11.5v-6L12 9.25 17 5.5v6L12 15.25 7 11.5Z"/><path fill="#C5221F" d="M2 6v1.75L7 11.5v-6L5.6 4.2C4.12 3.09 2 4.15 2 6Z"/></svg>',
  },
  linkedin: {
    key: "linkedin",
    name: "LinkedIn",
    cat: "social",
    brand: "#0A66C2",
    naturalBg: "#0A66C2",
    naturalFg: "#FFFFFF",
    placeholder: "https://linkedin.com/in/yourname",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>',
  },
  x: {
    key: "x",
    name: "X (Twitter)",
    cat: "social",
    brand: "#0F1419",
    naturalBg: "#0F1419",
    naturalFg: "#FFFFFF",
    placeholder: "https://x.com/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
  },
  youtube: {
    key: "youtube",
    name: "YouTube",
    cat: "social",
    brand: "#FF0000",
    naturalBg: "#FF0000",
    naturalFg: "#FFFFFF",
    placeholder: "https://youtube.com/@yourchannel",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
  },
  tiktok: {
    key: "tiktok",
    name: "TikTok",
    cat: "social",
    brand: "#111111",
    naturalBg: "#111111",
    naturalFg: "#FFFFFF",
    placeholder: "https://tiktok.com/@yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2 6.34 6.34 0 0 0 9.49 21.54a6.34 6.34 0 0 0 6.34-6.34V8.76a8.18 8.18 0 0 0 4.76 1.52V6.83a4.84 4.84 0 0 1-1-.14z"/></svg>',
    naturalSvg:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#25F4EE" d="M18.8 5.9a4.8 4.8 0 0 1-3.6-4.1V1.5h-3.2v13.3a2.8 2.8 0 0 1-2.8 2.4 2.8 2.8 0 0 1-2.8-2.8 2.8 2.8 0 0 1 2.8-2.8c.26 0 .52.04.76.1V8.3a6.2 6.2 0 0 0-.76-.05 6.2 6.2 0 0 0-6.2 6.2 6.2 6.2 0 0 0 6.2 6.2 6.2 6.2 0 0 0 6.2-6.2V8.1a8 8 0 0 0 4.6 1.45V6.1a4.7 4.7 0 0 1-1.2-.2z"/><path fill="#FE2C55" d="M20.3 7.3a4.8 4.8 0 0 1-3.6-4.1V2.8h-3.2v13.3a2.8 2.8 0 0 1-2.8 2.4 2.8 2.8 0 0 1-2.8-2.8 2.8 2.8 0 0 1 2.8-2.8c.26 0 .52.04.76.1V9.6a6.2 6.2 0 0 0-.76-.05 6.2 6.2 0 0 0-6.2 6.2 6.2 6.2 0 0 0 6.2 6.2 6.2 6.2 0 0 0 6.2-6.2V9.4a8 8 0 0 0 4.6 1.45V7.4a4.7 4.7 0 0 1-1.2-.1z"/><path fill="#FFFFFF" d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2 6.34 6.34 0 0 0 9.49 21.54a6.34 6.34 0 0 0 6.34-6.34V8.76a8.18 8.18 0 0 0 4.76 1.52V6.83a4.84 4.84 0 0 1-1-.14z"/></svg>',
  },
  discord: {
    key: "discord",
    name: "Discord",
    cat: "social",
    brand: "#5865F2",
    naturalBg: "#5865F2",
    naturalFg: "#FFFFFF",
    placeholder: "https://discord.gg/yourinvite",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.06.06 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>',
  },
  reddit: {
    key: "reddit",
    name: "Reddit",
    cat: "social",
    brand: "#FF4500",
    naturalBg: "#FF4500",
    naturalFg: "#FFFFFF",
    placeholder: "https://reddit.com/u/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5.8 11.33c.02.16.03.33.03.5 0 2.55-2.97 4.62-6.63 4.62-3.66 0-6.63-2.07-6.63-4.62 0-.17.01-.34.04-.5a1.5 1.5 0 0 1-.86-1.35 1.51 1.51 0 0 1 2.55-1.1c1.05-.75 2.48-1.23 4.07-1.28l.85-3.98a.46.46 0 0 1 .55-.35l2.77.59a1.12 1.12 0 1 1-.16.75l-2.36-.5-.72 3.4c1.54.07 2.93.54 3.96 1.28a1.51 1.51 0 0 1 2.55 1.1c0 .59-.35 1.1-.86 1.35zM9.25 12.25a1.13 1.13 0 1 0 0 2.25 1.13 1.13 0 0 0 0-2.25zm5.5 0a1.13 1.13 0 1 0 0 2.25 1.13 1.13 0 0 0 0-2.25zm-5.22 3.6c-.18-.17-.18-.45 0-.62.17-.18.45-.18.62 0 .64.63 1.85.68 1.85.68s1.21-.05 1.85-.68a.44.44 0 0 1 .62.62c-.86.86-2.33.94-2.47.94-.14 0-1.61-.08-2.47-.94z"/></svg>',
  },
  threads: {
    key: "threads",
    name: "Threads",
    cat: "social",
    brand: "#101010",
    naturalBg: "#101010",
    naturalFg: "#FFFFFF",
    placeholder: "https://threads.net/@yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.85 13.85 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"/></svg>',
  },
  dribbble: {
    key: "dribbble",
    name: "Dribbble",
    cat: "creative",
    brand: "#EA4C89",
    naturalBg: "#EA4C89",
    naturalFg: "#FFFFFF",
    placeholder: "https://dribbble.com/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.6 4.61a8.24 8.24 0 0 1 1.85 5.15c-.27-.05-2.97-.61-5.69-.26-.06-.14-.12-.28-.19-.43-.17-.4-.36-.8-.55-1.19 2.98-1.22 4.35-2.98 4.58-3.27zM12 3.74c2.1 0 4.02.79 5.47 2.08-.18.25-1.42 1.88-4.26 2.95-1.31-2.4-2.76-4.37-2.99-4.67.57-.23 1.17-.36 1.78-.36zm-3.66 1.04c.21.28 1.63 2.26 2.95 4.61-3.73.99-7.01.97-7.37.96a8.29 8.29 0 0 1 4.42-5.57zM3.73 12.01v-.25c.35.01 4.24.06 8.24-1.14.23.45.45.91.65 1.37-.1.03-.21.06-.31.09-4.14 1.34-6.34 4.99-6.52 5.3a8.24 8.24 0 0 1-2.06-5.37zm8.27 8.25a8.2 8.2 0 0 1-5.05-1.74c.14-.28 1.82-3.48 6.46-5.09.02-.01.04-.01.06-.02 1.15 2.99 1.63 5.51 1.76 6.23a8.24 8.24 0 0 1-3.23.62zm4.82-1.34c-.11-.65-.54-3.04-1.61-5.88 2.52-.4 4.72.25 4.99.34a8.28 8.28 0 0 1-3.38 5.54z"/></svg>',
  },
  behance: {
    key: "behance",
    name: "Behance",
    cat: "creative",
    brand: "#1769FF",
    naturalBg: "#1769FF",
    naturalFg: "#FFFFFF",
    placeholder: "https://behance.net/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.84 10.89c1.24-.56 1.94-1.52 1.94-2.85 0-2.18-1.63-3.29-4.18-3.29H2v13.5h5.04c2.85 0 4.61-1.37 4.61-3.95 0-1.65-.83-2.96-2.81-3.41zM4.6 7h1.9c1.05 0 1.72.42 1.72 1.35 0 .97-.69 1.44-1.65 1.44H4.6V7zm2.16 9H4.6v-3.5h2.25c1.19 0 2.02.49 2.02 1.75 0 1.31-.89 1.75-2.11 1.75zm11.79-9.25h-5.3V5.25h5.3v1.5zm-2.55 1.4c-3.05 0-5.1 2.27-5.1 5.23 0 3.09 2.01 5.12 5.23 5.12 2.27 0 3.96-1.01 4.67-2.93h-2.54c-.34.67-1.08 1.04-2.02 1.04-1.46 0-2.46-.83-2.61-2.36h7.39c.07-.37.1-.76.1-1.15 0-2.96-1.85-4.95-5.12-4.95zm-2.34 4.18c.18-1.36 1.03-2.19 2.34-2.19 1.34 0 2.15.83 2.28 2.19h-4.62z"/></svg>',
  },
  figma: {
    key: "figma",
    name: "Figma",
    cat: "creative",
    brand: "#A259FF",
    naturalBg: "#1E1E1E",
    naturalFg: "#FFFFFF",
    placeholder: "https://figma.com/@yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.5 2A3.5 3.5 0 0 0 5 5.5 3.5 3.5 0 0 0 8.5 9H12V2H8.5zm0 7A3.5 3.5 0 0 0 5 12.5 3.5 3.5 0 0 0 8.5 16H12V9H8.5zm0 7A3.5 3.5 0 0 0 5 19.5 3.5 3.5 0 0 0 8.5 23a3.5 3.5 0 0 0 3.5-3.5V16H8.5zM12 2v7h3.5A3.5 3.5 0 0 0 19 5.5 3.5 3.5 0 0 0 15.5 2H12zm3.5 7A3.5 3.5 0 1 0 19 12.5 3.5 3.5 0 0 0 15.5 9z"/></svg>',
    naturalSvg:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#0ACF83" d="M8.5 23a3.5 3.5 0 0 0 3.5-3.5V16H8.5a3.5 3.5 0 0 0 0 7z"/><path fill="#A259FF" d="M5 12.5A3.5 3.5 0 0 1 8.5 9H12v7H8.5A3.5 3.5 0 0 1 5 12.5z"/><path fill="#F24E1E" d="M5 5.5A3.5 3.5 0 0 1 8.5 2H12v7H8.5A3.5 3.5 0 0 1 5 5.5z"/><path fill="#FF7262" d="M12 2h3.5a3.5 3.5 0 1 1 0 7H12V2z"/><path fill="#1ABCFE" d="M19 12.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z"/></svg>',
  },
  spotify: {
    key: "spotify",
    name: "Spotify",
    cat: "creative",
    brand: "#1DB954",
    naturalBg: "#1DB954",
    naturalFg: "#FFFFFF",
    placeholder: "https://open.spotify.com/user/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.62.62 0 0 1-.86.2c-2.35-1.44-5.31-1.76-8.8-.96a.62.62 0 1 1-.28-1.21c3.82-.87 7.09-.5 9.74 1.11.29.18.38.57.2.86zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.69-1.65-6.79-2.13-9.97-1.16a.78.78 0 1 1-.45-1.49c3.63-1.1 8.15-.57 11.23 1.32.37.23.48.71.26 1.07zm.11-2.83C14.68 8.95 9.37 8.78 6.29 9.71a.94.94 0 0 1-.54-1.8c3.54-1.07 9.41-.87 13.11 1.33a.94.94 0 0 1-.95 1.63z"/></svg>',
  },
  twitch: {
    key: "twitch",
    name: "Twitch",
    cat: "creative",
    brand: "#9146FF",
    naturalBg: "#9146FF",
    naturalFg: "#FFFFFF",
    placeholder: "https://twitch.tv/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.265 3 3 6.236v13.223h4.502V22l2.531-2.541h3.8L19 14.294V3H4.265zm13.229 10.553-2.531 2.532h-4.501l-2.25 2.25v-2.25H5.25V4.5h12.244v9.053zM14.7 7.5h1.5v4.5h-1.5V7.5zm-4.125 0h1.5v4.5h-1.5V7.5z"/></svg>',
  },
  pinterest: {
    key: "pinterest",
    name: "Pinterest",
    cat: "creative",
    brand: "#E60023",
    naturalBg: "#E60023",
    naturalFg: "#FFFFFF",
    placeholder: "https://pinterest.com/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.242 2.636 7.868 6.357 9.327-.088-.792-.167-2.008.035-2.873.182-.781 1.175-4.978 1.175-4.978s-.3-.6-.3-1.487c0-1.392.807-2.432 1.812-2.432.854 0 1.267.641 1.267 1.41 0 .859-.547 2.143-.829 3.333-.236.996.5 1.808 1.482 1.808 1.779 0 3.146-1.876 3.146-4.584 0-2.397-1.722-4.073-4.181-4.073-2.848 0-4.52 2.136-4.52 4.345 0 .861.331 1.784.745 2.285a.3.3 0 0 1 .069.288c-.076.316-.245.996-.278 1.135-.044.183-.145.222-.335.134-1.251-.582-2.033-2.411-2.033-3.88 0-3.159 2.295-6.06 6.617-6.06 3.474 0 6.174 2.476 6.174 5.785 0 3.452-2.176 6.23-5.197 6.23-1.015 0-1.969-.527-2.295-1.15l-.624 2.38c-.226.87-.836 1.96-1.245 2.625.938.29 1.933.446 2.966.446 5.531 0 10.017-4.486 10.017-10.017C22.034 6.486 17.548 2 12.017 2z"/></svg>',
  },
  medium: {
    key: "medium",
    name: "Medium",
    cat: "creative",
    brand: "#000000",
    naturalBg: "#000000",
    naturalFg: "#FFFFFF",
    placeholder: "https://medium.com/@yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.54 12a6.8 6.8 0 0 1-6.77 6.82A6.8 6.8 0 0 1 0 12a6.8 6.8 0 0 1 6.77-6.82A6.8 6.8 0 0 1 13.54 12zm7.42 0c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42zM24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z"/></svg>',
  },
  gitlab: {
    key: "gitlab",
    name: "GitLab",
    cat: "dev",
    brand: "#FC6D26",
    naturalBg: "#FFFFFF",
    naturalFg: "#FC6D26",
    naturalBorder: "1px solid rgba(30, 34, 38, 0.14)",
    placeholder: "https://gitlab.com/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m22.65 14.39-1.27-3.9L18.85 2.7a.55.55 0 0 0-1.05 0l-2.52 7.79H8.72L6.2 2.7a.55.55 0 0 0-1.05 0L2.62 10.49l-1.27 3.9a.89.89 0 0 0 .32 1L12 22.89l10.33-7.5a.89.89 0 0 0 .32-1z"/></svg>',
    naturalSvg:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#E24329" d="M12 22.89l3.84-11.82H8.16L12 22.89z"/><path fill="#FC6D26" d="M12 22.89L8.16 11.07H2.62L12 22.89z"/><path fill="#FCA326" d="M2.62 11.07l-1.27 3.9a.89.89 0 0 0 .32 1L12 22.89 2.62 11.07z"/><path fill="#E24329" d="M2.62 11.07h5.54L5.78 3.74a.44.44 0 0 0-.84 0l-2.32 7.33z"/><path fill="#FC6D26" d="M12 22.89l3.84-11.82h5.54L12 22.89z"/><path fill="#FCA326" d="M21.38 11.07l1.27 3.9a.89.89 0 0 1-.32 1L12 22.89l9.38-11.82z"/><path fill="#E24329" d="M21.38 11.07h-5.54l2.38-7.33a.44.44 0 0 1 .84 0l2.32 7.33z"/></svg>',
  },
  codepen: {
    key: "codepen",
    name: "CodePen",
    cat: "dev",
    brand: "#1E1F26",
    naturalBg: "#1E1F26",
    naturalFg: "#FFFFFF",
    placeholder: "https://codepen.io/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"/><line x1="12" y1="22" x2="12" y2="15.5"/><polyline points="22 8.5 12 15.5 2 8.5"/><polyline points="2 15.5 12 8.5 22 15.5"/><line x1="12" y1="2" x2="12" y2="8.5"/></svg>',
  },
  stackoverflow: {
    key: "stackoverflow",
    name: "Stack Overflow",
    cat: "dev",
    brand: "#F48024",
    naturalBg: "#FFFFFF",
    naturalFg: "#F48024",
    naturalBorder: "1px solid rgba(30, 34, 38, 0.14)",
    placeholder: "https://stackoverflow.com/users/yourid",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.36 20.2v-5.38h1.79V22H3v-7.18h1.8v5.38h12.56zM6.77 14.32l.37-1.76 8.79 1.85-.37 1.76-8.79-1.85zm1.16-4.21.76-1.61 8.14 3.78-.76 1.62-8.14-3.79zm2.26-3.99 1.15-1.38 6.9 5.76-1.15 1.37-6.9-5.75zm4.45-4.25L20 9.08l-1.44 1.07-5.36-7.21 1.44-1.07zM6.59 18.41v-1.8h8.98v1.8H6.59z"/></svg>',
    naturalSvg:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#BCBBBB" d="M17.36 20.2v-5.38h1.79V22H3v-7.18h1.8v5.38h12.56z"/><path fill="#F48024" d="M6.77 14.32l.37-1.76 8.79 1.85-.37 1.76-8.79-1.85zm1.16-4.21.76-1.61 8.14 3.78-.76 1.62-8.14-3.79zm2.26-3.99 1.15-1.38 6.9 5.76-1.15 1.37-6.9-5.75zm4.45-4.25L20 9.08l-1.44 1.07-5.36-7.21 1.44-1.07zM6.59 18.41v-1.8h8.98v1.8H6.59z"/></svg>',
  },
  whatsapp: {
    key: "whatsapp",
    name: "WhatsApp",
    cat: "contact",
    brand: "#25D366",
    naturalBg: "#25D366",
    naturalFg: "#FFFFFF",
    placeholder: "https://wa.me/1234567890",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.94 9.94 0 0 0-8.6 14.9L2 22l5.26-1.38A9.94 9.94 0 1 0 12.04 2zm0 18.2a8.26 8.26 0 0 1-4.21-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.26 8.26 0 1 1 7.0 3.86zm4.53-6.18c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.16.25-.64.8-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.24-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.84-.2-.48-.41-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.57c.13.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.07-.1-.23-.17-.48-.29z"/></svg>',
  },
  telegram: {
    key: "telegram",
    name: "Telegram",
    cat: "contact",
    brand: "#26A5E4",
    naturalBg: "linear-gradient(180deg, #37AEE2 0%, #1E96C8 100%)",
    naturalFg: "#FFFFFF",
    placeholder: "https://t.me/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.2c.24-.97-.65-1.76-1.58-1.4L2.76 9.57c-.96.37-.92 1.74.06 2.05l4.47 1.4 1.72 5.4c.23.72 1.15.92 1.66.36l2.44-2.66 4.78 3.51c.73.54 1.78.14 1.98-.75L21.9 4.2zm-12.1 8.53 8.18-5.15c.2-.13.42.14.25.31l-6.64 6.2c-.23.21-.38.5-.42.81l-.27 2.02c-.04.27-.42.3-.5.04l-.95-3.13c-.12-.39.02-.83.35-1.1z"/></svg>',
  },
  website: {
    key: "website",
    name: "Website",
    cat: "contact",
    brand: "#2563EB",
    naturalBg: "linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)",
    naturalFg: "#FFFFFF",
    placeholder: "https://yourwebsite.com",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  },
  // UI & Portfolio Vector Icons (Lucide-inspired crisp monochrome / accent icons)
  sparkles: {
    key: "sparkles",
    name: "Sparkles",
    cat: "ui",
    brand: "#4E7276",
    naturalBg: "#4E7276",
    naturalFg: "#FFFFFF",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3Z"/></svg>',
  },
  star: {
    key: "star",
    name: "Star",
    cat: "ui",
    brand: "#D97706",
    naturalBg: "#F59E0B",
    naturalFg: "#FFFFFF",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  },
  briefcase: {
    key: "briefcase",
    name: "Work",
    cat: "ui",
    brand: "#1E2226",
    naturalBg: "#334155",
    naturalFg: "#FFFFFF",
    placeholder: "#projects",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>',
  },
  code: {
    key: "code",
    name: "Code",
    cat: "ui",
    brand: "#4F46E5",
    naturalBg: "#4F46E5",
    naturalFg: "#FFFFFF",
    placeholder: "#projects",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
  },
  terminal: {
    key: "terminal",
    name: "Terminal",
    cat: "ui",
    brand: "#0F172A",
    naturalBg: "#0F172A",
    naturalFg: "#4ADE80",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
  },
  mail: {
    key: "mail",
    name: "Email",
    cat: "ui",
    brand: "#0EA5E9",
    naturalBg: "#0EA5E9",
    naturalFg: "#FFFFFF",
    placeholder: "hello@yourdomain.com",
    isEmail: true,
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 7L2 7"/></svg>',
  },
  phone: {
    key: "phone",
    name: "Phone",
    cat: "ui",
    brand: "#10B981",
    naturalBg: "#10B981",
    naturalFg: "#FFFFFF",
    placeholder: "tel:+1234567890",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  },
  mappin: {
    key: "mappin",
    name: "Location",
    cat: "ui",
    brand: "#E11D48",
    naturalBg: "#E11D48",
    naturalFg: "#FFFFFF",
    placeholder: "https://maps.google.com",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  },
  download: {
    key: "download",
    name: "Resume",
    cat: "ui",
    brand: "#1E2226",
    naturalBg: "#1E2226",
    naturalFg: "#FFFFFF",
    placeholder: "https://yourdomain.com/resume.pdf",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  },
  extlink: {
    key: "extlink",
    name: "Open Link",
    cat: "ui",
    brand: "#4E7276",
    naturalBg: "#4E7276",
    naturalFg: "#FFFFFF",
    placeholder: "https://yourproject.com",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
  },
  award: {
    key: "award",
    name: "Award",
    cat: "ui",
    brand: "#B45309",
    naturalBg: "#D97706",
    naturalFg: "#FFFFFF",
    placeholder: "#certifications",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
  },
  layers: {
    key: "layers",
    name: "Stack",
    cat: "ui",
    brand: "#6366F1",
    naturalBg: "#6366F1",
    naturalFg: "#FFFFFF",
    placeholder: "#skills",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  },
  palette: {
    key: "palette",
    name: "Design",
    cat: "ui",
    brand: "#EC4899",
    naturalBg: "#EC4899",
    naturalFg: "#FFFFFF",
    placeholder: "#projects",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
  },
  camera: {
    key: "camera",
    name: "Photo",
    cat: "ui",
    brand: "#334155",
    naturalBg: "#334155",
    naturalFg: "#FFFFFF",
    placeholder: "#gallery",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
  },
  music: {
    key: "music",
    name: "Audio",
    cat: "ui",
    brand: "#8B5CF6",
    naturalBg: "#8B5CF6",
    naturalFg: "#FFFFFF",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  },
  heart: {
    key: "heart",
    name: "Heart",
    cat: "ui",
    brand: "#F43F5E",
    naturalBg: "#F43F5E",
    naturalFg: "#FFFFFF",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
  },
  check: {
    key: "check",
    name: "Verified",
    cat: "ui",
    brand: "#059669",
    naturalBg: "#059669",
    naturalFg: "#FFFFFF",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  },
  rocket: {
    key: "rocket",
    name: "Launch",
    cat: "ui",
    brand: "#EA580C",
    naturalBg: "#EA580C",
    naturalFg: "#FFFFFF",
    placeholder: "#projects",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>',
  },
  calendar: {
    key: "calendar",
    name: "Book Call",
    cat: "ui",
    brand: "#0284C7",
    naturalBg: "#0284C7",
    naturalFg: "#FFFFFF",
    placeholder: "https://cal.com/yourhandle",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  },
  clock: {
    key: "clock",
    name: "Hours",
    cat: "ui",
    brand: "#475569",
    naturalBg: "#475569",
    naturalFg: "#FFFFFF",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  },
  zap: {
    key: "zap",
    name: "Fast",
    cat: "ui",
    brand: "#CA8A04",
    naturalBg: "#EAB308",
    naturalFg: "#FFFFFF",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  },
  shield: {
    key: "shield",
    name: "Security",
    cat: "ui",
    brand: "#0F766E",
    naturalBg: "#0F766E",
    naturalFg: "#FFFFFF",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  },
  send: {
    key: "send",
    name: "Send",
    cat: "ui",
    brand: "#2563EB",
    naturalBg: "#2563EB",
    naturalFg: "#FFFFFF",
    placeholder: "#pf-contact",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
  },
  arrowup: {
    key: "arrowup",
    name: "Arrow",
    cat: "ui",
    brand: "#1E2226",
    naturalBg: "#1E2226",
    naturalFg: "#FFFFFF",
    placeholder: "#top",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>',
  },
};

export const APP_ICON_LIST: AppIconMeta[] = Object.values(APP_ICONS);

export function getAppIconMeta(appKey?: string): AppIconMeta {
  return APP_ICONS[String(appKey || "website").toLowerCase()] ?? APP_ICONS.website;
}

/**
 * Resolves exact background, foreground, border, and SVG markup for an app icon
 * in either Natural (original brand colors & multicolor vectors) or Monochrome mode.
 */
export function resolveAppIconVisual(
  meta: AppIconMeta,
  shape: IconShape,
  colorMode: IconColorMode,
  customBg?: string,
  customFg?: string
): { bg: string; fg: string; border?: string; svg: string } {
  const isMono = colorMode === "mono";
  const monoColor = "#1E2226";

  if (isMono) {
    const bg = customBg || monoColor;
    const fg = customFg || (shape === "bare" ? monoColor : "#FFFFFF");
    return { bg, fg, svg: meta.svg };
  }

  // Natural mode: preserve authentic multi-color brand vectors & gradients
  if (shape === "bare") {
    return {
      bg: "transparent",
      fg: customFg || meta.brand,
      svg: meta.naturalSvg || meta.svg,
    };
  }

  const bg = customBg || meta.naturalBg;
  const fg = customFg || meta.naturalFg;
  // For filled Instagram badge, keep crisp white glyph on the iconic radial gradient background;
  // for multicolor marks on light/dark badges (Gmail, Figma, GitLab, StackOverflow, TikTok), use naturalSvg!
  const useMultiColorGlyph = meta.key !== "instagram" && Boolean(meta.naturalSvg);
  return {
    bg,
    fg,
    border: customBg ? undefined : meta.naturalBorder,
    svg: useMultiColorGlyph ? meta.naturalSvg! : meta.svg,
  };
}

export function normalizeUserUrl(raw: unknown, appKey?: string): string {
  const val = String(raw || "").trim();
  if (!val) return "";
  if (/^(https?:|mailto:|tel:)/i.test(val)) return val;
  if (appKey === "gmail" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
    return `mailto:${val}`;
  }
  return `https://${val}`;
}
