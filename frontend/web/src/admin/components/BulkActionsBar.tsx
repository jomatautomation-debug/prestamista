import { motion } from "framer-motion";
import { Trash2, ShieldOff, CheckSquare, X } from "lucide-react";

interface Props {
    count: number;
    onClear: () => void;
    onAction: (action: string) => void;
}

const BulkActionsBar = ({ count, onClear, onAction }: Props) => {
    return (
        <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            style={{
                position: "fixed",
                bottom: 32,
                left: "50%",
                transform: "translateX(-50%)",
                background: "var(--bg-surface)",
                padding: "12px 24px",
                borderRadius: "100px",
                boxShadow: "0 10px 40px rgba(0,0,0,0.2), 0 0 0 1px var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                gap: 24,
                zIndex: 1000
            }}
        >
            <div className="row" style={{ gap: 12, paddingRight: 24, borderRight: "1px solid var(--border-subtle)" }}>
                <div style={{ background: "var(--primary-600)", color: "white", padding: "2px 8px", borderRadius: 4, fontSize: "0.8rem", fontWeight: 700 }}>
                    {count}
                </div>
                <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>Seleccionados</span>
            </div>

            <div className="row" style={{ gap: 8 }}>
                <button className="icon-btn" onClick={() => onAction("block")} title="Bloquear Usuarios">
                    <ShieldOff size={18} className="text-warn" />
                </button>
                <button className="icon-btn" onClick={() => onAction("delete")} title="Eliminar Usuarios">
                    <Trash2 size={18} className="text-danger" />
                </button>
            </div>

            <button onClick={onClear} className="link-btn" style={{ marginLeft: 12 }}>
                <X size={18} />
            </button>
        </motion.div>
    );
};

export default BulkActionsBar;
