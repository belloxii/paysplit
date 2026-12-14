"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  const router = useRouter();

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push("/dashboard");
  }

  return (
    <div className="pagehead">
      <div className="pagehead-copy">
        <div className="pagehead-topline">
          <small>{eyebrow}</small>
          <button type="button" className="secondary small page-back-button" onClick={goBack}>
            <ArrowLeft size={15} /> Back
          </button>
        </div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
