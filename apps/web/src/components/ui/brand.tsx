import Image from "next/image";

type BrandProps = {
  size?: "sm" | "md" | "lg";
  tone?: "default" | "inverse";
  className?: string;
};

const dimensions = { sm: 25, md: 32, lg: 38 } as const;

/** Uses the exported Figma logo artwork rather than recreating the mark with CSS/SVG. */
export function Brand({ size = "md", tone = "default", className = "" }: BrandProps) {
  const dimension = dimensions[size];
  const src = tone === "inverse"
    ? "/images/paysplit-logo-light.png"
    : "/images/paysplit-logo-dark.png";

  return (
    <Image
      className={`paysplit-brand paysplit-brand--${size} ${className}`.trim()}
      src={src}
      alt="Paysplit"
      width={120}
      height={45}
      priority
      style={{ width: "auto", height: dimension, maxWidth: "none" }}
    />
  );
}
