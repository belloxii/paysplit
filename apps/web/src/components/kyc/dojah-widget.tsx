"use client";

import { useEffect, useState } from "react";

type DojahEvent = "loading" | "begin" | "success" | "error" | "close" | "start";
type DojahConnectOptions = {
  app_id: string;
  p_key: string;
  type: "custom";
  config: { widget_id: string; debug: boolean };
  metadata: Record<string, string>;
  reference_id: string;
  gov_data: { bvn?: string; nin?: string };
  onSuccess: (data: unknown) => void;
  onError: (error: unknown) => void;
  onClose: (data: unknown) => void;
};

type DojahConnectInstance = { setup: () => void; open: () => void };
type DojahWindow = Window & {
  Connect?: new (options: DojahConnectOptions) => DojahConnectInstance;
  dojah?: { uri?: string };
};

type Props = {
  appId: string;
  publicKey: string;
  widgetId: string;
  referenceId: string;
  identityType: "NIN" | "BVN";
  identityNumber: string;
  onResponse: (event: DojahEvent, data?: unknown) => void;
};

const SCRIPT_ID = "paysplit-dojah-widget-sdk";
const DEFAULT_SCRIPT_URL = "https://widget.dojah.io/widget.js";
let scriptPromise: Promise<void> | null = null;
const openedReferences = new Set<string>();

/**
 * The React wrapper published by Dojah 0.0.6 injects a new script from
 * componentDidMount and does not remove it on unmount. That is unsafe under
 * React Strict Mode. Keep one shared script promise for the whole page and
 * open at most one widget per active verification reference.
 */
function loadDojahScript(): Promise<void> {
  const dojahWindow = window as DojahWindow;
  if (typeof dojahWindow.Connect === "function") return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    const script = existing ?? document.createElement("script");
    let settled = false;

    const cleanup = () => {
      script.removeEventListener("load", handleLoad);
      script.removeEventListener("error", handleError);
    };
    const handleLoad = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (typeof dojahWindow.Connect !== "function") {
        scriptPromise = null;
        reject(new Error("Dojah loaded but its Connect interface was not available."));
        return;
      }
      resolve();
    };
    const handleError = () => {
      if (settled) return;
      settled = true;
      cleanup();
      script.remove();
      scriptPromise = null;
      reject(new Error("The Dojah verification script could not be loaded. Check your connection and retry."));
    };

    if (existing) {
      if (typeof dojahWindow.Connect === "function") {
        resolve();
        return;
      }
      // An existing script without the expected global has already failed to
      // initialize; waiting for another load event here would hang forever.
      script.remove();
      scriptPromise = null;
      reject(new Error("A Dojah script tag already exists, but its Connect interface is missing. Reload the page and retry."));
      return;
    }

    script.id = SCRIPT_ID;
    script.src = dojahWindow.dojah?.uri || DEFAULT_SCRIPT_URL;
    script.async = true;
    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export function DojahWidget({ appId, publicKey, widgetId, referenceId, identityType, identityNumber, onResponse }: Props) {
  const [message, setMessage] = useState("Preparing secure verification…");

  useEffect(() => {
    let cancelled = false;

    onResponse("loading");
    void loadDojahScript()
      .then(() => {
        if (cancelled) return;
        const dojahWindow = window as DojahWindow;
        if (typeof dojahWindow.Connect !== "function") {
          throw new Error("Dojah's Connect interface is unavailable.");
        }
        if (openedReferences.has(referenceId)) return;

        openedReferences.add(referenceId);
        // Dojah may invoke onClose after onSuccess when the modal dismisses.
        // Accept only the first terminal callback so a late close cannot turn
        // a submitted verification back into a resumable/retryable session.
        let finished = false;
        const finish = (event: "success" | "error" | "close", data?: unknown) => {
          if (finished) return;
          finished = true;
          openedReferences.delete(referenceId);
          onResponse(event, data);
        };

        const connect = new dojahWindow.Connect({
          app_id: appId,
          p_key: publicKey,
          type: "custom",
          config: { widget_id: widgetId, debug: false },
          metadata: { product: "PaySplit" },
          reference_id: referenceId,
          // Dojah Web React SDK maps govData to Connect option `gov_data`.
          // Send only the selected identifier; never both NIN and BVN.
          gov_data: identityType === "NIN" ? { nin: identityNumber } : { bvn: identityNumber },
          onSuccess: data => finish("success", data),
          onError: error => finish("error", error),
          onClose: data => finish("close", data),
        });
        connect.setup();
        connect.open();
        setMessage("Dojah’s secure verification window has been opened.");
        onResponse("begin");
      })
      .catch(error => {
        if (cancelled) return;
        setMessage(error instanceof Error ? error.message : "Unable to initialize Dojah.");
        onResponse("error", error);
      });

    return () => {
      cancelled = true;
      // Do not remove the provider script: it is a page-level singleton.
      // The published SDK does not document a safe programmatic close method.
    };
  }, [appId, publicKey, widgetId, referenceId, identityType, identityNumber, onResponse]);

  return <p className="hint" role="status">{message}</p>;
}
