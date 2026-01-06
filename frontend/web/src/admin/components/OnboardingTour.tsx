import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronRight, ChevronLeft } from "lucide-react";

interface Step {
    target: string; // CSS Selector or ID
    title: string;
    content: string;
    position?: "top" | "bottom" | "left" | "right";
}

const steps: Step[] = [
    { target: ".hero-card", title: "Bienvenido al Panel", content: "Este es tu nuevo centro de control. Aquí verás un resumen financiero en tiempo real.", position: "bottom" },
    { target: ".nav-item[href='/admin/locations']", title: "Rastreo en Vivo", content: "Monitorea a tus agentes en el mapa, revisa su batería y estado de conexión.", position: "right" },
    { target: ".search-trigger", title: "Búsqueda Rápida", content: "Presiona Ctrl+K o usa esta barra para encontrar cualquier cliente o prestamista al instante.", position: "bottom" },
    { target: ".theme-toggle", title: "Modo Oscuro", content: "Personaliza tu experiencia visual según tu preferencia.", position: "bottom" },
];

const OnboardingTour = () => {
    const [currentStep, setCurrentStep] = useState(0);
    const [isVisible, setIsVisible] = useState(false);
    const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

    useEffect(() => {
        const hasSeenTour = localStorage.getItem("hasSeenTour_v2");
        if (!hasSeenTour) {
            setTimeout(() => setIsVisible(true), 1500); // Delay start
        }
    }, []);

    useEffect(() => {
        if (!isVisible) return;
        const updateTarget = () => {
            const el = document.querySelector(steps[currentStep].target);
            if (el) {
                setTargetRect(el.getBoundingClientRect());
                el.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        };
        updateTarget();
        window.addEventListener("resize", updateTarget);
        return () => window.removeEventListener("resize", updateTarget);
    }, [currentStep, isVisible]);

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(c => c + 1);
        } else {
            handleClose();
        }
    };

    const handlePrev = () => {
        if (currentStep > 0) setCurrentStep(c => c - 1);
    };

    const handleClose = () => {
        setIsVisible(false);
        localStorage.setItem("hasSeenTour_v2", "true");
    };

    if (!isVisible || !targetRect) return null;

    // Calculate Popover Position
    const popoverStyle: any = { position: "fixed", zIndex: 9999, width: 300 };
    const step = steps[currentStep];

    // Simple positioning logic
    if (step.position === "bottom") {
        popoverStyle.top = targetRect.bottom + 12;
        popoverStyle.left = targetRect.left;
    } else if (step.position === "right") {
        popoverStyle.top = targetRect.top;
        popoverStyle.left = targetRect.right + 12;
    } else {
        popoverStyle.top = targetRect.bottom + 12;
        popoverStyle.left = targetRect.left;
    }

    // Ensure within viewport
    if (popoverStyle.left + 300 > window.innerWidth) popoverStyle.left = window.innerWidth - 320;
    if (popoverStyle.top + 150 > window.innerHeight) popoverStyle.top = targetRect.top - 160;

    return (
        <AnimatePresence>
            <div style={{ position: "fixed", inset: 0, zIndex: 9990 }}>
                {/* Simple Spotlight SVG Overlay */}
                <svg style={{ width: "100%", height: "100%", pointerEvents: "none" }}>
                    <defs>
                        <mask id="tour-mask">
                            <rect x="0" y="0" width="100%" height="100%" fill="white" />
                            <rect
                                x={targetRect.left - 4}
                                y={targetRect.top - 4}
                                width={targetRect.width + 8}
                                height={targetRect.height + 8}
                                rx="8"
                                fill="black"
                            />
                        </mask>
                    </defs>
                    <rect x="0" y="0" width="100%" height="100%" fill="rgba(0,0,0,0.6)" mask="url(#tour-mask)" />
                    {/* Highlight Border */}
                    <rect
                        x={targetRect.left - 4}
                        y={targetRect.top - 4}
                        width={targetRect.width + 8}
                        height={targetRect.height + 8}
                        rx="8"
                        fill="none"
                        stroke="var(--accent-500)"
                        strokeWidth="2"
                        className="pulse-border"
                    />
                </svg>

                {/* Popover Card */}
                <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    key={currentStep}
                    style={popoverStyle}
                    className="card glass-panel"
                >
                    <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                        <span className="chip chip-info" style={{ fontSize: "0.7rem", height: 20 }}>Paso {currentStep + 1} de {steps.length}</span>
                        <button onClick={handleClose} className="icon-btn" style={{ width: 24, height: 24 }}><X size={14} /></button>
                    </div>

                    <h4 style={{ fontSize: "1rem", marginBottom: 8 }}>{step.title}</h4>
                    <p className="text-secondary" style={{ fontSize: "0.85rem", lineHeight: 1.5, marginBottom: 16 }}>{step.content}</p>

                    <div className="row" style={{ justifyContent: "space-between" }}>
                        <button
                            onClick={handlePrev}
                            disabled={currentStep === 0}
                            className="outline"
                            style={{ padding: "6px 12px", opacity: currentStep === 0 ? 0.5 : 1 }}
                        >
                            <ChevronLeft size={14} />
                        </button>
                        <button onClick={handleNext} className="primary" style={{ padding: "6px 16px", fontSize: "0.85rem" }}>
                            {currentStep === steps.length - 1 ? "Finalizar" : "Siguiente"} <ChevronRight size={14} style={{ marginLeft: 4 }} />
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default OnboardingTour;
