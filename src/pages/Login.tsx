import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function Login() {
  const { user, login, register, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success">("error");

  if (user) return <Navigate to="/" replace />;

  function validGmail(value: string) {
    return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(value.trim());
  }

  async function submit() {
    const cleanEmail = email.trim().toLowerCase();

    if (!validGmail(cleanEmail)) {
      setMessageType("error");
      setMessage("Please enter a valid Gmail address ending in @gmail.com.");
      return;
    }
    if (password.length < 6) {
      setMessageType("error");
      setMessage("Password must be at least 6 characters.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      if (mode === "login") {
        await login(cleanEmail, password);
        navigate("/");
      } else {
        await register(cleanEmail, password);
        setMode("login");
        setPassword("");
        setMessageType("success");
        setMessage("Verification email sent. Open your Gmail inbox, verify your address, then log in.");
      }
    } catch (error: any) {
      const code = String(error?.code || "");
      setMessageType("error");

      if (code.includes("gmail-required")) {
        setMessage("Only verified Gmail accounts can use Trading Toolkit.");
      } else if (code.includes("email-not-verified")) {
        setMessage("Your Gmail is not verified. Check your inbox for the verification email, verify it, then log in again.");
      } else if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
        setMessage("Incorrect email or password.");
      } else if (code.includes("email-already-in-use")) {
        setMessage("An account already exists with this Gmail address.");
      } else if (code.includes("invalid-email")) {
        setMessage("Please enter a valid Gmail address.");
      } else if (code.includes("weak-password")) {
        setMessage("Please choose a stronger password.");
      } else if (code.includes("too-many-requests")) {
        setMessage("Too many attempts. Please try again later.");
      } else {
        setMessage(error?.message || "Something went wrong. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function forgotPassword() {
    const cleanEmail = email.trim().toLowerCase();
    if (!validGmail(cleanEmail)) {
      setMessageType("error");
      setMessage("Please enter your Gmail address first.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      await resetPassword(cleanEmail);
      setMessageType("success");
      setMessage("Password reset email sent. Please check your Gmail inbox.");
    } catch (error: any) {
      setMessageType("error");
      const code = String(error?.code || "");
      if (code.includes("user-not-found")) setMessage("No account was found with this Gmail address.");
      else setMessage("Unable to send the password reset email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page" style={{ backgroundImage: 'url("/login-bg.jpg")', backgroundPosition: "center", backgroundSize: "cover", backgroundRepeat: "no-repeat" }}>
      <div className="login-overlay" />
      <div className="login-shell">
        <section className="login-brand-panel">
          <div className="login-brand">
            <img src="/icon-192.png" alt="Trading Toolkit" />
            <div><span>TRADING TOOLKIT</span><strong>Professional Trading Workspace</strong></div>
          </div>
          <div className="login-copy">
            <span className="eyebrow light">JOURNAL • ANALYTICS • DISCIPLINE</span>
            <h1>Trade with a plan.<br />Review with data.</h1>
            <p>One workspace for journaling, risk management, performance analytics, prop-firm goals and trading discipline.</p>
          </div>
          <div className="login-features"><span>✓ Verified Gmail access</span><span>✓ Mobile responsive</span><span>✓ Cloud-ready journal</span></div>
        </section>

        <section className="login-card">
          <div className="login-card-head">
            <span className="eyebrow">SECURE ACCESS</span>
            <h2>{mode === "login" ? "Login" : "Create Account"}</h2>
            <p>{mode === "login" ? "Sign in with your verified Gmail account." : "Create an account with a Gmail address you can verify."}</p>
          </div>

          <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@gmail.com" /></label>
          <label>Password<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" onKeyDown={(event) => { if (event.key === "Enter") submit(); }} /></label>

          {message && <div className={`login-message ${messageType === "success" ? "success" : ""}`}>{message}</div>}

          <button type="button" className="btn primary full" disabled={busy} onClick={submit}>{busy ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}</button>
          {mode === "login" && <button type="button" className="text-btn" disabled={busy} onClick={forgotPassword}>Forgot Password?</button>}
          <div className="login-divider"><span>OR</span></div>
          <button type="button" className="btn secondary full" disabled={busy} onClick={() => { setMode(mode === "login" ? "register" : "login"); setMessage(""); setPassword(""); }}>{mode === "login" ? "Create New Account" : "Already have an account? Login"}</button>
          <small className="login-foot">Trading Toolkit Pro • Verified Firebase Authentication</small>
          <small className="login-powered">Powered by Tasawar</small>
        </section>
      </div>
    </div>
  );
}
