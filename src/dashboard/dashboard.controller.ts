import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { DashboardOverviewDto } from './dto/dashboard-overview.dto';
import { DashboardRankingQueryDto } from './dto/dashboard-ranking-query.dto';
import { LenderDashboardOverviewDto } from './dto/lender-dashboard-overview.dto';
import { LenderAlertDto } from './dto/lender-alert.dto';
import { LenderKpisDto } from './dto/lender-kpis.dto';
import { RouteTodayItemDto } from './dto/route-today-item.dto';
import { RankingLenderDto } from './dto/ranking-lender.dto';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @Roles(Role.Admin)
  async getOverview(@Req() req: { user?: { sub: string; role: Role; email?: string } }): Promise<DashboardOverviewDto> {
    // debug: verify JWT payload for admin dashboard
    // eslint-disable-next-line no-console
    console.log('JWT payload:', req.user);
    return this.dashboardService.getOverview();
  }

  @Get('ranking/lenders')
  @Roles(Role.Admin)
  async getLenderRanking(
    @Query() query: DashboardRankingQueryDto,
    @Req() req: { user?: { sub: string; role: Role; email?: string } },
  ): Promise<RankingLenderDto[]> {
    // debug: verify JWT payload for admin dashboard
    // eslint-disable-next-line no-console
    console.log('JWT payload:', req.user);
    return this.dashboardService.getLenderRanking(query.from, query.to);
  }

  @Get('lender/overview')
  @Roles(Role.Lender)
  async getLenderOverview(@Req() req: { user: { sub: string } }): Promise<LenderDashboardOverviewDto> {
    return this.dashboardService.getLenderOverview(req.user.sub);
  }

  @Get('lender/route/today')
  @Roles(Role.Lender, Role.Admin)
  async getLenderRouteToday(
    @Req() req: { user: { sub: string; role: Role }; ip?: string; headers?: Record<string, string> },
    @Query('debug') debug?: string,
  ): Promise<RouteTodayItemDto[]> {
    const deviceIdHeader = req.headers?.['x-device-id'] ?? req.headers?.['X-Device-Id'];
    const deviceId = Array.isArray(deviceIdHeader) ? deviceIdHeader[0] : deviceIdHeader;
    return this.dashboardService.getLenderRouteToday(
      { id: req.user.sub, role: req.user.role },
      debug === 'true',
      { ip: req.ip ?? null, deviceId: deviceId ?? null },
    );
  }

  @Get('lender/alerts')
  @Roles(Role.Lender)
  async getLenderAlerts(@Req() req: { user: { sub: string } }): Promise<LenderAlertDto[]> {
    return this.dashboardService.getLenderAlerts(req.user.sub);
  }

  @Get('lender/kpis')
  @Roles(Role.Lender)
  async getLenderKpis(@Req() req: { user: { sub: string } }): Promise<LenderKpisDto> {
    return this.dashboardService.getLenderKpis(req.user.sub);
  }
}
