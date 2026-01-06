import { useState } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { DollarSign, TrendingUp, Calendar } from "lucide-react";

const mockData = Array.from({ length: 12 }, (_, i) => ({
    month: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"][i],
    proyeccion: 15000000 + (Math.random() * 5000000) + (i * 1000000), // Increasing trend
    real: i < 6 ? 14000000 + (Math.random() * 4000000) + (i * 900000) : null
}));

const FinancialProjectionWidget = () => {
    const [period, setPeriod] = useState("year");

    // Calculate generic growth
    const growth = "+12.5%";

    return (
        <div className="card" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 20 }}>
                <div>
                    <h3 className="section-title">Proyección Financiera</h3>
                    <p className="text-secondary" style={{ fontSize: "0.85rem" }}>Estimación de recaudo anual vs real.</p>
                </div>
                <div className="glass-panel row" style={{ padding: "4px", borderRadius: 8 }}>
                    <button className={`chip ${period === "q" ? "chip-info" : "chip-muted"}`} onClick={() => setPeriod("q")} style={{ cursor: "pointer" }}>Trimestre</button>
                    <button className={`chip ${period === "year" ? "chip-info" : "chip-muted"}`} onClick={() => setPeriod("year")} style={{ cursor: "pointer" }}>Año</button>
                </div>
            </div>

            <div className="row" style={{ gap: 24, marginBottom: 24 }}>
                <div>
                    <span className="muted-text" style={{ fontSize: "0.8rem" }}>Proyección Anual</span>
                    <h4 style={{ fontSize: "1.5rem", fontWeight: 700 }}>$240M</h4>
                </div>
                <div>
                    <span className="muted-text" style={{ fontSize: "0.8rem" }}>Crecimiento Est.</span>
                    <h4 style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--success-text)" }} className="row">
                        <TrendingUp size={18} style={{ marginRight: 4 }} />
                        {growth}
                    </h4>
                </div>
            </div>

            <div style={{ flex: 1, minHeight: "200px" }}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={mockData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="gradProj" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="var(--accent-500)" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="var(--accent-500)" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="gradReal" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="var(--success-500)" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="var(--success-500)" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--text-muted)" }} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--text-muted)" }} tickFormatter={val => `$${val / 1000000}M`} />
                        <Tooltip
                            contentStyle={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", borderRadius: 8 }}
                            itemStyle={{ color: "var(--text-main)" }}
                            formatter={(val: number) => [`$${(val / 1000000).toFixed(1)}M`, "Recaudo"]}
                        />
                        <Area type="monotone" dataKey="proyeccion" stroke="var(--accent-500)" strokeDasharray="5 5" fill="url(#gradProj)" name="Proyección" strokeWidth={2} />
                        <Area type="monotone" dataKey="real" stroke="var(--success-500)" fill="url(#gradReal)" name="Real" strokeWidth={3} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default FinancialProjectionWidget;
