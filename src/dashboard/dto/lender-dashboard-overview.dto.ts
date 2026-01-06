export class LenderDashboardOverviewDto {
  lenderId!: string;
  fecha!: string;
  totalCobradoHoy!: string;
  pagosHoy!: number;
  pagosFallidosHoy!: number;
  saldoPendienteTotal!: string;
  clientesEnMora!: number;
  cierreEstadoHoy!: 'open' | 'closed' | 'none';
  diferenciaCierreHoy!: string | null;
  objetivoDia?: string | null;
}
