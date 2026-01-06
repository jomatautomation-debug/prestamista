export class RankingLenderDto {
  lenderId!: string;
  totalPrestado!: string;
  totalCobrado!: string;
  saldoPendiente!: string;
  totalMora!: string;
  porcentajeMora!: number;
  clientesAtendidos!: number;
  prestamosActivos!: number;
  prestamosDefaulted!: number;
  cierresCorrectos!: number;
  cierresConDiferencia!: number;
  eficienciaCobro!: number;
  rankingScore!: number;
}
