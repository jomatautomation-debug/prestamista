import { useEffect, useState, useMemo } from "react";
import { User, CreditCard, Map, Settings, Search, Command, ArrowRight, CornerDownLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Modal from "./Modal";

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

const CommandPalette = ({ isOpen, onClose }: Props) => {
    const navigate = useNavigate();
    const [query, setQuery] = useState("");
    const [selectedIndex, setSelectedIndex] = useState(0);

    const actions = useMemo(() => [
        { id: "dash", label: "Ir al Dashboard", icon: <Command size={16} />, action: () => navigate("/admin") },
        { id: "lend", label: "Gestionar Prestamistas", icon: <User size={16} />, action: () => navigate("/admin/lenders") },
        { id: "client", label: "Base de Clientes", icon: <CreditCard size={16} />, action: () => navigate("/admin/clients") },
        { id: "map", label: "Mapa en Vivo", icon: <Map size={16} />, action: () => navigate("/admin/locations") },
        { id: "set", label: "Configuración", icon: <Settings size={16} />, action: () => navigate("/admin/settings") },
        { id: "new-lend", label: "Crear Nuevo Prestamista", icon: <ArrowRight size={16} />, action: () => { navigate("/admin/lenders"); /* Trigger modal logic ideally */ } },
    ], [navigate]);

    const filtered = useMemo(() =>
        actions.filter(a => a.label.toLowerCase().includes(query.toLowerCase())),
        [actions, query]);

    useEffect(() => {
        if (!isOpen) {
            setQuery("");
            setSelectedIndex(0);
        }
    }, [isOpen]);

    // Key navigation
    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelectedIndex(i => Math.min(i + 1, filtered.length - 1));
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelectedIndex(i => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
                e.preventDefault();
                if (filtered[selectedIndex]) {
                    filtered[selectedIndex].action();
                    onClose();
                }
            }
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [isOpen, filtered, selectedIndex, onClose]);

    if (!isOpen) return null;

    return (
        <div style={{
            position: "fixed", inset: 0, zIndex: 99999,
            background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
            display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: "15vh"
        }} onClick={onClose}>
            <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                transition={{ duration: 0.1 }}
                onClick={e => e.stopPropagation()}
                style={{
                    width: "600px", maxWidth: "90%", maxHeight: "50vh",
                    background: "var(--bg-surface)",
                    borderRadius: "16px",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
                    border: "1px solid var(--border-subtle)",
                    overflow: "hidden",
                    display: "flex", flexDirection: "column"
                }}
            >
                <div className="row" style={{ padding: "16px", borderBottom: "1px solid var(--border-subtle)" }}>
                    <Search size={20} className="text-secondary" />
                    <input
                        autoFocus
                        placeholder="Escribe un comando o busca..."
                        value={query}
                        onChange={e => { setQuery(e.target.value); setSelectedIndex(0); }}
                        style={{
                            flex: 1, border: "none", background: "transparent", outline: "none",
                            fontSize: "1.1rem", padding: "0 12px", color: "var(--text-main)"
                        }}
                    />
                    <div className="chip chip-muted" style={{ fontSize: "0.7rem", padding: "2px 6px" }}>ESC</div>
                </div>

                <div style={{ overflowY: "auto", padding: "8px" }}>
                    {filtered.length === 0 ? (
                        <div style={{ padding: "24px", textAlign: "center" }} className="muted-text">No hay resultados.</div>
                    ) : (
                        filtered.map((item, i) => (
                            <div
                                key={item.id}
                                onClick={() => { item.action(); onClose(); }}
                                onMouseEnter={() => setSelectedIndex(i)}
                                className="row"
                                style={{
                                    padding: "12px 16px",
                                    cursor: "pointer",
                                    borderRadius: "8px",
                                    justifyContent: "space-between",
                                    background: i === selectedIndex ? "var(--primary-100)" : "transparent",
                                    color: i === selectedIndex ? "var(--text-main)" : "var(--text-secondary)"
                                }}
                            >
                                <div className="row" style={{ gap: "12px" }}>
                                    {item.icon}
                                    <span style={{ fontWeight: i === selectedIndex ? 600 : 400 }}>{item.label}</span>
                                </div>
                                {i === selectedIndex && <CornerDownLeft size={14} className="text-muted" />}
                            </div>
                        ))
                    )}
                </div>
            </motion.div>
        </div>
    );
};

export default CommandPalette;
