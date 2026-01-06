import { DashboardOverview } from "./types";
import { formatCurrency, safeNumber } from "./utils";
import { DollarSign, TrendingUp, AlertCircle, Users } from "lucide-react";

type Props = {
  overview: DashboardOverview | null;
  loading: boolean;
};

const KPICard = ({ title, value, icon: Icon, colorClass, loading, subtext }: any) => (
  <div className="card kpi-card" style={{ position: "relative", padding: "24px" }}>
    {loading ? (
      <div className="stack" style={{ gap: "12px" }}>
        <div className="skeleton-line" style={{ width: "40%", height: 16, background: "rgba(0,0,0,0.05)", borderRadius: 4 }} />
        <div className="skeleton-line" style={{ width: "70%", height: "32px", background: "rgba(0,0,0,0.05)", borderRadius: 4 }} />
      </div>
    ) : (
      <>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: "8px" }}>
          <p className="text-secondary" style={{ fontSize: "0.9rem", fontWeight: 600 }}>{title}</p>
          <div className={`icon-box ${colorClass}`} style={{ padding: 8, borderRadius: 8, background: "var(--primary-100)" }}>
            <Icon size={20} className={colorClass} style={{ color: "var(--accent-600)" }} />
          </div>
        </div>
        <div>
          <h3 className="kpi-value" style={{ fontSize: "2rem", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--text-main)" }}>{value}</h3>
          {subtext && <p className="muted-text" style={{ fontSize: "0.8rem", marginTop: 4 }}>{subtext}</p>}
        </div>
      </>
    )}
  </div>
);

const AdminKPICards = ({ overview, loading }: Props) => {
  const prestado = safeNumber(overview?.totalPrestado);
  const cobrado = safeNumber(overview?.totalCobrado);
  const pendiente = safeNumber(overview?.saldoPendiente);

  // Calculate a simplified "collection rate" if possible, or just mock trend
  const rate = prestado > 0 ? Math.round((cobrado / prestado) * 100) : 0;

  return (
    <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "20px" }}>
      <KPICard
        title="Total Prestado"
        value={formatCurrency(prestado)}
        icon={DollarSign}
        colorClass="text-accent"
        loading={loading}
        subtext="Capital colocado histórico"
      />
      <KPICard
        title="Total Recaudado"
        value={formatCurrency(cobrado)}
        icon={TrendingUp}
        colorClass="text-success"
        loading={loading}
        subtext={`${rate}% de recuperación global`}
      />
      <KPICard
        title="Cartera Pendiente"
        value={formatCurrency(pendiente)}
        icon={AlertCircle}
        colorClass="text-warning"
        loading={loading}
        subtext="Saldo actual por cobrar"
      />
      <KPICard
        title="Clientes Activos"
        value={overview?.totalClientes ?? 0}
        icon={Users}
        colorClass="text-primary"
        loading={loading}
        subtext="Total registrados"
      />
    </div>
  );
};

export default AdminKPICards;
