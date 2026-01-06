export class DashboardOverviewDto {
  totalPrestado!: string;
  totalCobrado!: string;
  saldoPendiente!: string;
  totalMora!: string;
  diferenciasCierre!: string;
  clientesActivos!: number;
  clientesReview!: number;
  clientesBlacklist!: number;
  prestamosActivos!: number;
  prestamosCerrados!: number;
  prestamosDefaulted!: number;
}
