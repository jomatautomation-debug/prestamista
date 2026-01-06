import AdminDashboard from "./AdminDashboard";
import AdminLayout from "./AdminLayout";
import AdminLenders from "./AdminLenders";
import AdminClients from "./AdminClients";
import AdminLoans from "./AdminLoans";
import AdminLocations from "./AdminLocations";
import AdminReports from "./AdminReports";
import AdminSettings from "./AdminSettings";

export const AdminDashboardPage = () => (
  <AdminLayout>
    <AdminDashboard />
  </AdminLayout>
);

export const AdminLendersPage = () => (
  <AdminLayout>
    <AdminLenders />
  </AdminLayout>
);

export const AdminClientsPage = () => (
  <AdminLayout>
    <AdminClients />
  </AdminLayout>
);

export const AdminLoansPage = () => (
  <AdminLayout>
    <AdminLoans />
  </AdminLayout>
);

export const AdminLocationsPage = () => (
  <AdminLayout>
    <AdminLocations />
  </AdminLayout>
);

export const AdminReportsPage = () => (
  <AdminLayout>
    <AdminReports />
  </AdminLayout>
);

export const AdminSettingsPage = () => (
  <AdminLayout>
    <AdminSettings />
  </AdminLayout>
);
