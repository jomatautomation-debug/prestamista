import { useCallback, useEffect, useMemo, useState } from "react";
import { authApi } from "../authClient";
import AdminCharts from "./AdminCharts";
import AdminKPICards from "./AdminKPICards";
import AdminRanking from "./AdminRanking";
import AdminAlertsPanel from "./AdminAlertsPanel";
import { DashboardOverview, RankingLender } from "./types";
import { motion } from "framer-motion";
import { RefreshCw, AlertTriangle } from "lucide-react";
import FinancialProjectionWidget from "./components/FinancialProjectionWidget";
import LoanSimulatorWidget from "./components/LoanSimulatorWidget";
import OnboardingTour from "./components/OnboardingTour";
import AuditLogWidget from "./components/AuditLogWidget";

const friendlyError = (raw?: string) => {
  if (!raw) return "No se pudo cargar el dashboard. Intenta nuevamente.";
  const normalized = raw.toLowerCase();
  if (normalized.includes("network") || normalized.includes("timeout")) return "No hay conexión con el servidor.";
  if (normalized.includes("internal") || normalized.includes("server")) return "Tenemos un problema momentáneo. Intenta en segundos.";
  return raw;
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

const AdminDashboard = () => {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [ranking, setRanking] = useState<RankingLender[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const client = authApi.getClient();
      const [overviewRes, rankingRes] = await Promise.all([
        client.get<DashboardOverview>("/dashboard/overview"),
        client.get<RankingLender[]>("/dashboard/ranking/lenders"),
      ]);
      const sortedRanking = [...(rankingRes.data ?? [])].sort((a, b) => b.rankingScore - a.rankingScore);
      setOverview(overviewRes.data);
      setRanking(sortedRanking);
    } catch (e: any) {
      setError(friendlyError(e?.response?.data?.message ?? e?.message));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const contentReady = overview && !loading;
  const hasData = useMemo(() => {
    if (!overview) return false;
    const totalsPresent = Number(overview.totalPrestado ?? 0) > 0 || Number(overview.totalCobrado ?? 0) > 0;
    return totalsPresent || ranking.length > 0;
  }, [overview, ranking.length]);

  return (
    <motion.div
      className="stack"
      variants={container}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={item} className="card hero-card">
        <div style={{ flex: 1, zIndex: 2 }}>
          <p className="header-overline">Bienvenido Admin</p>
          <h2 className="header-title" style={{ fontSize: "1.75rem", marginBottom: "8px" }}>Salud del Negocio</h2>
          <p className="text-secondary" style={{ maxWidth: "600px" }}>
            Resumen en tiempo real de los KPIs financieros y operativos. Controla el desempeño de tu red de prestamistas.
          </p>
        </div>
        <div className="stack" style={{ alignItems: "flex-end", gap: "12px", zIndex: 2 }}>
          <div className="row" style={{ gap: "8px" }}>
            <span className="chip chip-info">En Vivo</span>
            <span className="chip chip-muted">Hoy</span>
          </div>
          <button className="outline" onClick={loadData} disabled={loading} style={{ fontSize: "0.85rem", padding: "8px 14px" }}>
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            {loading ? "Actualizando..." : "Actualizar Datos"}
          </button>
        </div>
      </motion.div>

      {error && (
        <motion.div variants={item} className="alert error row">
          <AlertTriangle size={20} />
          <span style={{ flex: 1 }}>{error}</span>
          <button onClick={loadData} className="outline" style={{ borderColor: "currentColor", color: "currentColor" }}>Reintentar</button>
        </motion.div>
      )}

      <motion.section variants={item} className="stack">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
          <h3 className="section-title" style={{ fontSize: "1.25rem", fontWeight: 700 }}>Métricas Clave</h3>
          {!loading && overview && <span className="muted-text" style={{ fontSize: "0.8rem" }}>Última sync: {new Date().toLocaleTimeString()}</span>}
        </div>
        <AdminKPICards overview={overview} loading={loading} />
      </motion.section>



      <div className="two-grid">
        <motion.div variants={item} className="stack">
          <h3 className="section-title" style={{ fontSize: "1.25rem", fontWeight: 700 }}>Actividad & Seguridad</h3>
          <div style={{ marginBottom: 24 }}>
            <AuditLogWidget />
          </div>
          <AdminAlertsPanel ranking={ranking} loading={loading} />
          <AdminCharts overview={overview} ranking={ranking} loading={loading} />
        </motion.div>

        <motion.div variants={item} className="stack">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
            <h3 className="section-title" style={{ fontSize: "1.25rem", fontWeight: 700 }}>Ranking de Prestamistas</h3>
            <span className="chip chip-muted" style={{ fontSize: "0.7rem" }}>Top Recaudo</span>
          </div>
          <AdminRanking ranking={ranking} loading={loading || !contentReady} />

          <div style={{ marginTop: "24px" }}>
            <FinancialProjectionWidget />
          </div>

          <div style={{ marginTop: "24px" }}>
            <LoanSimulatorWidget />
          </div>
        </motion.div>
      </div>

      {!loading && !error && !hasData && (
        <div className="empty">
          <p>Aún no hay suficiente actividad registrada para mostrar métricas detalladas.</p>
        </div>
      )}

      {/* Onboarding Tour for new users */}
      <OnboardingTour />
    </motion.div>
  );
};

export default AdminDashboard;
