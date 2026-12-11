import Image from "next/image";

type BrandProps = {
  size?: "sm" | "md" | "lg";
  tone?: "default" | "inverse";
  className?: string;
};

const dimensions = { sm: 24, md: 32, lg: 40 } as const;

/** Shared PaySplit identity using the original Figma-exported mark and a live text wordmark. */
export function Brand({ size = "md", tone = "default", className = "" }: BrandProps) {
  const dimension = dimensions[size];

  return (
    <span className={`paysplit-brand paysplit-brand--${size} paysplit-brand--${tone} ${className}`.trim()}>
      <span className="paysplit-brand__mark-window" aria-hidden="true" style={{ width: dimension, height: dimension }}>
        <Image
          className="paysplit-brand__mark-source"
          src="/images/paysplit-logo-dark.png"
          alt=""
          width={120}
          height={45}
          priority
        />
      </span>
      <span className="paysplit-brand__name">PaySplit</span>
    </span>
  );
}
