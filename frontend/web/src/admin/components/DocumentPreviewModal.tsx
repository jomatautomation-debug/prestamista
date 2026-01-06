import { motion, AnimatePresence } from "framer-motion";
import { FileText, Download, X, Printer } from "lucide-react";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    data: any; // Data to render
}

const DocumentPreviewModal = ({ isOpen, onClose, title, data }: Props) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <div style={{ position: "fixed", inset: 0, zIndex: 9999, display: "flex", justifyContent: "center", alignItems: "center" }}>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
                    />
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 20 }}
                        style={{
                            width: "800px",
                            height: "85vh",
                            background: "var(--bg-surface)",
                            borderRadius: "16px",
                            overflow: "hidden",
                            position: "relative",
                            zIndex: 10,
                            display: "flex",
                            flexDirection: "column",
                            boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)"
                        }}
                    >
                        {/* Header */}
                        <div className="row" style={{ padding: "16px 24px", borderBottom: "1px solid var(--border-subtle)", justifyContent: "space-between" }}>
                            <div className="row">
                                <FileText className="text-accent" style={{ marginRight: 12 }} />
                                <h3 style={{ fontSize: "1.1rem", margin: 0 }}>{title}</h3>
                            </div>
                            <div className="row" style={{ gap: 8 }}>
                                <button className="outline" title="Imprimir" onClick={() => window.print()}>
                                    <Printer size={18} />
                                </button>
                                <button className="primary" title="Descargar PDF">
                                    <Download size={18} style={{ marginRight: 8 }} /> Descargar
                                </button>
                                <button className="icon-btn" onClick={onClose}>
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Document Body (A4 Ratio) */}
                        <div style={{ flex: 1, background: "var(--bg-body)", overflowY: "auto", padding: "40px", display: "flex", justifyContent: "center" }}>
                            <div style={{
                                width: "210mm",
                                minHeight: "297mm",
                                background: "white",
                                color: "black",
                                padding: "20mm",
                                boxShadow: "0 10px 30px rgba(0,0,0,0.1)",
                                fontFamily: "'Times New Roman', serif"
                            }}>
                                {/* Header Letterhead */}
                                <div style={{ textAlign: "center", marginBottom: "40px", borderBottom: "2px solid #333", paddingBottom: "20px" }}>
                                    <h1 style={{ fontSize: "24pt", margin: 0, textTransform: "uppercase", letterSpacing: "2px" }}>CONFIDENCIAL</h1>
                                    <p style={{ fontSize: "10pt", color: "#666", marginTop: "10px" }}>Reporte Generado Automáticamente</p>
                                </div>

                                {/* Content */}
                                <div style={{ fontSize: "12pt", lineHeight: "1.6" }}>
                                    <p><strong>Fecha:</strong> {new Date().toLocaleDateString()}</p>
                                    <p><strong>Referencia:</strong> {Math.random().toString(36).substring(7).toUpperCase()}</p>

                                    <h2 style={{ fontSize: "14pt", borderBottom: "1px solid #eee", paddingBottom: "5px", marginTop: "30px" }}>Detalle del Reporte</h2>
                                    <p>A continuación se presenta el resumen de la información solicitada:</p>

                                    {data ? (
                                        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "20px" }}>
                                            <thead>
                                                <tr style={{ background: "#f5f5f5" }}>
                                                    <th style={{ border: "1px solid #ddd", padding: "8px", textAlign: "left" }}>Campo</th>
                                                    <th style={{ border: "1px solid #ddd", padding: "8px", textAlign: "left" }}>Valor</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {Object.entries(data).map(([k, v]) => (
                                                    <tr key={k}>
                                                        <td style={{ border: "1px solid #ddd", padding: "8px", textTransform: "capitalize" }}>{k.replace(/([A-Z])/g, ' $1').trim()}</td>
                                                        <td style={{ border: "1px solid #ddd", padding: "8px" }}>{String(v)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    ) : (
                                        <p>No hay datos disponibles para previsualizar.</p>
                                    )}

                                    <div style={{ marginTop: "60px", display: "flex", justifyContent: "space-between" }}>
                                        <div style={{ textAlign: "center" }}>
                                            <div style={{ width: "200px", borderBottom: "1px solid #000", height: "40px" }} />
                                            <p style={{ fontSize: "10pt", marginTop: "5px" }}>Firma Autorizada</p>
                                        </div>
                                        <div style={{ textAlign: "center" }}>
                                            <div style={{ width: "200px", borderBottom: "1px solid #000", height: "40px" }} />
                                            <p style={{ fontSize: "10pt", marginTop: "5px" }}>Recibido</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default DocumentPreviewModal;
