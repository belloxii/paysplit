"use client";

export function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="pagehead">
      <div className="pagehead-copy">
        <div className="pagehead-topline">
          <small>{eyebrow}</small>
        </div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
