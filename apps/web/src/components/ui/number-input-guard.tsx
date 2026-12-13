"use client";

import { useEffect } from "react";

/**
 * Native number inputs accept exponent notation (for example "1e3").
 * PaySplit amount fields are ordinary non-negative values, not scientific
 * notation, so reject exponent and sign characters consistently app-wide.
 */
export function NumberInputGuard() {
  useEffect(() => {
    const isNumberInput = (target: EventTarget | null): target is HTMLInputElement =>
      target instanceof HTMLInputElement && target.type === "number";

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isNumberInput(event.target)) return;
      if (["e", "E", "+", "-"].includes(event.key)) event.preventDefault();
    };
    const onBeforeInput = (event: InputEvent) => {
      if (!isNumberInput(event.target) || !event.data) return;
      if (/[eE+-]/.test(event.data)) event.preventDefault();
    };
    const onPaste = (event: ClipboardEvent) => {
      if (!isNumberInput(event.target)) return;
      const value = event.clipboardData?.getData("text") ?? "";
      if (!/^[0-9]*([.][0-9]*)?$/.test(value.trim())) event.preventDefault();
    };

    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("beforeinput", onBeforeInput, true);
    document.addEventListener("paste", onPaste, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("beforeinput", onBeforeInput, true);
      document.removeEventListener("paste", onPaste, true);
    };
  }, []);

  return null;
}
