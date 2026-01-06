import { useEffect, useState, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap, Circle } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { authApi } from "../authClient";
import L from "leaflet";
import { MapPin, Navigation, Search, User, Clock, AlertCircle, Battery, BatteryCharging, Wifi, WifiOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// --- Custom Marker Icons ---
const createMarkerIcon = (color: string, ringColor: string) => new L.DivIcon({
  className: "custom-marker-premium",
  html: `<div style="
    background-color: ${color};
    width: 36px;
    height: 36px;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 15px ${color}66;
    border: 3px solid white;
    position: relative;
  ">
    <div style="width: 10px; height: 10px; background: white; border-radius: 50%;"></div>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -36],
});

const activeIcon = createMarkerIcon("var(--accent-600)", "rgba(37, 99, 235, 0.4)");
const inactiveIcon = createMarkerIcon("var(--text-muted)", "rgba(0,0,0,0.1)");
const offlineIcon = createMarkerIcon("var(--text-danger)", "rgba(239, 68, 68, 0.4)");

type LenderLoc = {
  id: string;
  fullName: string;
  email: string;
  zone: string;
  isActive: boolean;
  latitude?: number | string;
  longitude?: number | string;
  lastLocationAt?: string;
  profilePhotoUrl?: string;
  batteryLevel?: number;
  isOnline?: boolean;
  deviceStatusUpdatedAt?: string;
};

// Helper: Format Name
const formatShortName = (name: string) => {
  if (!name) return "Usuario";
  const parts = name.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0]}.`;
};

// Helper: Time Ago
const timeAgo = (dateStr?: string) => {
  if (!dateStr) return "N/D";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Ahora";
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h`;
  return "> 1 día";
};

// Helper: Battery Color
const getBatteryColor = (level?: number) => {
  if (level === undefined || level === null) return "var(--text-muted)";
  if (level > 60) return "var(--success-text)";
  if (level > 20) return "var(--warning-text)";
  return "var(--text-danger)";
};

const MapFlyTo = ({ center }: { center?: [number, number] }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, 15, { duration: 1.5 });
  }, [center, map]);
  return null;
};

const AdminLocations = () => {
  const [lenders, setLenders] = useState<LenderLoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [viewCenter, setViewCenter] = useState<[number, number] | undefined>(undefined);

  // Poll for updates every 15s
  useEffect(() => {
    const fetchLenders = async () => {
      try {
        const client = authApi.getClient();
        const res = await client.get<LenderLoc[]>("/admin/lenders");
        setLenders(res.data || []);
      } catch (e) {
        console.error("Error fetching locations", e);
      } finally {
        setLoading(false);
      }
    };

    fetchLenders();
    const interval = setInterval(fetchLenders, 15000);
    return () => clearInterval(interval);
  }, []);

  const { withLoc, withoutLoc } = useMemo(() => {
    const valid = lenders.filter(l => l.latitude && l.longitude);
    const invalid = lenders.filter(l => !l.latitude || !l.longitude);

    const filterFn = (l: LenderLoc) =>
      l.fullName.toLowerCase().includes(search.toLowerCase()) ||
      l.zone?.toLowerCase().includes(search.toLowerCase());

    return {
      withLoc: valid.filter(filterFn),
      withoutLoc: invalid.filter(filterFn)
    };
  }, [lenders, search]);

  const handleSelect = (lender: LenderLoc) => {
    setSelectedId(lender.id);
    if (lender.latitude && lender.longitude) {
      setViewCenter([Number(lender.latitude), Number(lender.longitude)]);
    }
  };

  const activeCount = useMemo(() => withLoc.filter(l => l.isActive).length, [withLoc]);
  const onlineCount = useMemo(() => withLoc.filter(l => l.isOnline).length, [withLoc]);

  return (
    <div className="stack" style={{ height: "calc(100vh - 110px)", minHeight: "600px" }}>
      {/* Header */}
      <div className="card hero-card" style={{ flex: "0 0 auto", padding: "20px 24px" }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div className="row" style={{ gap: "10px", marginBottom: "4px" }}>
              <Navigation size={20} className="text-secondary" />
              <p className="header-overline" style={{ margin: 0 }}>Rastreo Satelital</p>
            </div>
            <h2 className="header-title" style={{ fontSize: "1.75rem" }}>Mapa en Vivo</h2>
          </div>
          <div className="chip-row">
            <span className="chip chip-success pulse">
              <span className="dot online"></span>
              {activeCount} Activos
            </span>
            <span className="chip chip-info">
              <Wifi size={12} style={{ marginRight: 4 }} />
              {onlineCount} Online
            </span>
            <span className="chip chip-muted">
              Total: {lenders.length}
            </span>
          </div>
        </div>
      </div>

      <div className="locations-wrapper" style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 340px", gap: "20px", minHeight: 0 }}>

        {/* MAP AREA */}
        <div className="card" style={{ padding: 0, overflow: "hidden", position: "relative", zIndex: 0, border: "1px solid var(--bg-glass-border)" }}>
          <MapContainer
            center={[4.65, -74.05]}
            zoom={6}
            zoomControl={false}
            style={{ height: "100%", width: "100%", background: "#cad2d3" }}
          >
            <ZoomControl position="bottomright" />
            <TileLayer
              attribution='&copy; CARTO'
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            />

            <MapFlyTo center={viewCenter} />

            {withLoc.map((lender) => (
              <Marker
                key={lender.id}
                position={[Number(lender.latitude), Number(lender.longitude)]}
                icon={lender.isOnline ? activeIcon : (lender.isActive ? activeIcon : inactiveIcon)}
                eventHandlers={{
                  click: () => handleSelect(lender),
                }}
              >
                <Popup className="premium-popup" closeButton={false}>
                  <div className="glass-panel" style={{ padding: "12px", minWidth: "200px", border: "none", boxShadow: "none" }}>
                    <div className="row" style={{ gap: "12px", marginBottom: "8px" }}>
                      <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--primary-100)", overflow: "hidden" }}>
                        {lender.profilePhotoUrl ? (
                          <img src={lender.profilePhotoUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                          <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", fontWeight: 700, color: "var(--primary-700)" }}>{lender.fullName[0]}</div>
                        )}
                      </div>
                      <div>
                        <strong style={{ fontSize: "0.95rem" }}>{formatShortName(lender.fullName)}</strong>
                        <div className="row" style={{ gap: "8px", fontSize: "0.75rem", color: "var(--text-muted)", marginTop: 2 }}>
                          <div className="row" style={{ gap: 4 }}>
                            <Clock size={10} />
                            <span>{timeAgo(lender.lastLocationAt)}</span>
                          </div>
                          {lender.isOnline !== undefined && (
                            <div className="row" style={{ gap: 4, color: lender.isOnline ? "var(--success-text)" : "var(--text-muted)" }}>
                              {lender.isOnline ? <Wifi size={10} /> : <WifiOff size={10} />}
                              <span>{lender.isOnline ? "On" : "Off"}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ height: 1, background: "var(--border-subtle)", margin: "8px 0" }} />

                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <div className="chip-row">
                        <span className={`chip ${lender.isActive ? "chip-success" : "chip-muted"}`} style={{ fontSize: "0.7rem", height: "20px" }}>
                          {lender.isActive ? "Activo" : "Inactivo"}
                        </span>
                      </div>

                      {/* Battery Indicator */}
                      {lender.batteryLevel !== undefined && (
                        <div className="row" style={{ color: getBatteryColor(lender.batteryLevel), fontSize: "0.75rem", fontWeight: 600 }}>
                          <Battery size={14} style={{ marginRight: 4 }} />
                          {lender.batteryLevel}%
                        </div>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {/* Float Search on Map */}
          <div className="glass-panel" style={{ position: "absolute", top: 16, left: 16, zIndex: 1000, padding: "8px 12px", borderRadius: "100px", width: "260px" }}>
            <div className="row">
              <Search size={16} className="text-secondary" />
              <input
                placeholder="Buscar agente..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ border: "none", background: "transparent", outline: "none", fontSize: "0.9rem", width: "100%", marginLeft: 8 }}
              />
            </div>
          </div>
        </div>

        {/* SIDEBAR LIST */}
        <div className="card" style={{ display: "flex", flexDirection: "column", padding: 0, overflow: "hidden" }}>
          <div className="card-header" style={{ padding: "16px", borderBottom: "1px solid var(--border-subtle)" }}>
            <h3 style={{ fontSize: "1rem" }}>Agentes ({withLoc.length})</h3>
          </div>

          <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto", padding: "12px" }}>
            <div className="stack" style={{ gap: "8px" }}>
              {withLoc.map(lender => (
                <motion.div
                  key={lender.id}
                  layoutId={lender.id}
                  onClick={() => handleSelect(lender)}
                  className={`mini-card ${selectedId === lender.id ? "selected-item" : ""}`}
                  whileHover={{ scale: 1.02 }}
                  style={{
                    padding: "12px",
                    borderRadius: "12px",
                    background: selectedId === lender.id ? "var(--primary-100)" : "var(--bg-surface)",
                    border: selectedId === lender.id ? "1px solid var(--accent-500)" : "1px solid transparent",
                    cursor: "pointer",
                    transition: "box-shadow 0.2s"
                  }}
                >
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <div className="row" style={{ gap: "10px" }}>
                      <div style={{ position: "relative" }}>
                        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--bg-body)", display: "grid", placeItems: "center", fontWeight: 700, fontSize: "0.8rem" }}>
                          {lender.fullName[0]}
                        </div>
                        <span className={`dot ${lender.isOnline ? "online" : "offline"}`} style={{ position: "absolute", bottom: -2, right: -2, border: "2px solid white" }} />
                      </div>
                      <div>
                        <p style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-main)" }}>{formatShortName(lender.fullName)}</p>
                        <div className="row" style={{ fontSize: "0.75rem", color: "var(--text-muted)", gap: 6 }}>
                          <span>{lender.zone || "Sin asignar"}</span>
                          {lender.batteryLevel !== undefined && (
                            <span style={{ color: getBatteryColor(lender.batteryLevel) }}> • {lender.batteryLevel}% Bat</span>
                          )}
                        </div>
                      </div>
                    </div>
                    {/* Status Icon */}
                    {lender.isOnline ? <Wifi size={14} className="text-success" /> : <WifiOff size={14} className="text-muted" />}
                  </div>
                </motion.div>
              ))}

              {withoutLoc.length > 0 && (
                <div style={{ marginTop: "16px" }}>
                  <p className="overline-text" style={{ padding: "0 8px" }}>Sin ubicación reciente ({withoutLoc.length})</p>
                  {withoutLoc.map(lender => (
                    <div key={lender.id} className="row" style={{ padding: "8px", opacity: 0.6 }}>
                      <AlertCircle size={14} className="text-secondary" />
                      <span style={{ fontSize: "0.85rem", marginLeft: 8 }}>{formatShortName(lender.fullName)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLocations;
