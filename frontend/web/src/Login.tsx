import { FormEvent, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuthStore } from "./useAuthStore";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const { login } = useAuthStore();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      navigate("/admin/dashboard", { replace: true });
    } catch (err: any) {
      setError("Credenciales inválidas");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "var(--bg-body)" }}>
      {/* Background Decor */}
      <div
        style={{
          position: "absolute",
          top: 0, left: 0, right: 0, bottom: 0,
          background: "radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.15), transparent 70%)",
          pointerEvents: "none",
          zIndex: 0
        }}
      />

      <div className="card glass-panel" style={{ width: "100%", maxWidth: "420px", padding: "48px 40px", position: "relative", zIndex: 1, border: "1px solid var(--border-subtle)", boxShadow: "var(--shadow-lg)" }}>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div
            style={{
              width: "72px",
              height: "72px",
              background: "linear-gradient(135deg, var(--accent-600), var(--accent-500))",
              borderRadius: "20px",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 24px",
              color: "white",
              fontSize: "28px",
              fontWeight: "800",
              boxShadow: "0 12px 30px rgba(59, 130, 246, 0.4)",
            }}
          >
            PF
          </div>
          <h1 style={{ fontSize: "28px", color: "var(--text-main)", marginBottom: "12px", fontWeight: 700 }}>Bienvenido</h1>
          <p className="text-secondary" style={{ fontSize: "1rem" }}>Ingresa a tu cuenta de administrador</p>
        </div>

        <form onSubmit={handleLogin} className="stack" style={{ gap: "24px" }}>
          <div className="stack" style={{ gap: "8px" }}>
            <label htmlFor="email" style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--text-main)" }}>Correo electrónico</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@empresa.com"
              required
              autoFocus
              style={{ background: "var(--bg-body)", borderColor: "var(--border-subtle)" }}
            />
          </div>
          <div className="stack" style={{ gap: "8px" }}>
            <label htmlFor="password" style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--text-main)" }}>Contraseña</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{ background: "var(--bg-body)", borderColor: "var(--border-subtle)" }}
            />
          </div>

          {error && (
            <div className="alert error row" style={{ padding: "12px", fontSize: "0.9rem", justifyContent: "center" }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="primary"
            disabled={loading}
            style={{
              marginTop: "16px",
              height: "48px",
              fontSize: "1rem",
              letterSpacing: "0.02em"
            }}
          >
            {loading ? "Iniciando sesión..." : "Ingresar al sistema"}
          </button>
        </form>

        <p className="text-secondary" style={{ textAlign: "center", fontSize: "0.85rem", marginTop: "32px", opacity: 0.8 }}>
          &copy; 2026 PrestaManager
        </p>
      </div>
    </div>
  );
};

export default Login;
