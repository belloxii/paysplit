import type { CSSProperties } from "react";

type BrandProps = {
  size?: "sm" | "md" | "lg";
  tone?: "default" | "inverse";
  className?: string;
};

const dimensions = { sm: 25, md: 32, lg: 38 } as const;

/** Single PaySplit brand mark and wordmark, matching the Figma identity. */
export function Brand({ size = "md", tone = "default", className = "" }: BrandProps) {
  const dimension = dimensions[size];
  const style = { "--brand-mark-size": `${dimension}px` } as CSSProperties;

  return (
    <span className={`paysplit-brand paysplit-brand--${size} paysplit-brand--${tone} ${className}`.trim()} style={style}>
      <svg className="paysplit-brand__mark" viewBox="0 0 32 32" role="img" aria-label="PaySplit logo">
        <rect x="5" y="3" width="22" height="26" rx="7" fill="#2DA8F0" />
        <path d="M23.8 4.8 8.2 27.2" stroke="white" strokeWidth="4.5" strokeLinecap="round" />
      </svg>
      <span className="paysplit-brand__name">PaySplit</span>
    </span>
  );
}
