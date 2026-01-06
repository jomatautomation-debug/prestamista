import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "./Modal";
import { LogOut, RefreshCw } from "lucide-react";

// Hook to track user activity
const useIdleTimer = (timeoutInMs: number) => {
    const [isIdle, setIsIdle] = useState(false);

    useEffect(() => {
        let timer: any;

        const resetTimer = () => {
            setIsIdle(false);
            clearTimeout(timer);
            timer = setTimeout(() => setIsIdle(true), timeoutInMs);
        };

        // Events to track
        window.addEventListener("mousemove", resetTimer);
        window.addEventListener("keydown", resetTimer);
        window.addEventListener("click", resetTimer);
        window.addEventListener("scroll", resetTimer);

        resetTimer(); // Start

        return () => {
            clearTimeout(timer);
            window.removeEventListener("mousemove", resetTimer);
            window.removeEventListener("keydown", resetTimer);
            window.removeEventListener("click", resetTimer);
            window.removeEventListener("scroll", resetTimer);
        };
    }, [timeoutInMs]);

    return isIdle;
};

// Component to handle Session Timeout
export const SessionTimeoutHandler = () => {
    const isIdle = useIdleTimer(15 * 60 * 1000); // 15 Minutes
    const [showWarning, setShowWarning] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (isIdle) {
            setShowWarning(true);
        }
    }, [isIdle]);

    const handleLogout = () => {
        localStorage.removeItem("jwt");
        navigate("/");
        window.location.reload();
    };

    const handleContinue = () => {
        setShowWarning(false);
        // In a real app, maybe ping the server to refresh token
    };

    return (
        <Modal isOpen={showWarning} onClose={() => { }} title="Sesión Inactiva" size="sm">
            <div className="stack" style={{ alignItems: "center", textAlign: "center", padding: "20px 0" }}>
                <div style={{ width: 60, height: 60, borderRadius: "50%", background: "var(--warn-bg)", color: "var(--warn-text)", display: "grid", placeItems: "center", marginBottom: 16 }}>
                    <LogOut size={28} />
                </div>
                <h3>¿Sigues ahí?</h3>
                <p className="text-secondary">Tu sesión expirará pronto por inactividad. ¿Deseas continuar?</p>

                <div className="row" style={{ width: "100%", marginTop: 24, gap: 12 }}>
                    <button className="outline" style={{ flex: 1 }} onClick={handleLogout}>Cerrar Sesión</button>
                    <button className="primary" style={{ flex: 1 }} onClick={handleContinue}>
                        <RefreshCw size={16} style={{ marginRight: 8 }} />
                        Continuar
                    </button>
                </div>
            </div>
        </Modal>
    );
};
