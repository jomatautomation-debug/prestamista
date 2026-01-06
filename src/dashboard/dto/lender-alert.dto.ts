export type LenderAlertType =
  | 'CRITICAL_MORA'
  | 'MISSING_EVIDENCE'
  | 'GPS_REJECTED'
  | 'CLOSURE_PENDING'
  | 'CLOSURE_DIFF';

export type LenderAlertSeverity = 'info' | 'warning' | 'critical';

export class LenderAlertDto {
  type!: LenderAlertType;
  severity!: LenderAlertSeverity;
  message!: string;
  relatedId!: string | null;
  createdAt!: string;
}
