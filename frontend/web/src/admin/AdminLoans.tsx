const AdminLoans = () => {
  return (
    <div className="stack">
      <div className="card hero-card">
        <div>
          <p className="header-overline">Módulo</p>
          <h2 className="header-title">Préstamos</h2>
          <p className="muted-text">Monitorea originaciones, estados y cartera con una vista clara.</p>
        </div>
        <div className="chip-row">
          <span className="chip chip-muted">Originaciones hoy: —</span>
          <span className="chip chip-muted">En mora: —</span>
          <span className="chip chip-muted">Cerrados: —</span>
        </div>
      </div>

      <div className="grid two-grid">
        <div className="card">
          <div className="card-header">
            <h3>Estado de la cartera</h3>
            <span className="chip chip-info">Actualizado</span>
          </div>
          <div className="skeleton-block" />
          <p className="muted-text">Conecta esta vista con el endpoint de cartera cuando esté disponible.</p>
        </div>
        <div className="card">
          <div className="card-header">
            <h3>Calendario de cobros</h3>
            <span className="chip chip-muted">Agenda</span>
          </div>
          <div className="empty">Próximamente agenda visual de cobros.</div>
        </div>
      </div>
    </div>
  );
};

export default AdminLoans;
