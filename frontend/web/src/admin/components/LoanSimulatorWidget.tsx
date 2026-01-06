import { useState, useEffect } from "react";
import { Calculator, DollarSign, Calendar, Percent, RefreshCw } from "lucide-react";

const LoanSimulatorWidget = () => {
    const [amount, setAmount] = useState<number>(1000000);
    const [interest, setInterest] = useState<number>(20); // Monthly %
    const [term, setTerm] = useState<number>(30); // Days
    const [frequency, setFrequency] = useState<"diario" | "semanal" | "quincenal">("diario");

    const [result, setResult] = useState<{ total: number; profit: number; installment: number } | null>(null);

    useEffect(() => {
        // Simple Interest Calculation: Total = P * (1 + r)
        // In this informal lending context ('gota a gota' style is usually fixed interest on total)
        // But let's use a standard simple interest for the term.

        // Logic: 20% interest usually means 20% over the loan duration in this context, or monthly.
        // Let's assume the entered Interest is the TOTAL percentage profit expected.

        const profit = amount * (interest / 100);
        const total = amount + profit;

        let installments = 1;
        if (frequency === "diario") installments = term;
        if (frequency === "semanal") installments = Math.ceil(term / 7);
        if (frequency === "quincenal") installments = Math.ceil(term / 15);

        setResult({
            total,
            profit,
            installment: total / installments
        });
    }, [amount, interest, term, frequency]);

    const formatCurrency = (val: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val);

    return (
        <div className="card">
            <div className="row" style={{ marginBottom: 16 }}>
                <div style={{ padding: 8, borderRadius: 8, background: "var(--accent-100)", color: "var(--accent-600)" }}>
                    <Calculator size={20} />
                </div>
                <div>
                    <h3 className="section-title" style={{ marginBottom: 0 }}>Simulador</h3>
                    <p className="text-secondary" style={{ fontSize: "0.8rem" }}>Calculadora rápida de créditos.</p>
                </div>
            </div>

            <div className="stack" style={{ gap: 16 }}>
                <div>
                    <label className="muted-text" style={{ fontSize: "0.75rem" }}>Monto a Prestar</label>
                    <div className="input-group row" style={{ padding: "8px 12px", background: "var(--bg-body)", borderRadius: 8, border: "1px solid var(--border-subtle)" }}>
                        <DollarSign size={14} className="text-muted" />
                        <input
                            type="number"
                            value={amount}
                            onChange={e => setAmount(Number(e.target.value))}
                            style={{ border: "none", background: "transparent", width: "100%", outline: "none", fontWeight: 600 }}
                        />
                    </div>
                </div>

                <div className="row" style={{ gap: 12 }}>
                    <div style={{ flex: 1 }}>
                        <label className="muted-text" style={{ fontSize: "0.75rem" }}>Interés (%)</label>
                        <div className="input-group row" style={{ padding: "8px 12px", background: "var(--bg-body)", borderRadius: 8, border: "1px solid var(--border-subtle)" }}>
                            <Percent size={14} className="text-muted" />
                            <input
                                type="number"
                                value={interest}
                                onChange={e => setInterest(Number(e.target.value))}
                                style={{ border: "none", background: "transparent", width: "100%", outline: "none" }}
                            />
                        </div>
                    </div>
                    <div style={{ flex: 1 }}>
                        <label className="muted-text" style={{ fontSize: "0.75rem" }}>Plazo (Días)</label>
                        <div className="input-group row" style={{ padding: "8px 12px", background: "var(--bg-body)", borderRadius: 8, border: "1px solid var(--border-subtle)" }}>
                            <Calendar size={14} className="text-muted" />
                            <input
                                type="number"
                                value={term}
                                onChange={e => setTerm(Number(e.target.value))}
                                style={{ border: "none", background: "transparent", width: "100%", outline: "none" }}
                            />
                        </div>
                    </div>
                </div>

                <div>
                    <label className="muted-text" style={{ fontSize: "0.75rem" }}>Frecuencia de Pago</label>
                    <div className="glass-panel row" style={{ padding: 4, borderRadius: 8, marginTop: 4 }}>
                        {["diario", "semanal", "quincenal"].map((freq) => (
                            <button
                                key={freq}
                                onClick={() => setFrequency(freq as any)}
                                style={{
                                    flex: 1,
                                    padding: "6px",
                                    borderRadius: 6,
                                    border: "none",
                                    background: frequency === freq ? "var(--bg-surface)" : "transparent",
                                    color: frequency === freq ? "var(--accent-600)" : "var(--text-muted)",
                                    fontWeight: frequency === freq ? 600 : 400,
                                    fontSize: "0.75rem",
                                    cursor: "pointer",
                                    boxShadow: frequency === freq ? "var(--shadow-sm)" : "none",
                                    textTransform: "capitalize"
                                }}
                            >
                                {freq}
                            </button>
                        ))}
                    </div>
                </div>

                {result && (
                    <div style={{ marginTop: 8, padding: 16, borderRadius: 12, background: "var(--bg-body)", border: "1px solid var(--border-subtle)" }}>
                        <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                            <span className="text-secondary" style={{ fontSize: "0.85rem" }}>Cuota {frequency}:</span>
                            <strong style={{ fontSize: "1.1rem", color: "var(--text-main)" }}>{formatCurrency(result.installment)}</strong>
                        </div>
                        <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                            <span className="text-secondary" style={{ fontSize: "0.85rem" }}>Ganancia:</span>
                            <span style={{ color: "var(--success-text)", fontWeight: 600 }}>+ {formatCurrency(result.profit)}</span>
                        </div>
                        <div style={{ height: 1, background: "var(--border-subtle)", margin: "8px 0" }} />
                        <div className="row" style={{ justifyContent: "space-between" }}>
                            <span className="text-secondary" style={{ fontSize: "0.85rem" }}>Total a Recibir:</span>
                            <strong style={{ color: "var(--accent-600)" }}>{formatCurrency(result.total)}</strong>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LoanSimulatorWidget;
