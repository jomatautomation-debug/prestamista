import { BadRequestException, Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentsService } from './payments.service';

type AuthenticatedRequest = {
  user: { sub: string; role: Role; email: string };
  headers: Record<string, string | string[]>;
  ip?: string;
};

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @Throttle({ default: { limit: 15, ttl: 60 } })
  @Roles(Role.Lender, Role.Admin)
  async create(@Body() dto: CreatePaymentDto, @Req() req: AuthenticatedRequest) {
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

    const payment = await this.paymentsService.create(dto, auth);
    return {
      id: payment.id,
      status: payment.status,
      amount: payment.amount,
      method: payment.method,
      reason: payment.reason,
      gpsHash: payment.gpsHash,
    };
  }
}
