import { BadRequestException, Body, Controller, Post, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateDailyClosureDto } from './dto/create-daily-closure.dto';
import { DailyClosuresService } from './daily-closures.service';

type AuthenticatedRequest = {
  user: { sub: string; role: Role; email: string };
  headers: Record<string, string | string[]>;
  ip?: string;
};

@Controller('daily-closures')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DailyClosuresController {
  constructor(private readonly service: DailyClosuresService) {}

  @Post()
  @Roles(Role.Lender, Role.Admin)
  async close(@Body() dto: CreateDailyClosureDto, @Req() req: AuthenticatedRequest) {
    const deviceId = Array.isArray(req.headers['x-device-id'])
      ? req.headers['x-device-id'][0]
      : req.headers['x-device-id'];
    if (!deviceId || deviceId.trim().length === 0) {
      throw new BadRequestException('x-device-id header is required');
    }

    const auth = {
      userId: req.user.sub,
      role: req.user.role,
      deviceId,
      ip: req.ip,
    };

    const closure = await this.service.close(dto, auth);
    return {
      id: closure.id,
      date: closure.date,
      totalExpected: closure.totalExpected,
      totalCollected: closure.totalCollected,
      paymentsCount: closure.paymentsCount,
      missedCount: closure.missedCount,
      difference: closure.difference,
      status: closure.status,
    };
  }
}
