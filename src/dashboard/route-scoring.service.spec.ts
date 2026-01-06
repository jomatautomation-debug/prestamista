import { Role } from '../common/enums/role.enum';
import { RouteScoringService, RouteScoringInput } from './route-scoring.service';

describe('RouteScoringService', () => {
  const service = new RouteScoringService();

  const baseInput = (overrides: Partial<RouteScoringInput> = {}): RouteScoringInput => ({
    loanStatus: 'active',
    daysOverdue: 0,
    dueToday: false,
    zoneStats: { paid: 1, attempts: 1 },
    hourStats: { paid: 1, attempts: 1 },
    clientHistory: { paid: 1, attempts: 1 },
    remainingBalance: 50,
    maxRemainingBalance: 100,
    maxDaysOverdue: 10,
    missedToday: false,
    ...overrides,
  });

  it('prioritizes defaulted before overdue', () => {
    const defaulted = service.compute(baseInput({ loanStatus: 'defaulted', daysOverdue: 5 }));
    const overdue = service.compute(baseInput({ daysOverdue: 3 }));

    expect(defaulted.priority).toBe(0);
    expect(overdue.priority).toBe(1);
    expect(defaulted.priority).toBeLessThan(overdue.priority);
  });

  it('boosts larger remaining balance in routeScore', () => {
    const lowBalance = service.compute(baseInput({ remainingBalance: 40, maxRemainingBalance: 100 }));
    const highBalance = service.compute(baseInput({ remainingBalance: 100, maxRemainingBalance: 100 }));

    expect(highBalance.routeScore).toBeGreaterThan(lowBalance.routeScore);
  });

  it('keeps routeScore within [0,1]', () => {
    const result = service.compute(
      baseInput({
        zoneStats: { paid: 100, attempts: 1 },
        hourStats: { paid: 100, attempts: 1 },
        clientHistory: { paid: 100, attempts: 1 },
        remainingBalance: 1_000_000,
        maxRemainingBalance: 1_000_000,
        maxDaysOverdue: 365,
        daysOverdue: 365,
      }),
    );

    expect(result.routeScore).toBeGreaterThanOrEqual(0);
    expect(result.routeScore).toBeLessThanOrEqual(1);
  });

  it('caps fallback-heavy scores and applies penalty', () => {
    const result = service.compute(
      baseInput({
        zoneStats: { paid: 0, attempts: 0 },
        hourStats: { paid: 0, attempts: 0 },
        clientHistory: { paid: 0, attempts: 0 },
        remainingBalance: 100,
        maxRemainingBalance: 100,
        daysOverdue: 10,
        maxDaysOverdue: 10,
      }),
    );

    expect(result.breakdown.fallbackPenaltyApplied).toBe(true);
    expect(result.routeScore).toBeLessThanOrEqual(0.5);
  });

  it('penalizes missed attempts within the day', () => {
    const clean = service.compute(baseInput({ missedToday: false }));
    const missed = service.compute(baseInput({ missedToday: true }));

    expect(missed.routeScore).toBeLessThan(clean.routeScore);
    expect(missed.breakdown.missedTodayPenaltyApplied).toBe(true);
  });

  it('exposes breakdown only for admin when requested', () => {
    expect(service.shouldIncludeBreakdown(Role.Admin, true)).toBe(true);
    expect(service.shouldIncludeBreakdown(Role.Lender, true)).toBe(false);
    expect(service.shouldIncludeBreakdown(Role.Admin, false)).toBe(false);
  });
});
