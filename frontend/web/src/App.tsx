import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import ActivateAccount from "./ActivateAccount";
import Login from "./Login";
import { useAuthStore, type Role } from "./useAuthStore";
import {
  AdminClientsPage,
  AdminDashboardPage,
  AdminLendersPage,
  AdminLoansPage,
  AdminLocationsPage,
  AdminReportsPage,
  AdminSettingsPage,
} from "./admin/adminRoutes";

const CenterMessage = ({ title, body }: { title: string; body: string }) => (
  <div className="app-shell">
    <div className="card">
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  </div>
);

const RoleMismatch = ({ role }: { role: Role }) => (
  <CenterMessage
    title="Acceso limitado"
    body={role === "admin" ? "Esta sección es solo para administradores." : "Esta sección es solo para cobradores."}
  />
);

const LenderUnsupported = () => {
  const { logout } = useAuthStore();
  const onLogout = () => { void logout(); };
  return (
    <div className="app-shell">
      <div className="card">
        <h2>Usa la app móvil</h2>
        <p>La experiencia de prestamistas vive en la app móvil. Cierra sesión para iniciar en tu dispositivo.</p>
        <button onClick={onLogout} className="outline">Cerrar sesión</button>
      </div>
    </div>
  );
};

const Protected = ({ children, role }: { children: JSX.Element; role?: Role }) => {
  const { isAuthenticated, user, bootstrapped } = useAuthStore();
  if (!bootstrapped) return <CenterMessage title="Cargando" body="Validando sesión..." />;
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <RoleMismatch role={role} />;
  return children;
};

function App() {
  const { isAuthenticated, user, bootstrap, bootstrapped } = useAuthStore();

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);
  const defaultTarget = user ? (user.role === "admin" ? "/admin/dashboard" : "/lender/home") : "/login";

  if (!bootstrapped) return <CenterMessage title="Cargando" body="Preparando aplicación..." />;

  return (
    <Routes>
      <Route path="/" element={<Navigate to={defaultTarget} replace />} />
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to={defaultTarget} replace />} />
      <Route path="/activate" element={!isAuthenticated ? <ActivateAccount /> : <Navigate to={defaultTarget} replace />} />
      <Route
        path="/admin/dashboard"
        element={
          <Protected role="admin">
            <AdminDashboardPage />
          </Protected>
        }
      />
      <Route
        path="/admin/prestamistas"
        element={
          <Protected role="admin">
            <AdminLendersPage />
          </Protected>
        }
      />
      <Route
        path="/admin/clientes"
        element={
          <Protected role="admin">
            <AdminClientsPage />
          </Protected>
        }
      />
      <Route
        path="/admin/prestamos"
        element={
          <Protected role="admin">
            <AdminLoansPage />
          </Protected>
        }
      />
      <Route
        path="/admin/ubicaciones"
        element={
          <Protected role="admin">
            <AdminLocationsPage />
          </Protected>
        }
      />
      <Route
        path="/admin/reportes"
        element={
          <Protected role="admin">
            <AdminReportsPage />
          </Protected>
        }
      />
      <Route
        path="/admin/configuracion"
        element={
          <Protected role="admin">
            <AdminSettingsPage />
          </Protected>
        }
      />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route
        path="/lender/home"
        element={
          <Protected role="lender">
            <LenderUnsupported />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to={defaultTarget} replace />} />
    </Routes>
  );
}

export default App;
