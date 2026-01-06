export class RouteTodayItemDto {
  loanId!: string;
  loanStatus!: 'active' | 'defaulted';
  clientId!: string;
  clientName!: string;
  lat!: number;
  lon!: number;
  geohash!: string;
  totalDue!: string;
  totalPaid!: string;
  cuotaHoy!: string | null;
  montoCuota!: string | null;
  saldoPendiente!: string;
  prioridad!: number;
  estadoHoy!: 'pending' | 'paid' | 'missed';
  evidenciaRequerida!: boolean;
  installmentsTotal?: number;
  installmentsPaid?: number;
  nextDueDate?: string | null;
  frequency?: 'daily' | 'weekly' | 'fixed';
  routeScore?: number;
  dataConfidence?: 'low' | 'medium' | 'high';
  breakdown?: {
    moraScore: number;
    zonaEfectivaScore: number;
    horaEfectivaScore: number;
    historialPagoScore: number;
    baseScore?: number;
    montoFactor?: number;
    diasMoraFactor?: number;
    fallbackMetricsCount?: number;
    dataConfidence?: 'low' | 'medium' | 'high';
    missedTodayPenaltyApplied?: boolean;
    fallbackPenaltyApplied?: boolean;
  };
}
