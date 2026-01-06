import { useState, useRef, useEffect } from "react";
import { Bell, Check, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Mock Notifications
const initialNotifs = [
    { id: 1, title: "Nuevo Cliente", msg: "Juan Perez se ha registrado en Zona Norte.", time: "Hace 5 min", type: "info", read: false },
    { id: 2, title: "Pago Recibido", msg: "$150.000 de Pedro Almodovar.", time: "Hace 12 min", type: "success", read: false },
    { id: 3, title: "Alerta de Seguridad", msg: "Intento de login fallido Admin.", time: "Hace 1h", type: "error", read: true },
];

const NotificationCenter = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [notifs, setNotifs] = useState(initialNotifs);
    const ref = useRef<HTMLDivElement>(null);

    const unreadCount = notifs.filter(n => !n.read).length;

    useEffect(() => {
        const clickOut = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", clickOut);
        return () => document.removeEventListener("mousedown", clickOut);
    }, []);

    const markAllRead = () => setNotifs(prev => prev.map(n => ({ ...n, read: true })));
    const dismiss = (id: number) => setNotifs(prev => prev.filter(n => n.id !== id));

    return (
        <div style={{ position: "relative" }} ref={ref}>
            <button className="icon-btn" onClick={() => setIsOpen(!isOpen)} style={{ position: "relative" }}>
                <Bell size={20} />
                {unreadCount > 0 && (
                    <span
                        className="dot"
                        style={{ position: "absolute", top: 4, right: 4, width: 8, height: 8, background: "var(--accent-500)", border: "none" }}
                    />
                )}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        style={{
                            position: "absolute",
                            top: "120%",
                            right: 0,
                            width: "360px",
                            background: "var(--bg-surface)",
                            border: "1px solid var(--border-subtle)",
                            borderRadius: "16px",
                            boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
                            zIndex: 1000,
                            overflow: "hidden"
                        }}
                    >
                        <div className="row" style={{ padding: "16px", justifyContent: "space-between", borderBottom: "1px solid var(--border-subtle)" }}>
                            <h4 style={{ fontSize: "0.95rem", margin: 0 }}>Notificaciones</h4>
                            {unreadCount > 0 && (
                                <button className="link-btn" style={{ fontSize: "0.75rem" }} onClick={markAllRead}>
                                    Marcar todo leído
                                </button>
                            )}
                        </div>

                        <div style={{ maxHeight: "300px", overflowY: "auto" }}>
                            {notifs.length === 0 ? (
                                <div style={{ padding: "24px", textAlign: "center" }} className="muted-text">No hay notificaciones.</div>
                            ) : (
                                notifs.map(n => (
                                    <div
                                        key={n.id}
                                        style={{
                                            padding: "12px 16px",
                                            background: n.read ? "transparent" : "var(--primary-100)",
                                            borderBottom: "1px solid var(--border-subtle)",
                                            position: "relative"
                                        }}
                                    >
                                        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                                            <div>
                                                <p style={{ fontWeight: 600, fontSize: "0.85rem", marginBottom: 2 }}>{n.title}</p>
                                                <p className="text-secondary" style={{ fontSize: "0.8rem", lineHeight: 1.4 }}>{n.msg}</p>
                                                <span className="muted-text" style={{ fontSize: "0.7rem", marginTop: 4, display: "block" }}>{n.time}</span>
                                            </div>
                                            <button onClick={(e) => { e.stopPropagation(); dismiss(n.id); }} style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>
                                                <X size={14} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div style={{ padding: "8px", background: "var(--bg-body)", textAlign: "center", borderTop: "1px solid var(--border-subtle)" }}>
                            <button className="link-btn" style={{ fontSize: "0.8rem" }}>Ver Historial</button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default NotificationCenter;
