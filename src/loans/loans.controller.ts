import { BadRequestException, Body, Controller, Post, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateLoanDto } from './dto/create-loan.dto';
import { LoansService } from './loans.service';

type AuthenticatedRequest = {
  user: { sub: string; role: Role; email: string };
  headers: Record<string, string | string[]>;
  ip?: string;
};

@Controller('loans')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @Post()
  @Roles(Role.Admin, Role.Lender)
  async create(@Body() dto: CreateLoanDto, @Req() req: AuthenticatedRequest) {
    const deviceIdHeader = Array.isArray(req.headers['x-device-id'])
      ? req.headers['x-device-id'][0]
      : req.headers['x-device-id'];
    if (!deviceIdHeader || deviceIdHeader.trim().length === 0) {
      throw new BadRequestException('x-device-id header is required');
    }

    const auth = {
      userId: req.user.sub,
      role: req.user.role,
      deviceId: deviceIdHeader,
      ip: req.ip,
    };

    const loan = await this.loansService.create(dto, auth);
    return {
      id: loan.id,
      status: loan.status,
      totalDue: loan.totalDue,
      installmentAmount: loan.installmentAmount,
      installments: loan.installments,
      schedule: loan.schedule,
    };
  }
}
