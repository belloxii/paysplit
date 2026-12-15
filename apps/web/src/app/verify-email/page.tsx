"use client";

import Link from "next/link";
import { Brand } from "../../components/ui/brand";
import { ClipboardEvent, FormEvent, useEffect, useRef, useState } from "react";
import { ArrowRight, MailCheck } from "lucide-react";
import { ApiError, confirmEmailVerification, confirmEmailVerificationOtp, requestEmailVerification } from "../../lib/api";

function SixDigitCodeInput({ value, onChange, disabled = false }: {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
}) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  function updateFrom(index: number, rawValue: string) {
    const digits = rawValue.replace(/\D/g, "");
    if (!digits) {
      const next = value.padEnd(6, " ").split("");
      next[index] = " ";
      onChange(next.join(""));
      return;
    }

    const next = value.padEnd(6, " ").split("");
    digits.slice(0, 6 - index).split("").forEach((digit, offset) => {
      next[index + offset] = digit;
    });
    onChange(next.join(""));
    inputs.current[Math.min(index + digits.length, 5)]?.focus();
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    event.preventDefault();
    onChange(digits.padEnd(6, " "));
    inputs.current[Math.min(digits.length, 5)]?.focus();
  }

  return (
    <div
      role="group"
      aria-label="Six-digit verification code"
      onPaste={handlePaste}
      style={{ display: "flex", width: "100%", boxSizing: "border-box", gap: 10, justifyContent: "space-between", marginTop: 8 }}
    >
      {Array.from({ length: 6 }, (_, index) => (
        <input
          key={index}
          ref={element => { inputs.current[index] = element; }}
          aria-label={`Digit ${index + 1} of 6`}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          pattern="[0-9]*"
          maxLength={6}
          required
          disabled={disabled}
          value={value[index] && value[index] !== " " ? value[index] : ""}
          onChange={event => updateFrom(index, event.target.value)}
          onKeyDown={event => {
            if (event.key === "Backspace" && (!value[index] || value[index] === " ") && index > 0) {
              inputs.current[index - 1]?.focus();
            } else if (event.key === "ArrowLeft" && index > 0) {
              event.preventDefault();
              inputs.current[index - 1]?.focus();
            } else if (event.key === "ArrowRight" && index < 5) {
              event.preventDefault();
              inputs.current[index + 1]?.focus();
            }
          }}
          style={{
            width: "100%",
            height: 52,
            boxSizing: "border-box",
            padding: 0,
            textAlign: "center",
            fontSize: 22,
            fontWeight: 600,
            borderRadius: 10,
            flex: "1 1 0",
            minWidth: 0,
          }}
        />
      ))}
    </div>
  );
}

export default function VerifyEmailPage() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token") ?? "");
    setEmail(params.get("email") ?? "");
    setSent(params.get("sent") === "1");
    setResumed(params.get("resumed") === "1");
  }, []);

  async function request(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError("");
    setBusy(true);
    try {
      await requestEmailVerification(email.trim());
      setSent(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to send the verification email.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmWithLink() {
    if (!token) return;
    setError("");
    setBusy(true);
    try {
      await confirmEmailVerification(token);
      setVerified(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "This verification link is invalid or expired.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmWithCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await confirmEmailVerificationOtp(code.replace(/\s/g, ""));
      setVerified(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "This verification code is invalid or expired.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth figma-auth">
      <aside className="authside">
        <Link className="brand" href="/"><Brand size="lg" tone="inverse" /></Link>
        <div className="authside-copy">
          <small>ACCOUNT SECURITY</small>
          <h1>Confirm your<br/><em>email address.</em></h1>
          <p>Verify your email to protect your PaySplit account and continue setting it up.</p>
        </div>
        <div className="authside-foot">Sandbox environment · No real money movement</div>
      </aside>
      <section className="authmain">
        <div className="authbox">
          <small>EMAIL VERIFICATION</small>
          {verified ? (
            <>
              <MailCheck size={34} aria-hidden="true"/>
              <h2>Email verified</h2>
              <p>Your email address is confirmed. Sign in to continue to your Basic Profile onboarding.</p>
              <Link className="primary full linkbutton" href="/login?next=%2Fonboarding%2Fprofile">Continue to sign in <ArrowRight size={16}/></Link>
            </>
          ) : token ? (
            <>
              <h2>Verify your email</h2>
              <p>Confirm that you own the email address associated with this PaySplit account.</p>
              <button className="primary full" disabled={busy} onClick={() => void confirmWithLink()}>
                {busy ? "Verifying…" : "Verify email with magic link"} <ArrowRight size={16}/>
              </button>
              <p className="authfoot">Alternatively, enter the six-digit code sent in the same email.</p>
              <form onSubmit={confirmWithCode}>
                <label>Six-digit verification code</label>
                <SixDigitCodeInput value={code} onChange={setCode} disabled={busy}/>
                <button className="primary full" disabled={busy || code.replace(/\s/g, "").length !== 6}>
                  {busy ? "Verifying…" : "Verify with code"} <ArrowRight size={16}/>
                </button>
              </form>
            </>
          ) : (
            <>
              <h2>{sent ? "Check your inbox" : "Verify your email"}</h2>
              {sent && <div className="feedback success-feedback" role="status">{resumed
                ? "This account was created earlier but has not been verified. We’ve sent a fresh six-digit code and magic link. After verifying, sign in with the password you originally chose. If you no longer remember it, use Forgot password."
                : "We’ve sent a six-digit code and an alternative one-time magic link. Check your inbox and spam folder."}</div>}
              <p>{sent ? "Enter the six-digit code below, or open the magic link in the same email. The code expires in 10 minutes; the link expires in 24 hours." : "Enter the email address you used to create your PaySplit account. We’ll send a code and a magic link; either method will verify your email."}</p>
              <form onSubmit={request}>
                <label>Email address<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com"/></label>
                {!sent && (
                  <button className="primary full" disabled={busy || !email.trim()}>
                    {busy ? "Sending…" : "Send verification email"} <ArrowRight size={16}/>
                  </button>
                )}
              </form>
              {sent && (
                <>
                  <form onSubmit={confirmWithCode} className="verification-code-form">
                    <label>Six-digit verification code</label>
                    <SixDigitCodeInput value={code} onChange={setCode} disabled={busy}/>
                    <button className="primary full" disabled={busy || code.replace(/\s/g, "").length !== 6}>
                      {busy ? "Verifying…" : "Verify email with code"} <ArrowRight size={16}/>
                    </button>
                  </form>
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}>
                    <button type="button" className="secondary" onClick={() => void request()} disabled={busy || !email.trim()} style={{ padding: "8px 12px", fontSize: 11 }}>
                      {busy ? "Sending…" : "Resend code and magic link"}
                    </button>
                  </div>
                </>
              )}
            </>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="authfoot"><Link href="/login">Back to sign in</Link></div>
        </div>
      </section>
    </main>
  );
}
