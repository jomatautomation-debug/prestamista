import { RankingLender } from "./types";
import { formatPercent } from "./utils";

type Props = {
  ranking: RankingLender[];
  loading: boolean;
};

const riskColor = (item: RankingLender) => {
  if ((item.cierresConDiferencia ?? 0) > 0 || item.porcentajeMora >= 0.25) return "danger";
  if (item.eficienciaCobro >= 0.9 && item.porcentajeMora < 0.1) return "success";
  return "warn";
};

const AdminAlertsPanel = ({ ranking, loading }: Props) => {
  const riskRows = ranking
    .filter(
      (r) => r.porcentajeMora >= 0.2 || (r.cierresConDiferencia ?? 0) > 0 || (r.cierresCorrectos ?? 0) === 0,
    )
    .sort((a, b) => b.porcentajeMora - a.porcentajeMora);

  return (
    <div className="card alerts-card">
      <div className="card-header">
        <div>
          <p className="header-overline">Operaciones</p>
          <h3>Alertas del día</h3>
        </div>
        {loading && <span className="pill muted">Cargando</span>}
      </div>
      {loading ? (
        <div className="skeleton-block" />
      ) : riskRows.length === 0 ? (
        <div className="empty">Todo en orden. No hay alertas hoy.</div>
      ) : (
        <div className="alert-list">
          {riskRows.map((item) => (
            <div key={item.lenderId} className="alert-row">
              <div>
                <p className="profile-name">{item.lenderId}</p>
                <p className="muted-text">{formatPercent(item.porcentajeMora)} mora · {item.cierresConDiferencia ?? 0} cierres con diferencia</p>
              </div>
              <span className={`badge ${riskColor(item)}`}>
                {riskColor(item) === "danger" ? "Revisar" : riskColor(item) === "success" ? "Sano" : "Observar"}
              </span>
            </div>
          ))}
        </div>
      )}
      <p className="muted-text">Los rechazos GPS se mostrarán cuando el backend expose el dato.</p>
    </div>
  );
};

export default AdminAlertsPanel;
