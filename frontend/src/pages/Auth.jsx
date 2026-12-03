
import { useState } from "react";
import api from "../api";
import { Link, useLocation, useNavigate } from "react-router-dom";

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  function showMessage(text, type = "error") {
    setMessage(text);
    setMessageType(type);
  }

  function getError(error) {
    const data = error.response?.data;

    if (!data) return error.message || "Something went wrong.";

    if (typeof data === "string") return data;

    return Object.entries(data)
      .map(([key, value]) => {
        const text = Array.isArray(value) ? value.join(", ") : value;
        return `${key === "detail" ? "" : key + ": "}${text}`;
      })
      .join(" | ");
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;

    setMessage("");

    if (mode === "register" && password !== passwordConfirm) {
      showMessage("Passwords do not match.");
      return;
    }

    if (mode === "reset" && newPassword.length < 8) {
      showMessage("Your new password must contain at least 8 characters.");
      return;
    }

    setBusy(true);

    try {
      let response;

      if (mode === "register") {
        response = await api.post("accounts/register/", {
          email,
          password,
          password_confirm: passwordConfirm
        });

        setMode("verify");
        showMessage(
          response.data.message || "Registration started. Enter the OTP sent to your email.",
          "success"
        );

      } else if (mode === "verify") {
        response = await api.post("accounts/verify-otp/", {
          email,
          otp
        });

        setOtp("");
        setMode("login");
        showMessage("Email verified successfully. You can now log in.", "success");

      } else if (mode === "forgot") {
        response = await api.post("accounts/forgot-password/", {
          email
        });

        setMode("reset");
        showMessage(
          response.data.message || "If your account exists, a password reset OTP has been sent.",
          "success"
        );

      } else if (mode === "reset") {
        response = await api.post("accounts/reset-password/", {
          email,
          otp,
          new_password: newPassword
        });

        setPassword("");
        setNewPassword("");
        setOtp("");
        setMode("login");

        showMessage(
          response.data.message || "Password reset successfully. Please log in.",
          "success"
        );

      } else {
        response = await api.post("accounts/login/", {
          email,
          password
        });

        localStorage.setItem("verdant_access", response.data.access);
        localStorage.setItem("verdant_refresh", response.data.refresh);

        await onLogin();

        navigate(location.state?.from || "/", { replace: true });
      }

    } catch (error) {
      console.error("Authentication error:", error);
      showMessage(getError(error));
    } finally {
      setBusy(false);
    }
  }

  async function resendOTP() {
    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      await api.post("accounts/resend-otp/", { email });
      showMessage("A new OTP has been requested. Check your email.", "success");
    } catch (error) {
      showMessage(getError(error));
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setMessage("");
    setOtp("");
    setPassword("");
    setPasswordConfirm("");
    setNewPassword("");
  }

  const titles = {
    login: "Welcome Back",
    register: "Create Your Account",
    verify: "Verify Your Email",
    forgot: "Forgot Password?",
    reset: "Reset Your Password"
  };

  const descriptions = {
    login: "Sign in to continue your green journey.",
    register: "Join VERDANT and bring nature closer to home.",
    verify: "Enter the verification code sent to your email.",
    forgot: "Enter your registered email to receive a reset OTP.",
    reset: "Enter your OTP and choose a new password."
  };

  return (
    <main className="verdant-auth-page">

      <div className="auth-decoration auth-decoration-one"></div>
      <div className="auth-decoration auth-decoration-two"></div>

      <section className="verdant-auth-card">

        <Link to="/" className="auth-brand">
          <span>VERDANT</span>
          <small>GROW A LITTLE HAPPINESS</small>
        </Link>

        <div className="auth-heading">
          <span className="eyebrow">WELCOME TO VERDANT</span>
          <h1>{titles[mode]}</h1>
          <p>{descriptions[mode]}</p>
        </div>

        <form onSubmit={submit} className="verdant-auth-form">

          <label>
            Email Address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              disabled={mode === "verify" || mode === "reset"}
            />
          </label>

          {mode === "login" && (
            <>
              <label>
                Password
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </label>

              <div className="auth-extra-link">
                <button type="button" onClick={() => changeMode("forgot")}>
                  Forgot password?
                </button>
              </div>
            </>
          )}

          {mode === "register" && (
            <>
              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>

              <label>
                Confirm Password
                <input
                  type="password"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  required
                />
              </label>
            </>
          )}

          {(mode === "verify" || mode === "reset") && (
            <label>
              Six-Digit OTP
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                pattern="[0-9]{6}"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter OTP"
                required
              />
            </label>
          )}

          {mode === "reset" && (
            <label>
              New Password
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>
          )}

          {message && (
            <div className={`auth-feedback ${messageType}`}>
              {message}
            </div>
          )}

          <button
            type="submit"
            className="auth-submit-button"
            disabled={busy}
          >
            {busy
              ? "Please wait..."
              : mode === "login"
                ? "Sign In →"
                : mode === "register"
                  ? "Create Account →"
                  : mode === "verify"
                    ? "Verify Email →"
                    : mode === "forgot"
                      ? "Send Reset OTP →"
                      : "Reset Password →"}
          </button>

        </form>

        {mode === "verify" && (
          <div className="auth-bottom-actions">
            <button type="button" onClick={resendOTP} disabled={busy}>
              Resend OTP
            </button>
            <button type="button" onClick={() => changeMode("login")}>
              Back to Login
            </button>
          </div>
        )}

        {mode === "reset" && (
          <div className="auth-bottom-actions">
            <button type="button" onClick={resendOTP} disabled={busy}>
              Resend OTP
            </button>
            <button type="button" onClick={() => changeMode("login")}>
              Back to Login
            </button>
          </div>
        )}

        {mode === "forgot" && (
          <div className="auth-bottom-actions">
            <button type="button" onClick={() => changeMode("login")}>
              ← Back to Login
            </button>
          </div>
        )}

        {(mode === "login" || mode === "register") && (
          <div className="auth-switch">
            {mode === "login"
              ? "New to VERDANT?"
              : "Already have an account?"}

            <button
              type="button"
              onClick={() => changeMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Create Account" : "Sign In"}
            </button>
          </div>
        )}

        <div className="auth-footer">
          <Link to="/">← Back to Store</Link>
          <span>Thoughtfully grown. Beautifully lived.</span>
        </div>

      </section>
    </main>
  );
}
