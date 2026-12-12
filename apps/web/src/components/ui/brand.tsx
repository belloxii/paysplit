"use client";

import Image from "next/image";

type BrandProps = {
  size?: "sm" | "md" | "lg";
  tone?: "default" | "inverse";
  className?: string;
};

const dimensions = {
  sm: { width: 88, height: 33 },
  md: { width: 120, height: 45 },
  lg: { width: 152, height: 57 },
} as const;

/** The official PaySplit logo asset, shared across public, auth and product surfaces. */
export function Brand({ size = "md", tone = "default", className = "" }: BrandProps) {
  const dimension = dimensions[size];

  return (
    <span
      className={`paysplit-brand paysplit-brand--${size} paysplit-brand--${tone} ${className}`.trim()}
      role="img"
      aria-label="PaySplit"
    >
      <Image
        className="paysplit-brand__image"
        src="/images/paysplit-logo-dark.png"
        alt=""
        width={120}
        height={45}
        priority
        style={{ width: dimension.width, height: dimension.height }}
      />
    </span>
  );
}
