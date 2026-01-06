const AdminReports = () => {
  return (
    <div className="stack">
      <div className="card hero-card">
        <div>
          <p className="header-overline">Módulo</p>
          <h2 className="header-title">Reportes</h2>
          <p className="muted-text">Descarga estados financieros, cierres diarios y métricas clave.</p>
        </div>
        <div className="chip-row">
          <span className="chip chip-muted">Exportar CSV</span>
          <span className="chip chip-muted">Reportes PDF</span>
          <span className="chip chip-muted">Programar envíos</span>
        </div>
      </div>

      <div className="grid two-grid">
        <div className="card">
          <div className="card-header">
            <h3>Reportes rápidos</h3>
          </div>
          <ul className="quick-list">
            <li>
              <div>
                <p className="profile-name">Cierre diario</p>
                <p className="muted-text">Resumen de cobros y diferencias</p>
              </div>
              <button className="outline" type="button">Descargar</button>
            </li>
            <li>
              <div>
                <p className="profile-name">Cartera</p>
                <p className="muted-text">Saldo pendiente y mora</p>
              </div>
              <button className="outline" type="button">Descargar</button>
            </li>
            <li>
              <div>
                <p className="profile-name">Prestamistas</p>
                <p className="muted-text">Rendimiento individual</p>
              </div>
              <button className="outline" type="button">Descargar</button>
            </li>
          </ul>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Programar envíos</h3>
            <span className="pill muted">Próximo</span>
          </div>
          <div className="empty">Configura envíos automáticos de reportes cuando el backend esté disponible.</div>
        </div>
      </div>
    </div>
  );
};

export default AdminReports;
