import type { CSSProperties } from "react";

export type MeyuPose =
  | "welcome"
  | "presenting"
  | "working"
  | "encouraging"
  | "celebrating"
  | "thinking"
  | "confused"
  | "sleeping"
  | "default";

export type MeyuAnimation = "none" | "float" | "breathe" | "nod" | "tilt" | "celebrate" | "pop";
export type MeyuShadow = "none" | "soft" | "subtle" | "dark";

interface PoseMeta {
  id: MeyuPose;
  src: string;
  alt: string;
}

const BASE_DIR = "/assets/Meyu";

export const MEYU_POSES: Record<MeyuPose, PoseMeta> = {
  welcome: {
    id: "welcome",
    src: `${BASE_DIR}/Meyu_welcome.webp`,
    alt: "Meyu welcoming you to PortForYow with an open gesture and warm smile",
  },
  presenting: {
    id: "presenting",
    src: `${BASE_DIR}/Meyu_presenting.webp`,
    alt: "Meyu presenting portfolio options with a confident smile",
  },
  working: {
    id: "working",
    src: `${BASE_DIR}/Meyu_working.webp`,
    alt: "Meyu sitting with a tablet and stylus, working alongside you on your portfolio",
  },
  encouraging: {
    id: "encouraging",
    src: `${BASE_DIR}/Meyu_encouraging.webp`,
    alt: "Meyu cheering you on with an encouraging smile",
  },
  celebrating: {
    id: "celebrating",
    src: `${BASE_DIR}/Meyu_celebrating.webp`,
    alt: "Meyu happily celebrating your portfolio milestone",
  },
  thinking: {
    id: "thinking",
    src: `${BASE_DIR}/Meyu_thinking.webp`,
    alt: "Meyu thoughtfully resting her chin on her hand while working on ideas",
  },
  confused: {
    id: "confused",
    src: `${BASE_DIR}/Meyu_confused.webp`,
    alt: "Meyu looking gently puzzled while helping resolve an issue",
  },
  sleeping: {
    id: "sleeping",
    src: `${BASE_DIR}/Meyu_sleeping.webp`,
    alt: "Meyu resting peacefully while waiting for you to start",
  },
  default: {
    id: "default",
    src: `${BASE_DIR}/Meyu_default.webp`,
    alt: "Meyu serving a sizzling dish with the caption Let Us Cook",
  },
};

const preloaded = new Set<string>();

export function preloadMeyuPoses(poses: MeyuPose[]): void {
  if (typeof Image === "undefined") return;
  for (const pose of poses) {
    const meta = MEYU_POSES[pose];
    if (!meta || preloaded.has(meta.src)) continue;
    preloaded.add(meta.src);
    const img = new Image();
    img.src = meta.src;
  }
}

export interface MeyuMascotProps {
  pose?: MeyuPose;
  animation?: MeyuAnimation;
  shadow?: MeyuShadow;
  width?: number | string;
  height?: number | string;
  alt?: string;
  decorative?: boolean;
  className?: string;
  id?: string;
}

export function MeyuMascot({
  pose = "welcome",
  animation = "none",
  shadow = "none",
  width = 120,
  height,
  alt,
  decorative = false,
  className = "",
  id,
}: MeyuMascotProps) {
  const meta = MEYU_POSES[pose] ?? MEYU_POSES.welcome;
  const normW = typeof width === "number" ? `${width}px` : width;
  const normH =
    height !== undefined ? (typeof height === "number" ? `${height}px` : height) : undefined;

  const style: CSSProperties = {
    width: normW,
    ...(normH ? { height: normH } : {}),
  };

  return (
    <span
      id={id}
      className={`meyu-mascot ${className}`.trim()}
      data-pose={meta.id}
      data-animation={animation}
      data-shadow={shadow}
      style={style}
      aria-hidden={decorative || undefined}
    >
      <img
        className="meyu-mascot-img"
        src={meta.src}
        alt={decorative ? "" : (alt ?? meta.alt)}
        width={512}
        height={512}
        decoding="async"
      />
    </span>
  );
}
