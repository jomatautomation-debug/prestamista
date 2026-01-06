import { useCallback, useEffect, useMemo, useState } from "react";
import { authApi } from "../authClient";
import { Search, MapPin, Phone, FileText, User, Filter, AlertTriangle, Eye, Image as ImageIcon, Download } from "lucide-react";
import Modal from "../components/Modal";
import { motion } from "framer-motion";
import { downloadCSV } from "../utils/exportUtils";

// Types based on Client Entity
type ClientType = {
  id: string;
  fullName: string;
  nationalId: string;
  phonePrimary: string;
  address: string;
  barrio: string;
  ciudad: string;
  clientPhotoUrl: string;
  housePhotoUrl: string;
  status: string; // 'active', 'blocked', etc
  createdAt: string;
  createdBy?: { email: string };
};

const friendlyError = (raw?: string) => {
  if (!raw) return "No se pudo cargar la lista de clientes.";
  if (raw.includes("404")) return "El módulo de clientes no está disponible en el API actual.";
  return raw;
};

const AdminClients = () => {
  const [clients, setClients] = useState<ClientType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ClientType | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const client = authApi.getClient();
      // Try multiple potential endpoints since we aren't sure of valid GET
      const res = await client.get<ClientType[]>("/clients").catch(() => client.get<ClientType[]>("/admin/clients"));
      setClients(res.data ?? []);
    } catch (e: any) {
      console.warn("API Error", e);
      setError(friendlyError(e?.message));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    let res = clients;
    if (filter !== "all") res = res.filter(c => c.status === filter);
    if (search) {
      const q = search.toLowerCase();
      res = res.filter(c =>
        c.fullName.toLowerCase().includes(q) ||
        c.nationalId.includes(q) ||
        c.phonePrimary.includes(q)
      );
    }
    return res;
  }, [clients, filter, search]);

  const handleExport = () => {
    const data = filtered.map(c => ({
      Nombre: c.fullName,
      Cedula: c.nationalId,
      Telefono: c.phonePrimary,
      Barrio: c.barrio,
      Ciudad: c.ciudad,
      Estado: c.status
    }));
    downloadCSV(data, "clientes_reporte");
  };

  const StatusChip = ({ status }: { status: string }) => {
    const map: any = {
      active: { color: "chip-success", label: "Activo" },
      blocked: { color: "chip-warn", label: "Bloqueado" },
      inactive: { color: "chip-muted", label: "Inactivo" }
    };
    const conf = map[status] || map.inactive;
    return <span className={`chip ${conf.color}`}>{conf.label}</span>;
  };

  const containerVars = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };

  const itemVars = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="stack">
      <div className="card hero-card">
        <div style={{ flex: 1, zIndex: 2 }}>
          <p className="header-overline">Cartera</p>
          <div className="row">
            <h2 className="header-title">Clientes</h2>
            <span className="chip chip-info" style={{ marginLeft: "12px" }}>{filtered.length} Registros</span>
          </div>
          <p className="text-secondary" style={{ marginTop: "8px", maxWidth: "600px" }}>
            Base de datos global de clientes, historial crediticio y validación de identidad.
          </p>
        </div>
        <div className="row" style={{ zIndex: 2 }}>
          <button className="outline" onClick={handleExport}>
            <Download size={18} />
            <span>CSV</span>
          </button>
        </div>
      </div>

      <div className="row" style={{ flexWrap: "wrap", justifyContent: "space-between", gap: "16px" }}>
        <div className="glass-panel row" style={{ padding: "4px", borderRadius: "12px" }}>
          {["all", "active", "blocked"].map(f => (
            <button
              key={f}
              className={`outline ${filter === f ? "active-filter" : ""}`}
              onClick={() => setFilter(f)}
              style={{
                border: "none",
                background: filter === f ? "var(--bg-surface)" : "transparent",
                boxShadow: filter === f ? "var(--shadow-sm)" : "none",
                color: filter === f ? "var(--text-main)" : "var(--text-muted)",
                textTransform: "capitalize"
              }}
            >
              {f === "all" ? "Todos" : f}
            </button>
          ))}
        </div>

        <div className="glass-panel row" style={{ position: "relative", flex: 1, maxWidth: "400px" }}>
          <Search size={16} style={{ position: "absolute", left: 12, color: "var(--text-muted)" }} />
          <input
            placeholder="Buscar por nombre, cédula o teléfono..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 36, width: "100%", background: "transparent", border: "none" }}
          />
        </div>
      </div>

      {loading ? (
        <div className="stack">
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton-line" style={{ height: 60, borderRadius: 12 }} />)}
        </div>
      ) : error ? (
        <div className="empty">
          <AlertTriangle size={32} style={{ marginBottom: 16, color: "var(--text-muted)" }} />
          <p>{error}</p>
          <p className="muted-text" style={{ fontSize: "0.85rem", marginTop: 8 }}>
            Es posible que el backend aún no exponga el listado de clientes.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty">No se encontraron clientes activos.</div>
      ) : (
        <motion.div
          className="card"
          style={{ padding: 0, overflow: "hidden" }}
          variants={containerVars}
          initial="hidden"
          animate="show"
        >
          <table className="data-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Ubicación</th>
                <th>Documento</th>
                <th>Estado</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(client => (
                <motion.tr key={client.id} variants={itemVars}>
                  <td>
                    <div className="row">
                      <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--primary-100)", overflow: "hidden", display: "grid", placeItems: "center" }}>
                        {client.clientPhotoUrl ? (
                          <img src={client.clientPhotoUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                          <User size={20} className="text-secondary" />
                        )}
                      </div>
                      <div>
                        <p style={{ fontWeight: 600, color: "var(--text-main)" }}>{client.fullName}</p>
                        <p className="muted-text" style={{ fontSize: "0.8rem" }}>{client.phonePrimary}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <p style={{ fontSize: "0.9rem" }}>{client.barrio}</p>
                    <p className="muted-text" style={{ fontSize: "0.8rem" }}>{client.ciudad}</p>
                  </td>
                  <td>
                    <span className="chip chip-muted" style={{ fontSize: "0.8rem" }}>{client.nationalId}</span>
                  </td>
                  <td><StatusChip status={client.status} /></td>
                  <td className="text-right">
                    <button className="icon-btn" onClick={() => setSelected(client)}>
                      <Eye size={18} />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}

      {/* DETAIL MODAL */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Detalle del Cliente" size="lg">
        {selected && (
          <div className="two-grid" style={{ alignItems: "start" }}>
            <div className="stack">
              <div className="card" style={{ padding: 0, overflow: "hidden", position: "relative" }}>
                <div style={{ height: 120, background: "var(--primary-800)" }} />
                <div style={{ padding: "0 24px 24px", marginTop: -60, position: "relative" }}>
                  <div style={{ width: 100, height: 100, borderRadius: "50%", border: "4px solid var(--bg-surface)", background: "var(--bg-surface)", overflow: "hidden" }}>
                    {selected.clientPhotoUrl ? <img src={selected.clientPhotoUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", background: "#ccc" }} />}
                  </div>
                  <h3 style={{ marginTop: 12, fontSize: "1.25rem" }}>{selected.fullName}</h3>
                  <p className="text-secondary">{selected.barrio}, {selected.ciudad}</p>
                  <div className="row" style={{ marginTop: 16 }}>
                    <StatusChip status={selected.status} />
                    <span className="muted-text" style={{ fontSize: "0.8rem" }}>Registrado: {new Date(selected.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              <div className="card">
                <h4 className="header-overline">Información de Contacto</h4>
                <div className="stack" style={{ gap: 12, marginTop: 12 }}>
                  <div className="row"><Phone size={16} /> <span>{selected.phonePrimary}</span></div>
                  <div className="row"><FileText size={16} /> <span>CC. {selected.nationalId}</span></div>
                  <div className="row"><MapPin size={16} /> <span>{selected.address}</span></div>
                </div>
              </div>
            </div>

            <div className="stack">
              <div className="card">
                <h4 className="header-overline">Evidencia Fotográfica</h4>
                <p className="muted-text" style={{ marginBottom: 12 }}>Fotos de fachada registradas.</p>

                {selected.housePhotoUrl ? (
                  <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid var(--border-subtle)" }}>
                    <img src={selected.housePhotoUrl} style={{ width: "100%", height: "auto", display: "block" }} />
                    <div style={{ padding: 12, background: "var(--bg-surface)" }}>
                      <p style={{ fontSize: "0.85rem", fontWeight: 600 }}>Fachada</p>
                    </div>
                  </div>
                ) : (
                  <div className="empty" style={{ padding: 20 }}>
                    <p>Sin foto de fachada</p>
                  </div>
                )}
              </div>

              <div className="card">
                <h4 className="header-overline">Préstamos Activos</h4>
                <div className="empty" style={{ padding: 20 }}>
                  <p>No hay préstamos activos para este cliente.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminClients;
