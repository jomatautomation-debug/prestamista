import { Injectable } from '@nestjs/common';

import { Role } from '../common/enums/role.enum';

export type DataConfidence = 'low' | 'medium' | 'high';

export interface RatioStats {
  paid: number;
  attempts: number;
}

export interface RouteScoringInput {
  loanStatus: 'active' | 'defaulted';
  daysOverdue: number;
  dueToday: boolean;
  zoneStats?: RatioStats | null;
  hourStats?: RatioStats | null;
  clientHistory?: RatioStats | null;
  remainingBalance: number;
  maxRemainingBalance: number;
  maxDaysOverdue: number;
  missedToday: boolean;
}

export interface RouteScoringResult {
  priority: number;
  routeScore: number;
  dataConfidence: DataConfidence;
  breakdown: {
    moraScore: number;
    zonaEfectivaScore: number;
    horaEfectivaScore: number;
    historialPagoScore: number;
    baseScore: number;
    fallbackMetricsCount: number;
    dataConfidence: DataConfidence;
    montoFactor: number;
    diasMoraFactor: number;
    missedTodayPenaltyApplied: boolean;
    fallbackPenaltyApplied: boolean;
  };
}

@Injectable()
export class RouteScoringService {
  private readonly fallbackValue = 0.4;

  shouldIncludeBreakdown(role: Role, debugRequested: boolean): boolean {
    return debugRequested && role === Role.Admin;
  }

  compute(input: RouteScoringInput): RouteScoringResult {
    const priority = this.resolvePriority(input.loanStatus, input.daysOverdue, input.dueToday);

    const { value: zonaEfectivaScore, usedFallback: zoneFallback } = this.clampRatio(
      input.zoneStats?.paid ?? 0,
      input.zoneStats?.attempts ?? 0,
    );
    const { value: horaEfectivaScore, usedFallback: hourFallback } = this.clampRatio(
      input.hourStats?.paid ?? 0,
      input.hourStats?.attempts ?? 0,
    );
    const { value: historialPagoScore, usedFallback: historyFallback } = this.clampRatio(
      input.clientHistory?.paid ?? 0,
      input.clientHistory?.attempts ?? 0,
    );

    const fallbackMetricsCount = [zoneFallback, hourFallback, historyFallback].filter(Boolean).length;
    const dataConfidence: DataConfidence = fallbackMetricsCount >= 2 ? 'low' : fallbackMetricsCount === 1 ? 'medium' : 'high';

    const moraScore = this.resolveMoraScore(priority);

    const baseScore = this.clamp(
      moraScore * 0.35 + zonaEfectivaScore * 0.25 + horaEfectivaScore * 0.2 + historialPagoScore * 0.2,
    );

    const montoFactor = this.clampRatioNumber(input.remainingBalance, input.maxRemainingBalance);
    const diasMoraFactor = this.clampRatioNumber(input.daysOverdue, input.maxDaysOverdue);

    let routeScore = this.clamp(baseScore * 0.55 + montoFactor * 0.3 + diasMoraFactor * 0.15);

    let fallbackPenaltyApplied = false;
    if (fallbackMetricsCount >= 2) {
      routeScore = Math.min(this.clamp(routeScore * 0.85), 0.5);
      fallbackPenaltyApplied = true;
    }

    let missedTodayPenaltyApplied = false;
    if (input.missedToday) {
      routeScore = this.clamp(routeScore * 0.7);
      missedTodayPenaltyApplied = true;
    }

    return {
      priority,
      routeScore,
      dataConfidence,
      breakdown: {
        moraScore,
        zonaEfectivaScore,
        horaEfectivaScore,
        historialPagoScore,
        baseScore,
        fallbackMetricsCount,
        dataConfidence,
        montoFactor,
        diasMoraFactor,
        missedTodayPenaltyApplied,
        fallbackPenaltyApplied,
      },
    };
  }

  private resolvePriority(loanStatus: 'active' | 'defaulted', daysOverdue: number, dueToday: boolean): number {
    if (loanStatus === 'defaulted') return 0;
    if (daysOverdue > 0) return 1;
    if (dueToday) return 2;
    return 3;
  }

  private resolveMoraScore(priority: number): number {
    if (priority === 0) return 1;
    if (priority === 1) return 0.8;
    if (priority === 2) return 0.6;
    return 0.3;
  }

  private clampRatio(numerator: number, denominator: number): { value: number; usedFallback: boolean } {
    if (!denominator || Number.isNaN(numerator) || Number.isNaN(denominator)) {
      return { value: this.fallbackValue, usedFallback: true };
    }
    return { value: this.clamp(numerator / denominator), usedFallback: false };
  }

  private clampRatioNumber(numerator: number, denominator: number): number {
    if (!denominator || Number.isNaN(numerator) || Number.isNaN(denominator)) return 0;
    return this.clamp(numerator / denominator);
  }

  private clamp(value: number): number {
    if (!Number.isFinite(value)) return 0;
    if (value < 0) return 0;
    if (value > 1) return 1;
    return value;
  }
}
