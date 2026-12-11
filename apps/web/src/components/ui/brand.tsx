import Image from "next/image";

type BrandProps = {
  size?: "sm" | "md" | "lg";
  tone?: "default" | "inverse";
  className?: string;
};

const dimensions = { sm: 24, md: 32, lg: 40 } as const;

/** Shared PaySplit identity: brand symbol plus accessible, live text wordmark. */
export function Brand({ size = "md", tone = "default", className = "" }: BrandProps) {
  const dimension = dimensions[size];

  return (
    <span className={`paysplit-brand paysplit-brand--${size} paysplit-brand--${tone} ${className}`.trim()}>
      <Image
        className="paysplit-brand__mark"
        src="/icon.svg"
        alt=""
        aria-hidden="true"
        width={dimension}
        height={dimension}
        priority
      />
      <span className="paysplit-brand__name">PaySplit</span>
    </span>
  );
}
