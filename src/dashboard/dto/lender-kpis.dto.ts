export class LenderKpisDto {
  lenderId!: string;
  eficienciaCobro!: number;
  porcentajeMora!: number;
  promedioCobroDiario!: string;
  diasConCierreCorrecto!: number;
  diasConDiferencia!: number;
  rankingInterno!: number | null;
}
