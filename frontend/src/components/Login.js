import React, { useEffect, useState } from "react";
import { Link, useNavigate, Navigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import StatusFlag from "./StatusFlag";
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useUI } from "../context/UIContext";
import { BrandMark } from "./BrandMark";
import LangToggle from "./LangToggle";
import ThemeToggle from "./ThemeToggle";

export default function Login() {
  const { user, login, loading } = useAuth();
  const { lang } = useUI();
  const en = lang === "en";
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Anclora Identity is an additional way in for accounts that were invited AND explicitly linked it from their
  // profile. The API decides whether it is offered (404 when switched off), so enabling/disabling needs no rebuild.
  const [identityOffered, setIdentityOffered] = useState(false);
  const [params] = useSearchParams();
  const identityCode = params.get("identity");
  const backend_url = process.env.REACT_APP_BACKEND_URL || "";

  useEffect(() => {
    let cancelled = false;
    api.get("/auth/anclora-identity/status").then(() => { if (!cancelled) setIdentityOffered(true); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const identityMessage = identityCode ? ({
    not_linked: en
      ? "This Anclora Identity session has no CleanSheet access. If you already linked another account, use \"Switch Anclora Identity account\" below; otherwise request access."
      : "Esta sesión de Anclora Identity no tiene acceso a CleanSheet. Si ya vinculaste otra cuenta, pulsa «Cambiar cuenta de Anclora Identity»; si no, solicita acceso.",
    access_denied: en ? "Access is not active for this account." : "El acceso no está activo para esta cuenta.",
    email_unverified: en ? "Your Anclora Identity e-mail is not verified." : "El correo de tu Anclora Identity no está verificado.",
    session_changed: en ? "Your session changed while linking. Please try again." : "Tu sesión cambió durante la vinculación. Inténtalo de nuevo.",
  }[identityCode] || (en ? "Anclora Identity sign-in could not be completed." : "No se pudo completar el acceso con Anclora Identity.")) : "";

  // If already authenticated, redirect to workspace
  if (!loading && user) {
    return <Navigate to="/app" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(email.trim().toLowerCase(), password);
      navigate("/app");
    } catch (err) {
      // Keep credential failures generic, but distinguish them from an
      // unreachable API so local/deployed configuration errors are actionable.
      if (!err.response) {
        setError(
          en
            ? "Unable to connect to the CleanSheet API. Check that the backend is running."
            : "No se puede conectar con la API de CleanSheet. Comprueba que el backend esté activo."
        );
      } else {
        setError(
          en
            ? "Invalid email or password. Please verify your credentials."
            : "Credenciales incorrectas. Comprueba tu correo y contraseña."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      {/* Top Controls */}
      <div className="auth-top">
        <Link to="/" className="auth-back">
          <ArrowLeft size={15} />
          <span>{en ? "Back to site" : "Volver al sitio"}</span>
        </Link>
        <div className="flex items-center gap-2">
          <LangToggle />
          <ThemeToggle />
        </div>
      </div>

      <div className="auth-glow auth-glow-one" />
      <div className="auth-glow auth-glow-two" />

      {/* Login Card */}
      <section className="auth-card">
        <div className="auth-card-header">
          <BrandMark className="auth-logo rounded-full" />
          <div className="auth-divider" />
          <p className="tracking-tight text-base font-bold">
            Anclora <span className="text-[#38BDF8]">CleanSheet</span>
          </p>
          <span className="text-xs text-slate-400 mt-1 block">
            {en ? "Workspace Access" : "Acceso al Workspace"}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {identityOffered && (
            <div className="auth-identity">
              <div className="ac-status-flag-anchor">
                <a
                  href={`${backend_url}/api/auth/anclora-identity/login${identityCode ? "?prompt=login" : ""}`}
                  data-testid="anclora-identity-login-link"
                  className="auth-identity-action"
                >
                  <ShieldCheck size={15} />
                  <span>{en ? "Continue with Anclora Identity" : "Continuar con Anclora Identity"}</span>
                </a>
                <a
                  href={`${backend_url}/api/auth/anclora-identity/login?prompt=login`}
                  data-testid="anclora-identity-switch-link"
                  className="text-xs text-slate-400 hover:text-[#38BDF8] underline text-center block mt-2"
                >
                  {en ? "Switch Anclora Identity account" : "Cambiar cuenta de Anclora Identity"}
                </a>
                <a
                  href="https://anclora-identity.anclora.com/password/recover?client_id=cleansheet"
                  data-testid="anclora-identity-recover-link"
                  className="text-xs text-slate-400 hover:text-[#38BDF8] underline text-center block mt-1"
                >
                  {en ? "Recover your Anclora Identity password" : "Recuperar contraseña de Anclora Identity"}
                </a>
                {identityMessage && (
                  <StatusFlag testId="identity-flag" title={en ? "Anclora Identity notice" : "Aviso de Anclora Identity"} message={identityMessage} />
                )}
              </div>
              <div className="auth-identity-divider">{en ? "Or with e-mail and password" : "O con correo y contraseña"}</div>
            </div>
          )}

          {/* Email */}
          <label htmlFor="login-email">{en ? "Work Email" : "Correo electrónico"}</label>
          <input
            id="login-email"
            data-testid="login-email-input"
            type="email"
            autoComplete="email"
            required
            aria-required="true"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            disabled={submitting}
          />

          {/* Password */}
          <div className="auth-label-row">
            <label htmlFor="login-password">{en ? "Password" : "Contraseña"}</label>
            <Link to="/forgot-password" className="auth-link-sm" data-testid="forgot-password-link">{en ? "Forgot it?" : "¿La olvidaste?"}</Link>
          </div>
          <div className="auth-password">
            <input
              id="login-password"
              data-testid="login-password-input"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              aria-required="true"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
            <button
              type="button"
              data-testid="login-password-toggle"
              aria-label={showPassword ? (en ? "Hide password" : "Ocultar contraseña") : (en ? "Show password" : "Mostrar contraseña")}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div role="alert" data-testid="login-error" className="auth-error">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            data-testid="login-submit-button"
            className={`auth-submit cursor-pointer${identityOffered ? " auth-submit-secondary" : ""}`}
            disabled={submitting || !email || !password}
          >
            {submitting ? (en ? "Signing in..." : "Iniciando sesión...") : (en ? "Sign in" : "Iniciar sesión")}
          </button>

          {/* SecureFlow central access request link */}
          <div className="auth-invite mt-3 flex items-center justify-between">
            <span className="text-slate-400">
              {en ? "No access yet?" : "¿Aún sin acceso?"}
            </span>
            <a
              href="https://secureflow.anclora.com/#access"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[#38BDF8] hover:underline"
              data-testid="request-access-link"
            >
              <span>{en ? "Request access" : "Solicitar acceso"}</span>
            </a>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-700/50 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck size={13} className="text-[#38BDF8]" />
            <span>{en ? "Secure Argon2 & JWT authentication" : "Autenticación segura con Argon2 y JWT"}</span>
          </div>
        </form>
      </section>
    </main>
  );
}
