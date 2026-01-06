import { useCallback, useEffect, useMemo, useState } from "react";
import { authApi } from "../authClient";
import { LenderRow } from "./types";
import { Plus, Search, MapPin, Phone, Mail, User as UserIcon, Calendar, Car, MoreVertical, Edit2, Lock, Eye, Download, CheckSquare, Square } from "lucide-react";
import Modal from "../components/Modal";
import { motion, AnimatePresence } from "framer-motion";
import { downloadCSV } from "../utils/exportUtils";
import BulkActionsBar from "./components/BulkActionsBar";

type FormState = {
  email: string;
  password?: string;
  fullName: string;
  phone: string;
  zone: string;
  address: string;
  documentId: string;
  vehicleType: string;
  vehiclePlate: string;
};

const initialForm: FormState = {
  email: "",
  password: "",
  fullName: "",
  phone: "",
  zone: "",
  address: "",
  documentId: "",
  vehicleType: "Moto",
  vehiclePlate: "",
};

const AdminLenders = () => {
  const [lenders, setLenders] = useState<LenderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]); // Selection State

  const fetchLenders = useCallback(async () => {
    setLoading(true);
    try {
      const client = authApi.getClient();
      const res = await client.get<LenderRow[]>("/admin/lenders");
      setLenders(res.data);
    } catch (error) {
      console.error("Error fetching lenders", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLenders();
  }, [fetchLenders]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm(initialForm);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (l: LenderRow) => {
    setEditingId(l.id);
    setForm({
      email: l.email,
      fullName: l.fullName,
      phone: l.phone || "",
      zone: l.zone || "",
      address: l.address || "",
      documentId: l.documentId || "",
      vehicleType: l.vehicleType || "Moto",
      vehiclePlate: l.vehiclePlate || "",
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const client = authApi.getClient();
      if (editingId) {
        await client.patch(`/admin/lenders/${editingId}`, form);
      } else {
        await client.post("/admin/lenders", form);
      }
      setIsModalOpen(false);
      fetchLenders();
    } catch (e) {
      alert("Error al guardar prestamista");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleBulkAction = (action: string) => {
    if (confirm(`¿Estás seguro de aplicar "${action}" a ${selectedIds.length} usuarios?`)) {
      // Mock Action
      alert(`Simulando ${action} para ${selectedIds.length} elementos...`);
      setSelectedIds([]);
    }
  };

  const filteredLenders = useMemo(() => {
    return lenders.filter(
      (l) =>
        l.fullName?.toLowerCase().includes(search.toLowerCase()) ||
        l.email.toLowerCase().includes(search.toLowerCase())
    );
  }, [lenders, search]);

  const summary = useMemo(() => ({
    active: lenders.filter(l => l.isActive).length,
    total: lenders.length
  }), [lenders]);

  const handleExport = () => {
    const data = filteredLenders.map(l => ({
      Nombre: l.fullName,
      Email: l.email,
      Zona: l.zone,
      Telefono: l.phone,
      Estado: l.isActive ? "Activo" : "Inactivo",
      Vehiculo: l.vehicleType ? `${l.vehicleType} (${l.vehiclePlate})` : "N/D"
    }));
    downloadCSV(data, "prestamistas_reporte");
  };

  const containerVars = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };

  const itemVars = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="stack">
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <BulkActionsBar count={selectedIds.length} onClear={() => setSelectedIds([])} onAction={handleBulkAction} />
        )}
      </AnimatePresence>

      <div className="card hero-card">
        <div style={{ flex: 1, zIndex: 2 }}>
          <p className="header-overline">Gestión de Equipo</p>
          <div className="row">
            <h2 className="header-title" style={{ fontSize: "1.75rem" }}>Prestamistas</h2>
            <span className="chip chip-info" style={{ marginLeft: "12px" }}>{summary.active} Activos</span>
          </div>
          <p className="text-secondary" style={{ maxWidth: "500px", marginTop: "8px" }}>
            Administra tu red comercial: perfiles, zonas y permisos de acceso.
          </p>
        </div>
        <div className="row" style={{ zIndex: 2, gap: 12 }}>
          <button className="outline" onClick={handleExport}>
            <Download size={18} />
            <span>CSV</span>
          </button>
          <button className="primary" onClick={handleOpenCreate}>
            <Plus size={18} />
            <span>Nuevo Prestamista</span>
          </button>
        </div>
      </div>

      {/* SEARCH & FILTERS BAR */}
      <div className="glass-panel row" style={{ padding: "8px 16px", borderRadius: "100px", maxWidth: "400px" }}>
        <Search size={18} className="text-muted" />
        <input
          placeholder="Buscar por nombre, email o zona..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ border: "none", background: "transparent", flex: 1, padding: "0 12px", outline: "none" }}
        />
      </div>

      <div className="grid-responsive">
        {loading ? (
          [1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="card skeleton-card" style={{ height: 200 }}></div>
          ))
        ) : filteredLenders.length === 0 ? (
          <div className="empty col-span-full">
            <p>No se encontraron prestamistas.</p>
          </div>
        ) : (
          <motion.div variants={containerVars} initial="hidden" animate="show" style={{ display: "contents" }}>
            {filteredLenders.map((lender) => (
              <motion.div key={lender.id} variants={itemVars} className={`card lender-card ${selectedIds.includes(lender.id) ? "selected-card" : ""}`} style={{ position: "relative" }}>
                <div style={{ position: "absolute", top: 12, left: 12, zIndex: 10 }}>
                  <button onClick={() => toggleSelect(lender.id)} style={{ background: "transparent", border: "none", cursor: "pointer", color: selectedIds.includes(lender.id) ? "var(--accent-500)" : "var(--text-muted)" }}>
                    {selectedIds.includes(lender.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                  </button>
                </div>

                <div className="lender-header" style={{ marginLeft: 30 }}>
                  <div className="avatar-lg">
                    {lender.profilePhotoUrl ? (
                      <img src={lender.profilePhotoUrl} />
                    ) : (
                      <span className="initials">{lender.fullName[0]}</span>
                    )}
                    <span className={`status-dot ${lender.isActive ? "active" : "inactive"}`} />
                  </div>
                  <div className="lender-info">
                    <h3>{lender.fullName}</h3>
                    <p className="role">Zona: {lender.zone || "Sin asignar"}</p>
                  </div>
                  <button className="options-btn" onClick={() => handleOpenEdit(lender)}>
                    <MoreVertical size={18} />
                  </button>
                </div>

                <div className="divider" />

                <div className="lender-stats">
                  <div className="stat-item">
                    <MapPin size={14} className="text-secondary" />
                    <span>{lender.lastLocationAt ? "Online Reciente" : "Offline"}</span>
                  </div>
                  <div className="stat-item">
                    <Phone size={14} className="text-secondary" />
                    <span>{lender.phone || "N/D"}</span>
                  </div>
                  <div className="stat-item">
                    <Car size={14} className="text-secondary" />
                    <span>{lender.vehicleType || "N/D"}</span>
                  </div>
                </div>

                <div className="lender-actions">
                  <button className="action-btn" onClick={() => handleOpenEdit(lender)}>
                    <Edit2 size={16} /> Editar
                  </button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Prestamista" : "Nuevo Prestamista"}>
        <div className="stack" style={{ gap: "16px" }}>
          <div className="row two-col">
            <label className="input-group">
              <span>Nombre Completo</span>
              <input value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} placeholder="Ej. Juan Perez" />
            </label>
            <label className="input-group">
              <span>Email</span>
              <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="usuario@prestamanager.com" disabled={!!editingId} />
            </label>
          </div>

          {!editingId && (
            <label className="input-group">
              <span>Contraseña</span>
              <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="******" />
            </label>
          )}

          <div className="row two-col">
            <label className="input-group">
              <span>Teléfono</span>
              <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+57 300..." />
            </label>
            <label className="input-group">
              <span>Zona</span>
              <select value={form.zone} onChange={e => setForm({ ...form, zone: e.target.value })} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "var(--bg-body)", color: "var(--text-main)" }}>
                <option value="">Seleccionar Zona...</option>
                <option value="Norte">Norte</option>
                <option value="Sur">Sur</option>
                <option value="Centro">Centro</option>
                <option value="Occidente">Occidente</option>
              </select>
            </label>
          </div>

          <h4 style={{ fontSize: "0.9rem", marginTop: "12px", borderBottom: "1px solid var(--border-subtle)", paddingBottom: "4px" }}>Detalles del Vehículo</h4>
          <div className="row two-col">
            <label className="input-group">
              <span>Tipo</span>
              <select value={form.vehicleType} onChange={e => setForm({ ...form, vehicleType: e.target.value })} style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "var(--bg-body)", color: "var(--text-main)" }}>
                <option value="Moto">Moto</option>
                <option value="Carro">Carro</option>
                <option value="Bicicleta">Bicicleta</option>
                <option value="Pie">A Pie</option>
              </select>
            </label>
            <label className="input-group">
              <span>Placa</span>
              <input value={form.vehiclePlate} onChange={e => setForm({ ...form, vehiclePlate: e.target.value.toUpperCase() })} placeholder="ABC-123" />
            </label>
          </div>

          <div className="modal-footer" style={{ marginTop: "24px" }}>
            <button className="outline" onClick={() => setIsModalOpen(false)}>Cancelar</button>
            <button className="primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Guardando..." : "Guardar Prestamista"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminLenders;
