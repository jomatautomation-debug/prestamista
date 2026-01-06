import { motion } from "framer-motion";
import { AlertCircle, Home, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const NotFoundPage = () => {
    return (
        <div style={{ height: "100vh", width: "100vw", display: "grid", placeItems: "center", background: "var(--bg-body)", color: "var(--text-main)" }}>
            <div className="stack" style={{ alignItems: "center", textAlign: "center", maxWidth: "400px", padding: "20px" }}>
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    style={{
                        width: 120, height: 120,
                        borderRadius: "50%",
                        background: "var(--bg-surface)",
                        border: "1px solid var(--border-subtle)",
                        display: "grid", placeItems: "center",
                        marginBottom: "24px",
                        boxShadow: "0 0 40px rgba(0,0,0,0.1)"
                    }}
                >
                    <AlertCircle size={48} className="text-accent" />
                </motion.div>

                <h1 style={{ fontSize: "4rem", fontWeight: 700, lineHeight: 1, marginBottom: "8px", background: "linear-gradient(to right, var(--text-main), var(--text-muted))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>404</h1>
                <h2 style={{ fontSize: "1.5rem", marginBottom: "16px" }}>Página no encontrada</h2>
                <p className="text-secondary" style={{ marginBottom: "32px" }}>
                    La ruta que intentas acceder no existe o no tienes permisos para verla.
                </p>

                <div className="row" style={{ gap: "12px" }}>
                    <Link to="/admin">
                        <button className="primary">
                            <Home size={18} />
                            <span>Ir al Inicio</span>
                        </button>
                    </Link>
                    <button className="outline" onClick={() => window.history.back()}>
                        <ArrowLeft size={18} />
                        <span>Volver</span>
                    </button>
                </div>
            </div>

            {/* Decorative */}
            <div style={{ position: "absolute", bottom: 40, opacity: 0.3, fontSize: "0.8rem" }} className="muted-text">
                ADMIN PANEL v2.0
            </div>
        </div>
    );
};

export default NotFoundPage;
