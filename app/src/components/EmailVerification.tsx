import {Feedback} from "./Feedback";
import {MailCheck} from "lucide-react";
import {readableError} from "@/lib/notifications";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, ArrowLeft } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
export default function EmailVerification() {
  const auth = useAuth(),
    [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const remaining = Math.max(
    0,
    Math.ceil((+new Date(auth.challenge?.resendAt || 0) - now) / 1000),
  );
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await auth.verify(code);
    } catch (e) {
      setError(readableError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="account-verification">
      <div className="account-verification-seal"><MailCheck size={23} strokeWidth={1.2} aria-hidden="true"/></div>
      <p className="account-kicker">A secure connection to the House</p>
      <h1>Verify your email.</h1>
      <p>
        We’ve sent a six-digit verification code to{" "}
        <strong>{auth.challenge?.maskedEmail}</strong>.
      </p>
      <form onSubmit={submit}>
        <label>
          Verification code
          <input
            name="code"
            className="account-otp-input"
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            onPaste={(event) => {
              const digits = event.clipboardData
                .getData("text")
                .replace(/\D/g, "");
              if (digits.length === 6) {
                event.preventDefault();
                setCode(digits);
              }
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            autoFocus
            aria-describedby="otp-help"
          />
        </label>
        <p id="otp-help">
          Enter the code from your email. Never share it with anyone.
        </p>
        <div className="account-otp-feedback">
          {error && <Feedback tone="error" title="Please check your verification">{error}</Feedback>}
          {notice && <Feedback tone="success" title="A fresh code is on its way">{notice}</Feedback>}
        </div>
        <button
          className="account-primary"
          disabled={busy || code.length !== 6}
        >
          {busy ? "Checking your code…" : "Verify & continue"}
          <ArrowUpRight size={16} />
        </button>
      </form>
      <button
        className="account-text-button"
        disabled={busy || remaining > 0}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await auth.resend();
            setCode("");
            setNow(Date.now());
            setNotice("A new code has been requested. Use the latest email.");
          } catch (e) {
            setError(readableError(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {remaining > 0 ? `Resend code in ${remaining}s` : "Resend code"}
      </button>
      <button
        className="account-text-button"
        disabled={busy}
        onClick={auth.cancelVerification}
      >
        <ArrowLeft size={14} />
        Back to sign in
      </button>
    </div>
  );
}
