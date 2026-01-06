import { motion } from "framer-motion";

const Spinner = ({ size = "md", color = "primary" }: { size?: "sm" | "md" | "lg"; color?: "primary" | "white" }) => {
    const dims = { sm: 16, md: 24, lg: 48 }[size];
    const border = { sm: 2, md: 3, lg: 4 }[size];
    const c = color === "white" ? "#fff" : "var(--accent-500)";

    return (
        <motion.div
            style={{
                width: dims,
                height: dims,
                borderRadius: "50%",
                border: `${border}px solid transparent`,
                borderTopColor: c,
                borderRightColor: c,
            }}
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
        />
    );
};

export const GlobalLoader = () => (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: "3px", zIndex: 9999, pointerEvents: "none" }}>
        <motion.div
            initial={{ width: 0, opacity: 1 }}
            animate={{ width: "70%", opacity: 1 }}
            transition={{ duration: 10, ease: "easeOut" }}
            style={{ height: "100%", background: "linear-gradient(90deg, var(--accent-500), var(--primary-400))", boxShadow: "0 2px 10px var(--accent-500)" }}
        />
    </div>
);

export const FullPageLoader = () => (
    <div style={{ position: "fixed", inset: 0, background: "var(--bg-body)", display: "grid", placeItems: "center", zIndex: 9999 }}>
        <div className="stack" style={{ alignItems: "center" }}>
            <Spinner size="lg" />
            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="muted-text"
                style={{ marginTop: 16, letterSpacing: 1 }}
            >
                CARGANDO SISTEMA
            </motion.p>
        </div>
    </div>
);

export default Spinner;
