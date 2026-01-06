import { Shield, User, Settings, Lock, FileText, AlertTriangle, CheckCircle, Clock } from "lucide-react";

type AuditEvent = {
    id: string;
    user: string;
    action: string;
    target: string;
    timestamp: string;
    status: "success" | "warning" | "error";
    details?: string;
};

// Mock Data
const mockEvents: AuditEvent[] = [
    { id: "1", user: "Admin", action: "Login", target: "System", timestamp: new Date().toISOString(), status: "success", details: "IP: 192.168.1.10" },
    { id: "2", user: "Admin", action: "Update", target: "Lender: Juan P.", timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(), status: "success", details: "Changed Zone to Norte" },
    { id: "3", user: "System", action: "Auto-Block", target: "Client: 1092...", timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), status: "warning", details: "Overdue > 60 days" },
    { id: "4", user: "Admin", action: "Delete", target: "Report_Jan.pdf", timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(), status: "error", details: "File not found" },
    { id: "5", user: "Lender_01", action: "Sync", target: "Mobile App", timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(), status: "success" },
];

const AuditLogWidget = () => {
    return (
        <div className="card" style={{ height: "100%", maxHeight: "400px", display: "flex", flexDirection: "column" }}>
            <div className="card-header row" style={{ justifyContent: "space-between", marginBottom: 16 }}>
                <div className="row" style={{ gap: 8 }}>
                    <div style={{ padding: 6, borderRadius: 6, background: "var(--accent-100)", color: "var(--accent-600)" }}>
                        <Shield size={18} />
                    </div>
                    <h3 className="section-title" style={{ marginBottom: 0 }}>Registro de Auditoría</h3>
                </div>
                <span className="text-secondary" style={{ fontSize: "0.75rem" }}>Últimas 24h</span>
            </div>

            <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto", paddingRight: 4 }}>
                <div className="stack" style={{ gap: 12 }}>
                    {mockEvents.map((evt) => (
                        <div key={evt.id} className="row" style={{ alignItems: "flex-start", gap: 12, paddingBottom: 12, borderBottom: "1px solid var(--border-subtle)" }}>
                            <div style={{ marginTop: 2 }}>
                                {evt.action === "Login" && <Lock size={14} className="text-success" />}
                                {evt.action === "Update" && <Settings size={14} className="text-info" />}
                                {evt.action === "Delete" && <AlertTriangle size={14} className="text-danger" />}
                                {evt.action === "Sync" && <CheckCircle size={14} className="text-muted" />}
                                {evt.action === "Auto-Block" && <Shield size={14} className="text-warning" />}
                            </div>
                            <div style={{ flex: 1 }}>
                                <div className="row" style={{ justifyContent: "space-between" }}>
                                    <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-main)" }}>{evt.action} <span style={{ fontWeight: 400, color: "var(--text-secondary)" }}>on</span> {evt.target}</span>
                                    <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{new Date(evt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: 2 }}>
                                    {evt.user} • {evt.details || "Success"}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div style={{ paddingTop: 12, borderTop: "1px solid var(--border-subtle)", textAlign: "center" }}>
                <button className="link-btn" style={{ fontSize: "0.8rem" }}>Ver Historial Completo</button>
            </div>
        </div>
    );
};

export default AuditLogWidget;
