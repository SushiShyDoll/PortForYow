import { Link } from "react-router-dom";

interface BrandMarkProps {
  to?: string;
  size?: number;
  wordmarkClassName?: string;
}

export function BrandMark({ to = "/", size = 20, wordmarkClassName }: BrandMarkProps) {
  return (
    <Link to={to} className="brand" aria-label="PortForYow Home">
      <span className="brand-emblem" aria-hidden="true">
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M7.5 8.5H16.5M12 8.5V16.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="square"
          />
          <circle cx="15.8" cy="15.5" r="1.4" fill="#4E7276" />
        </svg>
      </span>
      <span className={wordmarkClassName}>PortForYow</span>
    </Link>
  );
}
