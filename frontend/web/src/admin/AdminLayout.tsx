import { ReactNode, useMemo, useState, useEffect } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../useAuthStore";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Map,
  FileText,
  Settings,
  LogOut,
  Smartphone,
  Globe,
  UserCircle,
  Moon,
  Sun,
  Menu,
  ChevronLeft,
  ChevronRight,
  Search,
  Command
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import CommandPalette from "../components/CommandPalette";
import NotificationCenter from "../components/NotificationCenter";
import Breadcrumbs from "../components/Breadcrumbs";
import { GlobalLoader } from "../components/Loaders";

import { SessionTimeoutHandler } from "../components/SessionTimeout";

interface Props {
  children?: ReactNode;
}

const AdminLayout = ({ children }: Props) => {
  const logout = useAuthStore((s) => s.logout);
  const location = useLocation();
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [showPalette, setShowPalette] = useState(false);

  useEffect(() => {
    // Load theme
    const saved = localStorage.getItem("theme");
    const preferDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (saved === "light") {
      setIsDark(false);
      document.body.setAttribute("data-theme", "light");
    } else {
      setIsDark(true);
      document.body.setAttribute("data-theme", "dark");
    }

    // Command K listener
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowPalette(true);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);

  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.body.setAttribute("data-theme", next ? "dark" : "light");
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  const navItems = useMemo(() => [
    { to: "/admin", icon: LayoutDashboard, label: "Dashboard", end: true },
    { to: "/admin/lenders", icon: Users, label: "Prestamistas" },
    { to: "/admin/clients", icon: UserCircle, label: "Clientes" },
    { to: "/admin/locations", icon: Map, label: "Mapa en Vivo" },
    { to: "/admin/reports", icon: FileText, label: "Reportes" },
    { to: "/admin/settings", icon: Settings, label: "Configuración" },
  ], []);

  const sidebarWidth = collapsed ? "80px" : "260px";

  return (
    <div className="admin-shell">
      <GlobalLoader />
      <SessionTimeoutHandler />
      <CommandPalette isOpen={showPalette} onClose={() => setShowPalette(false)} />

      {/* SIDEBAR */}
      <aside className="admin-sidebar" style={{ width: sidebarWidth, transition: "width 0.3s cubic-bezier(0.4, 0, 0.2, 1)" }}>
        <div className="sidebar-header row" style={{ justifyContent: collapsed ? "center" : "flex-start", padding: "24px", height: "80px" }}>
          {/* Logo Section */}
          <div className="row" style={{ gap: 12, flex: 1, justifyContent: collapsed ? "center" : "flex-start" }}>
            <div style={{ padding: 8, background: "var(--accent-600)", borderRadius: 8, color: "white", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Globe size={20} />
            </div>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{ fontSize: "1.1rem", fontWeight: 700, letterSpacing: "-0.02em" }}
              >
                Presta<span style={{ color: "#60a5fa" }}>Manager</span>
              </motion.span>
            )}
          </div>
        </div>

        <nav className="sidebar-nav custom-scrollbar" style={{ flex: 1, padding: "0 12px" }}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
              style={{ justifyContent: collapsed ? "center" : "flex-start" }}
              title={collapsed ? item.label : ""}
            >
              <item.icon size={20} className="nav-icon" style={{ marginRight: collapsed ? 0 : 12 }} />
              {!collapsed && <span className="nav-label">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer" style={{ padding: "16px 12px" }}>
          <button
            className="nav-item logout"
            onClick={logout}
            style={{ justifyContent: collapsed ? "center" : "flex-start", marginBottom: 16 }}
          >
            <LogOut size={20} style={{ marginRight: collapsed ? 0 : 12 }} />
            {!collapsed && <span>Cerrar Sesión</span>}
          </button>

          <button
            className="collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: "10px",
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8,
              cursor: "pointer",
              color: "var(--text-muted)",
              transition: "all 0.2s"
            }}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-content" style={{ marginLeft: sidebarWidth, width: `calc(100% - ${sidebarWidth})`, transition: "margin-left 0.3s, width 0.3s" }}>

        {/* HEADER */}
        <header className="admin-header glass-panel row" style={{ justifyContent: "space-between", marginBottom: 24, borderRadius: 16 }}>
          <div className="row" style={{ gap: 16 }}>
            <button
              className="search-trigger row"
              onClick={() => setShowPalette(true)}
              style={{
                background: "var(--bg-body)",
                border: "1px solid var(--border-subtle)",
                padding: "8px 12px",
                borderRadius: "8px",
                color: "var(--text-muted)",
                minWidth: "240px",
                cursor: "pointer"
              }}
            >
              <Search size={14} style={{ marginRight: 8 }} />
              <span style={{ fontSize: "0.85rem", flex: 1, textAlign: "left" }}>Buscar...</span>
              <div className="row" style={{ gap: 4, opacity: 0.6 }}>
                <Command size={10} />
                <span style={{ fontSize: "0.7rem", fontWeight: 700 }}>K</span>
              </div>
            </button>
          </div>

          <div className="row" style={{ gap: 16 }}>
            <div className="row theme-toggle" onClick={toggleTheme} style={{ cursor: "pointer", padding: 8, borderRadius: 8, background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
              {isDark ? <Moon size={18} className="text-secondary" /> : <Sun size={18} className="text-warning" />}
            </div>

            <NotificationCenter />

            <div className="row" style={{ gap: 12, paddingLeft: 12, borderLeft: "1px solid var(--border-subtle)" }}>
              <div className="avatar" style={{ width: 36, height: 36, fontSize: "0.9rem" }}>A</div>
              <div className="user-info">
                <p className="name" style={{ fontSize: "0.9rem" }}>Admin</p>
                <p className="role" style={{ fontSize: "0.75rem" }}>Superusuario</p>
              </div>
            </div>
          </div>
        </header>

        <Breadcrumbs />

        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="page-content"
            style={{ position: "relative", minHeight: "80vh" }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

export default AdminLayout;
