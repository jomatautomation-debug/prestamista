import { Filter, Calendar, MapPin, X } from "lucide-react";

interface Option {
    label: string;
    value: string;
}

interface SmartFiltersProps {
    filters: { key: string; label: string; type: "select" | "date"; options?: Option[] }[];
    activeFilters: Record<string, string>;
    onFilterChange: (key: string, value: string) => void;
    onClear: () => void;
}

const SmartFilters = ({ filters, activeFilters, onFilterChange, onClear }: SmartFiltersProps) => {
    const activeCount = Object.values(activeFilters).filter(Boolean).length;

    return (
        <div className="row" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <div className="row text-secondary" style={{ fontSize: "0.9rem", marginRight: 4 }}>
                <Filter size={16} style={{ marginRight: 6 }} />
                <span>Filtros</span>
                {activeCount > 0 && <span className="chip chip-info" style={{ marginLeft: 6, height: 20, padding: "0 6px", fontSize: "0.75rem" }}>{activeCount}</span>}
            </div>

            {filters.map((f) => (
                <div key={f.key} style={{ position: "relative" }}>
                    {f.type === "select" && (
                        <select
                            value={activeFilters[f.key] || ""}
                            onChange={(e) => onFilterChange(f.key, e.target.value)}
                            style={{
                                padding: "6px 12px",
                                paddingRight: "24px",
                                borderRadius: "8px",
                                border: activeFilters[f.key] ? "1px solid var(--accent-500)" : "1px solid var(--border-subtle)",
                                background: activeFilters[f.key] ? "var(--bg-surface)" : "var(--bg-body)",
                                color: activeFilters[f.key] ? "var(--accent-600)" : "var(--text-secondary)",
                                fontSize: "0.85rem",
                                cursor: "pointer",
                                outline: "none"
                            }}
                        >
                            <option value="">{f.label}</option>
                            {f.options?.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                    )}
                </div>
            ))}

            {activeCount > 0 && (
                <button onClick={onClear} className="link-btn" style={{ fontSize: "0.8rem", color: "var(--text-danger)" }}>
                    <X size={14} style={{ marginRight: 4 }} /> Limpiar
                </button>
            )}
        </div>
    );
};

export default SmartFilters;
