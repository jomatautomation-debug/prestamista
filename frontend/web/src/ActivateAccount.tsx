import { FormEvent, useMemo, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "./authClient";
import { useAuthStore } from "./useAuthStore";

const strongPassword = (value: string) => {
  const longEnough = value.length >= 10;
  const upper = /[A-Z]/.test(value);
  const lower = /[a-z]/.test(value);
  const number = /\d/.test(value);
  const special = /[^A-Za-z0-9]/.test(value);
  return longEnough && upper && lower && number && special;
};

function ActivateAccount() {
  const [params] = useSearchParams();
  const token = useMemo(() => params.get("token") || "", [params]);
  const [pwd, setPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) {
      setErr("Token de activación inválido");
      return;
    }
    if (pwd !== confirm) {
      setErr("Las contraseñas no coinciden");
      return;
    }
    if (!strongPassword(pwd)) {
      setErr("Usa 10+ caracteres con mayúsculas, minúsculas, número y símbolo");
      return;
    }
    setErr(null);
    setLoading(true);
    try {
      await authApi.activate(token, pwd);
      navigate("/login", { replace: true });
    } catch (e: any) {
      setErr(e?.response?.data?.message ?? "No se pudo activar la cuenta");
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated && user) {
    const target = user.role === "admin" ? "/admin/dashboard" : "/lender/home";
    return <Navigate to={target} replace />;
  }

  return (
    <div className="app-shell">
      <div className="card">
        <h1>Activar cuenta</h1>
        <form onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="password">Nueva contraseña</label>
            <input
              id="password"
              type="password"
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              placeholder="12+ caracteres seguros"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="confirm">Confirmar contraseña</label>
            <input
              id="confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repite la contraseña"
              required
            />
          </div>
          {err && <p className="error">{err}</p>}
          <button type="submit" disabled={loading}>
            {loading ? "Guardando..." : "Activar"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ActivateAccount;
