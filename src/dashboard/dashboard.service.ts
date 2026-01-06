import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Decimal from 'decimal.js';
import { Repository } from 'typeorm';

import { DailyClosure } from '../daily-closures/daily-closure.entity';
import { Client } from '../clients/client.entity';
import { Loan } from '../loans/loan.entity';
import { Payment } from '../payments/payment.entity';
import { AuditService } from '../audit/audit.service';
import { Role } from '../common/enums/role.enum';
import { DashboardOverviewDto } from './dto/dashboard-overview.dto';
import { LenderDashboardOverviewDto } from './dto/lender-dashboard-overview.dto';
import { LenderAlertDto } from './dto/lender-alert.dto';
import { LenderKpisDto } from './dto/lender-kpis.dto';
import { RankingLenderDto } from './dto/ranking-lender.dto';
import { RouteTodayItemDto } from './dto/route-today-item.dto';
import { RouteScoringService } from './route-scoring.service';

const BUSINESS_TIMEZONE = process.env.BUSINESS_TIMEZONE || 'America/Bogota';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Loan) private readonly loansRepo: Repository<Loan>,
    @InjectRepository(Payment) private readonly paymentsRepo: Repository<Payment>,
    @InjectRepository(Client) private readonly clientsRepo: Repository<Client>,
    @InjectRepository(DailyClosure) private readonly closuresRepo: Repository<DailyClosure>,
    private readonly auditService: AuditService,
    private readonly routeScoringService: RouteScoringService,
  ) {}

  async getOverview(): Promise<DashboardOverviewDto> {
    const today = this.formatDateInTimezone(new Date());

    const [loanAgg, paymentAgg, closureAgg, clientCounts, loanCounts, moraRow] = await Promise.all([
      this.loansRepo.createQueryBuilder('l').select('COALESCE(SUM(l.principal), 0)', 'sum').getRawOne(),
      this.paymentsRepo
        .createQueryBuilder('p')
        .select("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0)", 'sum')
        .getRawOne(),
      this.closuresRepo
        .createQueryBuilder('c')
        .select('COALESCE(SUM(c.difference), 0)', 'sum')
        .getRawOne(),
      this.clientsRepo
        .createQueryBuilder('c')
        .select("COALESCE(SUM(CASE WHEN c.status = 'active' THEN 1 ELSE 0 END), 0)", 'active')
        .addSelect("COALESCE(SUM(CASE WHEN c.status = 'review' THEN 1 ELSE 0 END), 0)", 'review')
        .addSelect('COALESCE(SUM(CASE WHEN c."blacklistFlag" = true THEN 1 ELSE 0 END), 0)', 'blacklist')
        .getRawOne(),
      this.loansRepo
        .createQueryBuilder('l')
        .select("COALESCE(SUM(CASE WHEN l.status = 'active' THEN 1 ELSE 0 END), 0)", 'active')
        .addSelect("COALESCE(SUM(CASE WHEN l.status = 'closed' THEN 1 ELSE 0 END), 0)", 'closed')
        .addSelect("COALESCE(SUM(CASE WHEN l.status = 'defaulted' THEN 1 ELSE 0 END), 0)", 'defaulted')
        .getRawOne(),
      this.buildMoraQuery(today),
    ]);

    const totalPrestado = new Decimal(loanAgg?.sum ?? 0);
    const totalCobrado = new Decimal(paymentAgg?.sum ?? 0);
    const saldoPendiente = totalPrestado.minus(totalCobrado);
    const diferenciasCierre = new Decimal(closureAgg?.sum ?? 0);
    const totalMora = new Decimal(moraRow?.moraSum ?? 0);

    return {
      totalPrestado: totalPrestado.toFixed(2),
      totalCobrado: totalCobrado.toFixed(2),
      saldoPendiente: saldoPendiente.toFixed(2),
      totalMora: totalMora.toFixed(2),
      diferenciasCierre: diferenciasCierre.toFixed(2),
      clientesActivos: Number(clientCounts?.active ?? 0),
      clientesReview: Number(clientCounts?.review ?? 0),
      clientesBlacklist: Number(clientCounts?.blacklist ?? 0),
      prestamosActivos: Number(loanCounts?.active ?? 0),
      prestamosCerrados: Number(loanCounts?.closed ?? 0),
      prestamosDefaulted: Number(loanCounts?.defaulted ?? 0),
    };
  }

  async getLenderRanking(from?: string, to?: string): Promise<RankingLenderDto[]> {
    const fromDate = from ? this.parseDate(from) : undefined;
    const toDate = to ? this.parseDate(to) : undefined;

    const loansBase = this.loansRepo
      .createQueryBuilder('l')
      .select('l."lenderId"', 'lenderId')
      .addSelect('COALESCE(SUM(l.principal), 0)', 'totalPrestado')
      .addSelect('COALESCE(SUM(l."totalDue"), 0)', 'totalEsperado')
      .addSelect('COALESCE(COUNT(DISTINCT l."clientId"), 0)', 'clientesAtendidos')
      .addSelect("COALESCE(SUM(CASE WHEN l.status = 'active' THEN 1 ELSE 0 END), 0)", 'prestamosActivos')
      .addSelect("COALESCE(SUM(CASE WHEN l.status = 'defaulted' THEN 1 ELSE 0 END), 0)", 'prestamosDefaulted')
      .groupBy('l."lenderId"');

    if (fromDate) {
      loansBase.andWhere('DATE(timezone(:tz, l."createdAt")) >= :fromDate', { tz: BUSINESS_TIMEZONE, fromDate });
    }
    if (toDate) {
      loansBase.andWhere('DATE(timezone(:tz, l."createdAt")) <= :toDate', { tz: BUSINESS_TIMEZONE, toDate });
    }

    const paymentsSub = this.paymentsRepo
      .createQueryBuilder('p')
      .select('p."lenderId"', 'lenderId')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0)", 'totalCobrado')
      .groupBy('p."lenderId"');
    if (fromDate) {
      paymentsSub.andWhere('DATE(timezone(:tz, p."createdAt")) >= :fromDate', { tz: BUSINESS_TIMEZONE, fromDate });
    }
    if (toDate) {
      paymentsSub.andWhere('DATE(timezone(:tz, p."createdAt")) <= :toDate', { tz: BUSINESS_TIMEZONE, toDate });
    }

    const closuresSub = this.closuresRepo
      .createQueryBuilder('c')
      .select('c."lenderId"', 'lenderId')
      .addSelect('COALESCE(SUM(c.difference), 0)', 'diffSum')
      .addSelect("COALESCE(SUM(CASE WHEN c.difference = 0 THEN 1 ELSE 0 END), 0)", 'cierresCorrectos')
      .addSelect("COALESCE(SUM(CASE WHEN c.difference <> 0 THEN 1 ELSE 0 END), 0)", 'cierresConDiferencia')
      .groupBy('c."lenderId"');
    if (fromDate) {
      closuresSub.andWhere('c.date >= :fromDate', { fromDate });
    }
    if (toDate) {
      closuresSub.andWhere('c.date <= :toDate', { toDate });
    }

    const moraSub = this.buildMoraPerLenderQuery(fromDate, toDate);

    const rows = await loansBase
      .leftJoin(`(${paymentsSub.getQuery()})`, 'pagg', '"pagg"."lenderId" = l."lenderId"')
      .leftJoin(`(${closuresSub.getQuery()})`, 'cagg', '"cagg"."lenderId" = l."lenderId"')
      .leftJoin(`(${moraSub.getQuery()})`, 'magg', '"magg"."lenderId" = l."lenderId"')
      .setParameters({ ...paymentsSub.getParameters(), ...closuresSub.getParameters(), ...moraSub.getParameters() })
      .getRawMany<{
        lenderId: string;
        totalPrestado: string;
        totalEsperado: string;
        clientesAtendidos: string;
        prestamosActivos: string;
        prestamosDefaulted: string;
        totalCobrado: string | null;
        diffSum: string | null;
        cierresCorrectos: string | null;
        cierresConDiferencia: string | null;
        moraSum: string | null;
      }>();

    const results: RankingLenderDto[] = rows.map((row) => {
      const totalPrestado = new Decimal(row.totalPrestado ?? 0);
      const totalEsperado = new Decimal(row.totalEsperado ?? 0);
      const totalCobrado = new Decimal(row.totalCobrado ?? 0);
      const saldoPendiente = totalPrestado.minus(totalCobrado);
      const totalMora = new Decimal(row.moraSum ?? 0);

      const porcentajeMora = totalPrestado.gt(0)
        ? totalMora.div(totalPrestado).toNumber()
        : 0;
      const eficienciaCobro = totalEsperado.gt(0)
        ? totalCobrado.div(totalEsperado).toNumber()
        : 0;

      const cierresCorrectos = Number(row.cierresCorrectos ?? 0);
      const cierresConDiferencia = Number(row.cierresConDiferencia ?? 0);

      const rankingScore =
        eficienciaCobro * 0.4 -
        porcentajeMora * 0.3 -
        cierresConDiferencia * 0.2 +
        cierresCorrectos * 0.1;

      return {
        lenderId: row.lenderId,
        totalPrestado: totalPrestado.toFixed(2),
        totalCobrado: totalCobrado.toFixed(2),
        saldoPendiente: saldoPendiente.toFixed(2),
        totalMora: totalMora.toFixed(2),
        porcentajeMora,
        clientesAtendidos: Number(row.clientesAtendidos ?? 0),
        prestamosActivos: Number(row.prestamosActivos ?? 0),
        prestamosDefaulted: Number(row.prestamosDefaulted ?? 0),
        cierresCorrectos,
        cierresConDiferencia,
        eficienciaCobro,
        rankingScore,
      };
    });

    return results.sort((a, b) => b.rankingScore - a.rankingScore);
  }

  private async buildMoraQuery(today: string): Promise<{ moraSum: string | null }> {
    const row = await this.loansRepo
      .createQueryBuilder('l')
      .leftJoin(
        (qb) =>
          qb
            .select('p."loanId"', 'loanId')
            .addSelect('COALESCE(SUM(p.amount), 0)', 'paidSum')
            .from(Payment, 'p')
            .where("p.status = 'paid'")
            .groupBy('p."loanId"'),
        'lp',
        '"lp"."loanId" = l.id',
      )
      .where(
        "(l.status = 'defaulted') OR (l.status = 'active' AND EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(l.schedule, '[]'::jsonb)) elem WHERE (elem->>'dueDate')::date < :today))",
        { today },
      )
        .select('COALESCE(SUM((l."totalDue")::numeric - COALESCE(lp."paidSum", 0)), 0)', 'moraSum')
        .getRawOne<{ moraSum: string | null }>();

      return row ?? { moraSum: '0' };
  }

  async getLenderOverview(lenderId: string): Promise<LenderDashboardOverviewDto> {
    const today = this.formatDateInTimezone(new Date());

    const paymentsAgg = await this.paymentsRepo
      .createQueryBuilder('p')
      .select("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0)", 'totalCobrado')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN 1 ELSE 0 END), 0)", 'pagosHoy')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'missed' THEN 1 ELSE 0 END), 0)", 'pagosFallidosHoy')
      .where('p."lenderId" = :lenderId', { lenderId })
      .andWhere('DATE(timezone(:tz, p."createdAt")) = :today', { tz: BUSINESS_TIMEZONE, today })
      .getRawOne<{
        totalCobrado: string | null;
        pagosHoy: string | null;
        pagosFallidosHoy: string | null;
      }>();

    const pendingRow = await this.loansRepo
      .createQueryBuilder('l')
      .leftJoin(
        (qb) =>
          qb
            .select('p."loanId"', 'loanId')
            .addSelect('COALESCE(SUM(CASE WHEN p.status = \'paid\' THEN p.amount ELSE 0 END), 0)', 'paidSum')
            .from(Payment, 'p')
            .groupBy('p."loanId"'),
        'lp',
        '"lp"."loanId" = l.id',
      )
      .where('l."lenderId" = :lenderId', { lenderId })
      .andWhere("l.status IN ('active','defaulted')")
      .select('COALESCE(SUM(GREATEST((l."totalDue")::numeric - COALESCE(lp."paidSum", 0), 0)), 0)', 'pending')
      .getRawOne<{ pending: string | null }>();

    const moraClientsRow = await this.loansRepo
      .createQueryBuilder('lm')
      .where('lm."lenderId" = :lenderId', { lenderId })
      .andWhere(
        "(lm.status = 'defaulted') OR (lm.status = 'active' AND EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(lm.schedule, '[]'::jsonb)) elem WHERE (elem->>'dueDate')::date < :today))",
        { today },
      )
      .select('COALESCE(COUNT(DISTINCT lm."clientId"), 0)', 'clientesEnMora')
      .getRawOne<{ clientesEnMora: string | null }>();

    const closureRow = await this.closuresRepo
      .createQueryBuilder('c')
      .where('c."lenderId" = :lenderId', { lenderId })
      .andWhere('c.date = :today', { today })
      .select('c.status', 'status')
      .addSelect('c.difference', 'difference')
      .getRawOne<{ status: string | null; difference: string | null }>();

    const totalCobradoHoy = new Decimal(paymentsAgg?.totalCobrado ?? 0);
    const saldoPendienteTotal = new Decimal(pendingRow?.pending ?? 0);

    return {
      lenderId,
      fecha: today,
      totalCobradoHoy: totalCobradoHoy.toFixed(2),
      pagosHoy: Number(paymentsAgg?.pagosHoy ?? 0),
      pagosFallidosHoy: Number(paymentsAgg?.pagosFallidosHoy ?? 0),
      saldoPendienteTotal: saldoPendienteTotal.toFixed(2),
      clientesEnMora: Number(moraClientsRow?.clientesEnMora ?? 0),
      cierreEstadoHoy: closureRow?.status ? (closureRow.status as 'open' | 'closed') : 'open',
      diferenciaCierreHoy: closureRow?.difference ? new Decimal(closureRow.difference).toFixed(2) : null,
      objetivoDia: null,
    };
  }

  async getLenderRouteToday(
    actor: { id: string; role: Role },
    debug = false,
    requestMeta?: { ip?: string | null; deviceId?: string | null },
  ): Promise<RouteTodayItemDto[]> {
    const lenderId = actor.id;
    const today = this.formatDateInTimezone(new Date());
    const todayUtc = this.toUtcDate(today);

    const includeBreakdown = this.routeScoringService.shouldIncludeBreakdown(actor.role, debug);
    if (includeBreakdown) {
      await this.auditService.log({
        actorId: actor.id,
        role: actor.role,
        action: 'route_debug_used',
        entity: 'dashboard_route',
        entityId: lenderId,
        metadata: { debug: true },
        ip: requestMeta?.ip ?? null,
        deviceId: requestMeta?.deviceId ?? null,
      });
    }

    // Payments of today per client for status derivation
    const todayPayments = await this.paymentsRepo
      .createQueryBuilder('p')
      .select('p."loanId"', 'loanId')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN 1 ELSE 0 END), 0)", 'paidCount')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'missed' THEN 1 ELSE 0 END), 0)", 'missedCount')
      .where('p."lenderId" = :lenderId', { lenderId })
      .andWhere('DATE(timezone(:tz, p."createdAt")) = :today', { tz: BUSINESS_TIMEZONE, today })
      .groupBy('p."loanId"')
      .getRawMany<{ loanId: string; paidCount: string; missedCount: string }>();

    const paymentStatusMap = new Map<string, { paid: number; missed: number }>();
    for (const row of todayPayments) {
      paymentStatusMap.set(row.loanId, {
        paid: Number(row.paidCount ?? 0),
        missed: Number(row.missedCount ?? 0),
      });
    }

    // Pending balance and schedule info for loans
    const loans = await this.loansRepo
      .createQueryBuilder('l')
      .leftJoinAndSelect('l.client', 'c')
      .leftJoin(
        (qb) =>
          qb
            .select('p."loanId"', 'loanId')
            .addSelect('COALESCE(SUM(CASE WHEN p.status = \'paid\' THEN p.amount ELSE 0 END), 0)', 'paidSum')
            .from(Payment, 'p')
            .groupBy('p."loanId"'),
        'lp',
        '"lp"."loanId" = l.id',
      )
      .where('l."lenderId" = :lenderId', { lenderId })
      .andWhere("l.status IN ('active','defaulted')")
      .select([
        "l.id AS loanId",
        "l.status AS loanStatus",
        "l.schedule AS schedule",
        "l.totalDue AS totalDue",
        'COALESCE(lp."paidSum", 0) AS totalPaid',
        "l.installments AS installments",
        "l.installmentAmount AS installmentAmount",
        "l.interestMode AS interestMode",
        "c.id AS clientId",
        "c.fullName AS clientName",
        "c.latitude AS latitude",
        "c.longitude AS longitude",
        "c.geohash AS geohash",
        'lp."paidSum" AS paidSum',
      ])
      .getRawMany<{
        loanId: string;
        loanStatus: 'active' | 'defaulted';
        schedule: Array<{ dueDate: string; amount: string }>;
        totalDue: string;
        totalPaid: string;
        installments: number;
        installmentAmount: string;
        interestMode: 'daily' | 'weekly' | 'fixed';
        clientId: string;
        clientName: string;
        latitude: string;
        longitude: string;
        geohash: string;
        paidSum: string | null;
      }>();

    // Historical stats for scoring
    const thirtyDaysAgo = this.addDays(today, -29);
    const sixtyDaysAgo = this.addDays(today, -59);
    const currentHour = Number(
      new Intl.DateTimeFormat('en-GB', { timeZone: BUSINESS_TIMEZONE, hour: '2-digit', hour12: false }).format(
        new Date(),
      ),
    );
    const currentBand = Math.floor(currentHour / 2) * 2;

    // Zone effectiveness: paid / attempts per gpsHash (30d)
    const zoneStatsRows = await this.paymentsRepo
      .createQueryBuilder('p')
      .select('p.gpsHash', 'gpsHash')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN 1 ELSE 0 END), 0)", 'paid')
      .addSelect('COALESCE(COUNT(1), 0)', 'attempts')
      .where('p."lenderId" = :lenderId', { lenderId })
      .andWhere('DATE(timezone(:tz, p."createdAt")) BETWEEN :from AND :to', {
        tz: BUSINESS_TIMEZONE,
        from: thirtyDaysAgo,
        to: today,
      })
      .groupBy('p.gpsHash')
      .getRawMany<{ gpsHash: string; paid: string; attempts: string }>();
    const zoneStats = new Map<string, { paid: number; attempts: number }>();
    zoneStatsRows.forEach((r) => zoneStats.set(r.gpsHash, { paid: Number(r.paid ?? 0), attempts: Number(r.attempts ?? 0) }));

    // Hour effectiveness: paid / attempts per 2h band (30d)
    const hourStatsRows = await this.paymentsRepo
      .createQueryBuilder('p')
      .select('FLOOR(EXTRACT(HOUR FROM timezone(:tz, p."createdAt")) / 2) * 2', 'band')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN 1 ELSE 0 END), 0)", 'paid')
      .addSelect('COALESCE(COUNT(1), 0)', 'attempts')
      .where('p."lenderId" = :lenderId', { lenderId })
      .andWhere('DATE(timezone(:tz, p."createdAt")) BETWEEN :from AND :to', {
        tz: BUSINESS_TIMEZONE,
        from: thirtyDaysAgo,
        to: today,
      })
      .groupBy('band')
      .setParameters({ tz: BUSINESS_TIMEZONE })
      .getRawMany<{ band: string; paid: string; attempts: string }>();
    const hourStats = new Map<number, { paid: number; attempts: number }>();
    hourStatsRows.forEach((r) => hourStats.set(Number(r.band), { paid: Number(r.paid ?? 0), attempts: Number(r.attempts ?? 0) }));

    // Client history effectiveness (60d)
    const clientHistoryRows = await this.paymentsRepo
      .createQueryBuilder('p')
      .innerJoin(Loan, 'l', 'l.id = p."loanId"')
      .select('l."clientId"', 'clientId')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN 1 ELSE 0 END), 0)", 'paid')
      .addSelect('COALESCE(COUNT(1), 0)', 'attempts')
      .where('p."lenderId" = :lenderId', { lenderId })
      .andWhere('DATE(timezone(:tz, p."createdAt")) BETWEEN :from AND :to', {
        tz: BUSINESS_TIMEZONE,
        from: sixtyDaysAgo,
        to: today,
      })
      .groupBy('l."clientId"')
      .getRawMany<{ clientId: string; paid: string; attempts: string }>();
    const clientHistory = new Map<string, { paid: number; attempts: number }>();
    clientHistoryRows.forEach((r) => clientHistory.set(r.clientId, { paid: Number(r.paid ?? 0), attempts: Number(r.attempts ?? 0) }));

    const items: RouteTodayItemDto[] = [];

    let maxRemainingBalance = new Decimal(0);
    let maxDaysOverdue = 0;

    const loanContexts = loans.map((loan) => {
      const paidSum = new Decimal(loan.totalPaid ?? loan.paidSum ?? 0);
      const totalDue = new Decimal(loan.totalDue ?? 0);
      const saldoPendiente = Decimal.max(totalDue.minus(paidSum), 0);

      if (saldoPendiente.gt(maxRemainingBalance)) {
        maxRemainingBalance = saldoPendiente;
      }

      let todaySchedule: { dueDate: string; amount: string } | null = null;
      let daysOverdue = 0;
      const schedule = loan.schedule ?? [];
      const scheduleSorted = [...schedule].sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
      for (const s of scheduleSorted) {
        const dueDate = (s.dueDate ?? '').slice(0, 10);
        if (!dueDate) continue;
        if (dueDate === today) {
          todaySchedule = s;
        } else if (dueDate < today) {
          const diff = this.diffInDays(dueDate, today, todayUtc);
          daysOverdue = Math.max(daysOverdue, diff);
        }
      }

      const installmentsTotal = scheduleSorted.length;
      let installmentsPaid = 0;
      let remainingPaid = new Decimal(loan.totalPaid ?? loan.paidSum ?? 0);
      for (const s of scheduleSorted) {
        const amount = new Decimal(s.amount ?? 0);
        if (remainingPaid.greaterThanOrEqualTo(amount)) {
          installmentsPaid += 1;
          remainingPaid = remainingPaid.minus(amount);
        } else {
          break;
        }
      }
      const nextDueDate = installmentsPaid < installmentsTotal ? scheduleSorted[installmentsPaid]?.dueDate ?? null : null;

      if (loan.loanStatus === 'defaulted' && daysOverdue === 0) {
        daysOverdue = 1;
      }

      maxDaysOverdue = Math.max(maxDaysOverdue, daysOverdue);

      const statusCounts = paymentStatusMap.get(loan.loanId);
      let estadoHoy: 'pending' | 'paid' | 'missed' = 'pending';
      if ((statusCounts?.paid ?? 0) > 0) estadoHoy = 'paid';
      else if ((statusCounts?.missed ?? 0) > 0) estadoHoy = 'missed';

      const missedToday = (statusCounts?.missed ?? 0) > 0;

      return {
        loan,
        saldoPendiente,
        todaySchedule,
        daysOverdue,
        dueToday: !!todaySchedule,
        estadoHoy,
        missedToday,
        installmentsTotal,
        installmentsPaid,
        nextDueDate,
        interestMode: loan.interestMode,
        paidSum,
      };
    });

    const maxRemainingBalanceNumber = Number(maxRemainingBalance.toFixed(2));

    for (const ctx of loanContexts) {
      const zone = zoneStats.get(ctx.loan.geohash ?? '');
      const bandStats = hourStats.get(currentBand);
      const history = clientHistory.get(ctx.loan.clientId ?? '');

      const scoring = this.routeScoringService.compute({
        loanStatus: ctx.loan.loanStatus,
        daysOverdue: ctx.daysOverdue,
        dueToday: ctx.dueToday,
        zoneStats: zone ?? null,
        hourStats: bandStats ?? null,
        clientHistory: history ?? null,
        remainingBalance: Number(ctx.saldoPendiente.toFixed(2)),
        maxRemainingBalance: maxRemainingBalanceNumber,
        maxDaysOverdue,
        missedToday: ctx.missedToday,
      });

      items.push({
        loanId: ctx.loan.loanId,
        clientId: ctx.loan.clientId,
        clientName: ctx.loan.clientName,
        lat: Number(ctx.loan.latitude),
        lon: Number(ctx.loan.longitude),
        geohash: ctx.loan.geohash,
        totalDue: ctx.loan.totalDue,
        totalPaid: ctx.paidSum.toFixed(2),
        loanStatus: ctx.loan.loanStatus,
        cuotaHoy: ctx.todaySchedule ? ctx.todaySchedule.dueDate : null,
        montoCuota: ctx.todaySchedule ? new Decimal(ctx.todaySchedule.amount).toFixed(2) : null,
        saldoPendiente: ctx.saldoPendiente.toFixed(2),
        prioridad: scoring.priority,
        estadoHoy: ctx.estadoHoy,
        evidenciaRequerida: ctx.estadoHoy === 'missed',
        installmentsTotal: ctx.installmentsTotal,
        installmentsPaid: ctx.installmentsPaid,
        nextDueDate: ctx.nextDueDate,
        frequency: ctx.interestMode,
        routeScore: scoring.routeScore,
        dataConfidence: scoring.dataConfidence,
        ...(includeBreakdown
          ? {
              breakdown: {
                moraScore: scoring.breakdown.moraScore,
                zonaEfectivaScore: scoring.breakdown.zonaEfectivaScore,
                horaEfectivaScore: scoring.breakdown.horaEfectivaScore,
                historialPagoScore: scoring.breakdown.historialPagoScore,
                baseScore: scoring.breakdown.baseScore,
                montoFactor: scoring.breakdown.montoFactor,
                diasMoraFactor: scoring.breakdown.diasMoraFactor,
                fallbackMetricsCount: scoring.breakdown.fallbackMetricsCount,
                dataConfidence: scoring.breakdown.dataConfidence,
                missedTodayPenaltyApplied: scoring.breakdown.missedTodayPenaltyApplied,
                fallbackPenaltyApplied: scoring.breakdown.fallbackPenaltyApplied,
              },
            }
          : {}),
      });
    }

    // Order: priority asc (defaulted first), then routeScore desc, then geohash asc as proximity proxy
    items.sort((a, b) => {
      if (a.prioridad !== b.prioridad) return a.prioridad - b.prioridad;
      const scoreA = a.routeScore ?? 0;
      const scoreB = b.routeScore ?? 0;
      if (scoreA !== scoreB) return scoreB - scoreA;
      const geoA = a.geohash ?? '';
      const geoB = b.geohash ?? '';
      if (geoA < geoB) return -1;
      if (geoA > geoB) return 1;
      return 0;
    });

    return items;
  }

  async getLenderAlerts(lenderId: string): Promise<LenderAlertDto[]> {
    const today = this.formatDateInTimezone(new Date());
    const alerts: LenderAlertDto[] = [];

    // Critical mora: loans with overdue > 3 days (business TZ)
    const moraRows = await this.loansRepo
      .createQueryBuilder('l')
      .where('l."lenderId" = :lenderId', { lenderId })
      .andWhere("l.status IN ('active','defaulted')")
      .andWhere(
        "EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(l.schedule, '[]'::jsonb)) elem WHERE (elem->>'dueDate')::date < :overdueDate)",
        { overdueDate: this.addDays(today, -3) },
      )
      .select('l.id', 'loanId')
      .getRawMany<{ loanId: string }>();

    for (const row of moraRows) {
      alerts.push({
        type: 'CRITICAL_MORA',
        severity: 'critical',
        message: 'Préstamo con más de 3 días en mora',
        relatedId: row.loanId,
        createdAt: today,
      });
    }

    // Missing evidence: missed payments today with missing video fields
    const missedRows = await this.paymentsRepo
      .createQueryBuilder('p')
      .where('p."lenderId" = :lenderId', { lenderId })
      .andWhere("p.status = 'missed'")
      .andWhere('DATE(timezone(:tz, p."createdAt")) = :today', { tz: BUSINESS_TIMEZONE, today })
      .andWhere(
        '(p."evidenceVideoUrl" IS NULL OR p."evidenceVideoMime" IS NULL OR p."evidenceVideoChecksum" IS NULL)',
      )
      .select('p.id', 'paymentId')
      .addSelect('p."loanId"', 'loanId')
      .getRawMany<{ paymentId: string; loanId: string }>();

    for (const row of missedRows) {
      alerts.push({
        type: 'MISSING_EVIDENCE',
        severity: 'warning',
        message: 'Intento fallido sin evidencia de video',
        relatedId: row.paymentId,
        createdAt: today,
      });
    }

    // GPS rejected: missed attempts due to geofence (we infer by reason = geofence or message stored in reason)
    const gpsRows = await this.paymentsRepo
      .createQueryBuilder('p')
      .where('p."lenderId" = :lenderId', { lenderId })
      .andWhere("p.status = 'missed'")
      .andWhere('DATE(timezone(:tz, p."createdAt")) = :today', { tz: BUSINESS_TIMEZONE, today })
      .andWhere("p.reason = 'geofence' OR p.reason = 'gps_rejected'")
      .select('p.id', 'paymentId')
      .getRawMany<{ paymentId: string }>();

    for (const row of gpsRows) {
      alerts.push({
        type: 'GPS_REJECTED',
        severity: 'warning',
        message: 'Intento fallido por geolocalización fuera de zona',
        relatedId: row.paymentId,
        createdAt: today,
      });
    }

    // Closure pending: no closure today
    const closureToday = await this.closuresRepo.findOne({ where: { lender: { id: lenderId }, date: today } });
    if (!closureToday) {
      alerts.push({
        type: 'CLOSURE_PENDING',
        severity: 'warning',
        message: 'Cierre del día pendiente',
        relatedId: null,
        createdAt: today,
      });
    }

    // Closure differences historical
    const closureDiffs = await this.closuresRepo
      .createQueryBuilder('c')
      .where('c."lenderId" = :lenderId', { lenderId })
      .andWhere('c.difference <> 0')
      .andWhere('c.date < :today', { today })
      .select('c.id', 'closureId')
      .getRawMany<{ closureId: string }>();

    for (const row of closureDiffs) {
      alerts.push({
        type: 'CLOSURE_DIFF',
        severity: 'info',
        message: 'Cierre previo con diferencia distinta de cero',
        relatedId: row.closureId,
        createdAt: today,
      });
    }

    return alerts;
  }

  async getLenderKpis(lenderId: string): Promise<LenderKpisDto> {
    const today = this.formatDateInTimezone(new Date());
    const sevenDaysAgo = this.addDays(today, -6); // inclusive window of 7 days
    const thirtyDaysAgo = this.addDays(today, -29);

    const loanAgg = await this.loansRepo
      .createQueryBuilder('l')
      .where('l."lenderId" = :lenderId', { lenderId })
      .select('COALESCE(SUM(l."totalDue"), 0)', 'totalEsperado')
      .getRawOne<{ totalEsperado: string | null }>();

    const paymentAgg = await this.paymentsRepo
      .createQueryBuilder('p')
      .where('p."lenderId" = :lenderId', { lenderId })
      .select("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0)", 'totalCobrado')
      .getRawOne<{ totalCobrado: string | null }>();

    const moraRow = await this.buildMoraPerLenderQuery()
      .andWhere('lm."lenderId" = :lenderId', { lenderId })
      .getRawOne<{ moraSum: string | null }>();

    const dailyRows = await this.paymentsRepo
      .createQueryBuilder('p')
      .select('DATE(timezone(:tz, p."createdAt"))', 'day')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0)", 'sum')
      .where('p."lenderId" = :lenderId', { lenderId })
      .andWhere('DATE(timezone(:tz, p."createdAt")) BETWEEN :from AND :to', {
        tz: BUSINESS_TIMEZONE,
        from: sevenDaysAgo,
        to: today,
      })
      .groupBy('day')
      .getRawMany<{ day: string; sum: string | null }>();

    const closures = await this.closuresRepo
      .createQueryBuilder('c')
      .where('c."lenderId" = :lenderId', { lenderId })
      .andWhere('c.date BETWEEN :from AND :to', { from: thirtyDaysAgo, to: today })
      .select("COALESCE(SUM(CASE WHEN c.difference = 0 THEN 1 ELSE 0 END), 0)", 'ok')
      .addSelect("COALESCE(SUM(CASE WHEN c.difference <> 0 THEN 1 ELSE 0 END), 0)", 'diff')
      .getRawOne<{ ok: string | null; diff: string | null }>();

    const totalEsperado = new Decimal(loanAgg?.totalEsperado ?? 0);
    const totalCobrado = new Decimal(paymentAgg?.totalCobrado ?? 0);
    const totalMora = new Decimal(moraRow?.moraSum ?? 0);

    const eficienciaCobro = totalEsperado.gt(0) ? totalCobrado.div(totalEsperado).toNumber() : 0;
    const porcentajeMora = totalEsperado.gt(0) ? totalMora.div(totalEsperado).toNumber() : 0;

    const dailySum = dailyRows.reduce((acc, r) => acc.plus(new Decimal(r.sum ?? 0)), new Decimal(0));
    const daysCount = 7;
    const promedioCobroDiario = daysCount > 0 ? dailySum.div(daysCount).toFixed(2) : '0.00';

    return {
      lenderId,
      eficienciaCobro,
      porcentajeMora,
      promedioCobroDiario,
      diasConCierreCorrecto: Number(closures?.ok ?? 0),
      diasConDiferencia: Number(closures?.diff ?? 0),
      rankingInterno: null,
    };
  }

  private toUtcDate(dateStr: string): number {
    const [yearStr, monthStr, dayStr] = dateStr.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);
    if (!year || !month || !day) return 0;
    return Date.UTC(year, month - 1, day);
  }

  private diffInDays(fromDate: string, toDate: string, toDateUtc?: number): number {
    const fromUtc = this.toUtcDate(fromDate);
    const toUtc = toDateUtc ?? this.toUtcDate(toDate);
    if (!fromUtc || !toUtc) return 0;
    const diffMs = toUtc - fromUtc;
    return Math.max(Math.floor(diffMs / (1000 * 60 * 60 * 24)), 0);
  }

  private formatDateInTimezone(date: Date): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: BUSINESS_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    if (!year || !month || !day) {
      throw new Error('Invalid date formatting');
    }
    return `${year}-${month}-${day}`;
  }

  private parseDate(input: string): string {
    const parsed = new Date(input);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error('Invalid date');
    }
    return this.formatDateInTimezone(parsed);
  }

  private buildMoraPerLenderQuery(fromDate?: string, toDate?: string) {
    const paymentSub = this.paymentsRepo
      .createQueryBuilder('p')
      .select('p."loanId"', 'loanId')
      .addSelect('COALESCE(SUM(p.amount), 0)', 'paidSum')
      .where("p.status = 'paid'")
      .groupBy('p."loanId"');
    if (fromDate) {
      paymentSub.andWhere('DATE(timezone(:tz, p."createdAt")) >= :fromDate', { tz: BUSINESS_TIMEZONE, fromDate });
    }
    if (toDate) {
      paymentSub.andWhere('DATE(timezone(:tz, p."createdAt")) <= :toDate', { tz: BUSINESS_TIMEZONE, toDate });
    }

    const today = this.formatDateInTimezone(new Date());

    const qb = this.loansRepo
      .createQueryBuilder('lm')
      .leftJoin(`(${paymentSub.getQuery()})`, 'lp', '"lp"."loanId" = lm.id')
      .select('lm."lenderId"', 'lenderId')
      .addSelect('COALESCE(SUM((lm."totalDue")::numeric - COALESCE(lp."paidSum", 0)), 0)', 'moraSum')
      .where(
        "(lm.status = 'defaulted') OR (lm.status = 'active' AND EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(lm.schedule, '[]'::jsonb)) elem WHERE (elem->>'dueDate')::date < :today))",
        { today },
      )
      .groupBy('lm."lenderId"')
      .setParameters(paymentSub.getParameters());

    if (fromDate) {
      qb.andWhere('DATE(timezone(:tz, lm."createdAt")) >= :fromDate', { tz: BUSINESS_TIMEZONE, fromDate });
    }
    if (toDate) {
      qb.andWhere('DATE(timezone(:tz, lm."createdAt")) <= :toDate', { tz: BUSINESS_TIMEZONE, toDate });
    }

    return qb;
  }

  private addDays(dateStr: string, days: number): string {
    const d = new Date(`${dateStr}T00:00:00`);
    d.setDate(d.getDate() + days);
    return this.formatDateInTimezone(d);
  }
}
