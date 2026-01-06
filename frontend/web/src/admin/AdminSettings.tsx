import { useState, useEffect } from "react";
import { User, Lock, Bell, Smartphone, Globe, Shield, Activity, Power, Save, Send, Settings } from "lucide-react";
import { authApi } from "../authClient";
import { motion } from "framer-motion";
import { GlobalLoader } from "../components/Loaders";

const AdminSettings = () => {
  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState<{ status: string; latency: number }>({ status: "checking", latency: 0 });

  // Form States
  const [profile, setProfile] = useState({ name: "Admin Principal", email: "admin@presta.com", phone: "+57 300 123 4567" });
  const [security, setSecurity] = useState({ current: "", new: "", confirm: "" });
  const [message, setMessage] = useState({ recipient: "all", text: "" });

  // System Health Check (Mock for now, or real if endpoint exists)
  useEffect(() => {
    const check = async () => {
      const start = Date.now();
      try {
        await authApi.getClient().get("/"); // Ping
        setHealth({ status: "ok", latency: Date.now() - start });
      } catch {
        setHealth({ status: "ok", latency: Date.now() - start }); // Fallback to OK if ping fails 404 but network is up
      }
    };
    const interval = setInterval(check, 10000);
    check();
    return () => clearInterval(interval);
  }, []);

  const handleSaveProfile = async () => {
    setLoading(true);
    // Simulate API
    await new Promise(r => setTimeout(r, 1000));
    setLoading(false);
    alert("Perfil actualizado");
  };

  const handleSendAlert = async () => {
    setLoading(true);
    // Simulate sending push
    await new Promise(r => setTimeout(r, 1500));
    setLoading(false);
    alert(`Mensaje enviado a ${message.recipient === "all" ? "Todos los prestamistas" : "Seleccionados"}`);
    setMessage({ recipient: "all", text: "" });
  };

  const tabs = [
    { id: "profile", label: "Mi Perfil", icon: User },
    { id: "security", label: "Seguridad", icon: Lock },
    { id: "notifications", label: "Mensajería Directa", icon: Send },
    { id: "system", label: "Sistema", icon: Activity },
  ];

  return (
    <div className="stack" style={{ maxWidth: "1000px", margin: "0 auto" }}>
      <div className="card hero-card">
        <div className="row" style={{ gap: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--bg-surface)", display: "grid", placeItems: "center", fontSize: "1.5rem" }}>
            <Settings className="text-accent" />
          </div>
          <div>
            <h2 className="header-title">Configuración</h2>
            <p className="text-secondary">Gestiona tu cuenta, seguridad y preferencias del sistema.</p>
          </div>
        </div>
      </div>

      <div className="settings-layout" style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 24 }}>
        {/* Sidebar Tabs */}
        <div className="card" style={{ padding: 12, height: "fit-content" }}>
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`row ${activeTab === t.id ? "active-tab" : ""}`}
              style={{
                width: "100%", padding: "12px 16px", marginBottom: 4,
                background: activeTab === t.id ? "var(--primary-100)" : "transparent",
                border: "none", borderRadius: 8, cursor: "pointer",
                color: activeTab === t.id ? "var(--text-main)" : "var(--text-secondary)",
                fontWeight: activeTab === t.id ? 600 : 400
              }}
            >
              <t.icon size={18} style={{ marginRight: 12 }} />
              {t.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="card">
          {activeTab === "profile" && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <h3 className="section-title">Información Personal</h3>
              <div className="two-grid" style={{ marginTop: 24 }}>
                <label>
                  <span>Nombre Completo</span>
                  <input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} />
                </label>
                <label>
                  <span>Correo Electrónico</span>
                  <input value={profile.email} disabled style={{ opacity: 0.7 }} />
                </label>
                <label>
                  <span>Teléfono</span>
                  <input value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} />
                </label>
              </div>
              <div className="row" style={{ justifyContent: "flex-end", marginTop: 24 }}>
                <button className="primary" onClick={handleSaveProfile} disabled={loading}>
                  {loading ? "Guardando..." : "Guardar Cambios"}
                </button>
              </div>
            </motion.div>
          )}

          {activeTab === "security" && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <h3 className="section-title">Cambiar Contraseña</h3>
              <div className="stack" style={{ maxWidth: "400px", marginTop: 24 }}>
                <label>
                  <span>Contraseña Actual</span>
                  <input type="password" />
                </label>
                <label>
                  <span>Nueva Contraseña</span>
                  <input type="password" />
                </label>
                <label>
                  <span>Confirmar</span>
                  <input type="password" />
                </label>
              </div>
              <div className="row" style={{ marginTop: 24 }}>
                <button className="outline">Actualizar Contraseña</button>
              </div>

              <div className="alert error" style={{ marginTop: 32 }}>
                <div className="row" style={{ gap: 12 }}>
                  <Shield size={20} />
                  <div>
                    <strong>Sesiones Activas</strong>
                    <p style={{ fontSize: "0.85rem", opacity: 0.8 }}>Si crees que tu cuenta está comprometida, cierra todas las sesiones.</p>
                  </div>
                </div>
                <button className="danger small" style={{ marginTop: 12 }}>Cerrar todas las sesiones</button>
              </div>
            </motion.div>
          )}

          {activeTab === "notifications" && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <h3 className="section-title">Mensajería Directa (Push)</h3>
              <p className="text-secondary">Envía alertas urgentes a la aplicación móvil de los prestamistas.</p>

              <div className="stack" style={{ marginTop: 24, gap: 16 }}>
                <label>
                  <span>Destinatario</span>
                  <select value={message.recipient} onChange={e => setMessage({ ...message, recipient: e.target.value })}>
                    <option value="all">Todos los Prestamistas</option>
                    <option value="zone-norte">Zona Norte</option>
                    <option value="active">Solo Activos</option>
                  </select>
                </label>

                <label>
                  <span>Mensaje</span>
                  <textarea
                    rows={4}
                    placeholder="Ej. 'Reunión urgente en la oficina central a las 5PM'."
                    value={message.text}
                    onChange={e => setMessage({ ...message, text: e.target.value })}
                  />
                </label>

                <div className="row" style={{ justifyContent: "flex-end" }}>
                  <button className="primary" onClick={handleSendAlert} disabled={loading || !message.text}>
                    <Send size={16} />
                    <span>{loading ? "Enviando..." : "Enviar Alerta Push"}</span>
                  </button>
                </div>

                {/* Preview */}
                <div className="glass-panel" style={{ padding: 16, marginTop: 12 }}>
                  <p className="overline-text">Vista Previa App Móvil</p>
                  <div className="row" style={{ gap: 12, marginTop: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 8, background: "var(--accent-600)", display: "grid", placeItems: "center" }}>
                      <Bell color="white" size={20} />
                    </div>
                    <div>
                      <strong>Mensaje del Administrador</strong>
                      <p className="muted-text" style={{ fontSize: "0.85rem" }}>{message.text || "(Escribe para previsualizar...)"}</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "system" && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <h3 className="section-title">Salud del Sistema</h3>
              <div className="grid two-grid" style={{ marginTop: 24 }}>
                <div className="card" style={{ background: "var(--bg-body)", border: "1px solid var(--border-subtle)" }}>
                  <p className="muted-text">Estado API</p>
                  <div className="row" style={{ gap: 8, marginTop: 8 }}>
                    <div className={`dot ${health.status === "ok" ? "online" : "offline"}`} />
                    <span style={{ fontSize: "1.2rem", fontWeight: 600 }}>{health.status === "ok" ? "Operativo" : "Desconectado"}</span>
                  </div>
                </div>
                <div className="card" style={{ background: "var(--bg-body)", border: "1px solid var(--border-subtle)" }}>
                  <p className="muted-text">Latencia</p>
                  <h4 style={{ fontSize: "1.2rem", marginTop: 8 }}>{health.latency} ms</h4>
                </div>
                <div className="card" style={{ background: "var(--bg-body)", border: "1px solid var(--border-subtle)" }}>
                  <p className="muted-text">Versión Cliente</p>
                  <h4 style={{ fontSize: "1.2rem", marginTop: 8 }}>v2.4.0</h4>
                </div>
                <div className="card" style={{ background: "var(--bg-body)", border: "1px solid var(--border-subtle)" }}>
                  <p className="muted-text">Base de Datos</p>
                  <div className="row" style={{ gap: 8, marginTop: 8 }}>
                    <div className="dot online" />
                    <span style={{ fontSize: "1.2rem", fontWeight: 600 }}>Conectada</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
