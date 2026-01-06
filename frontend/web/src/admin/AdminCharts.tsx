import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardOverview, RankingLender } from "./types";
import { formatCurrency, safeNumber } from "./utils";

type Props = {
  overview: DashboardOverview | null;
  ranking: RankingLender[];
  loading: boolean;
};

const COLORS = {
  line: "#3b82f6", // accent-500
  cobrado: "#059669", // success-text
  mora: "#dc2626", // danger-text
  pendiente: "#d97706", // warning-text
  gray: "#94a3b8",
};

const formatDateLabel = (value: string | undefined) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-CO", { month: "short", day: "numeric" }).format(date);
};

const extractDailySeries = (overview: DashboardOverview | null) => {
  if (!overview) return [] as Array<{ name: string; cobrado: number }>;
  const candidates = [overview.recaudoDiario, (overview as any).seriesRecaudo, overview.dailyCollections, overview.trendRecaudo];
  const series = candidates.find((c) => Array.isArray(c)) as any[] | undefined;
  if (!series) return [] as Array<{ name: string; cobrado: number }>;
  return series
    .map((point) => ({
      name: formatDateLabel(point.date ?? point.fecha),
      cobrado: safeNumber(point.cobrado ?? point.total),
    }))
    .filter((p) => p.name);
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-panel" style={{ padding: "12px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.2)" }}>
        <p style={{ fontWeight: 600, marginBottom: "4px", fontSize: "0.9rem" }}>{label}</p>
        <p style={{ color: payload[0].color, fontSize: "0.85rem" }}>
          {payload[0].name}: {formatCurrency(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
};

const AdminCharts = ({ overview, ranking, loading }: Props) => {
  const { pieData, mora, pendiente, dailySeries, rankingTop } = useMemo(() => {
    const moraVal = safeNumber(overview?.totalMora);
    const pendienteVal = safeNumber(overview?.saldoPendiente);
    const pieData = [
      { name: "Mora", value: moraVal },
      { name: "Pendiente", value: Math.max(pendienteVal - moraVal, 0) },
    ];
    const dailySeries = extractDailySeries(overview);
    const rankingTop = [...ranking]
      .sort((a, b) => b.rankingScore - a.rankingScore)
      .slice(0, 5)
      .map((r) => ({ name: r.lenderId, cobrado: safeNumber(r.totalCobrado) }));
    return { pieData, mora: moraVal, pendiente: pendienteVal, dailySeries, rankingTop };
  }, [overview, ranking]);

  return (
    <div className="stack">
      {/* Main Trend Chart */}
      <div className="card chart-card">
        <div className="card-header" style={{ marginBottom: "16px" }}>
          <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Recaudo Diario</h3>
          {loading && <span className="chip chip-muted">Cargando...</span>}
        </div>
        {loading ? (
          <div className="skeleton-line" style={{ height: 260, width: "100%", borderRadius: 12, background: "rgba(0,0,0,0.05)" }} />
        ) : dailySeries.length === 0 ? (
          <div className="empty">Sin datos de recaudo diario</div>
        ) : (
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <AreaChart data={dailySeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCobrado" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.line} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={COLORS.line} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.1)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} dy={10} />
                <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 12, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="cobrado" name="Cobrado" stroke={COLORS.line} fillOpacity={1} fill="url(#colorCobrado)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="two-grid">
        <div className="card chart-card">
          <div className="card-header" style={{ marginBottom: "16px" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Estado de Cartera</h3>
          </div>
          {loading ? (
            <div className="skeleton-line" style={{ height: 260, width: "100%", borderRadius: 12, background: "rgba(0,0,0,0.05)" }} />
          ) : mora === 0 && pendiente === 0 ? (
            <div className="empty">Sin actividad</div>
          ) : (
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    dataKey="value"
                    data={pieData}
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.name === "Mora" ? COLORS.mora : COLORS.pendiente} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card chart-card">
          <div className="card-header" style={{ marginBottom: "16px" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Top Cobradores</h3>
          </div>
          {loading ? (
            <div className="skeleton-line" style={{ height: 260, width: "100%", borderRadius: 12, background: "rgba(0,0,0,0.05)" }} />
          ) : rankingTop.length === 0 ? (
            <div className="empty">Sin ranking disponible</div>
          ) : (
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={rankingTop} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.1)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} dy={10} interval={0} />
                  <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'transparent' }} content={<CustomTooltip />} />
                  <Bar dataKey="cobrado" name="Total cobrado" fill={COLORS.cobrado} radius={[6, 6, 6, 6]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminCharts;
