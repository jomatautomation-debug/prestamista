import { RankingLender } from "./types";
import { formatCurrency, formatPercent, safeNumber } from "./utils";

type Props = {
  ranking: RankingLender[];
  loading: boolean;
};

const badge = (score: number, index: number) => {
  if (index === 0) return <span className="badge success">🏆 Top 1</span>;
  if (index < 3 || score >= 0.2) return <span className="badge success">🟢 Top</span>;
  if (score >= -0.1) return <span className="badge warn">🟡 Medio</span>;
  return <span className="badge danger">🔴 Bajo</span>;
};

const AdminRanking = ({ ranking, loading }: Props) => {
  const sorted = [...ranking].sort((a, b) => b.rankingScore - a.rankingScore);

  const riskClass = (item: RankingLender) => {
    if ((item.cierresConDiferencia ?? 0) > 0 || item.porcentajeMora >= 0.25) return "row-danger";
    if (item.eficienciaCobro >= 0.9 && item.porcentajeMora < 0.1) return "row-success";
    return undefined;
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3>Ranking de prestamistas</h3>
        {loading && <span className="pill muted">Cargando</span>}
      </div>
      {loading ? (
        <div className="skeleton-block" />
      ) : sorted.length === 0 ? (
        <div className="empty">Sin actividad</div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Prestamista</th>
                <th>Total cobrado</th>
                <th>% Mora</th>
                <th>Eficiencia</th>
                <th>Score</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((item, idx) => (
                <tr key={item.lenderId} className={riskClass(item) ?? (idx === 0 ? "row-highlight" : undefined)}>
                  <td>{idx + 1}</td>
                  <td>{item.lenderId}</td>
                  <td>{formatCurrency(safeNumber(item.totalCobrado))}</td>
                  <td>{formatPercent(item.porcentajeMora)}</td>
                  <td>{formatPercent(item.eficienciaCobro)}</td>
                  <td>{safeNumber(item.rankingScore).toFixed(2)}</td>
                  <td>{badge(item.rankingScore, idx)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminRanking;
