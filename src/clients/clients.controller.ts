import { BadRequestException, Body, Controller, Post, Req, UseGuards } from '@nestjs/common';

import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';

type AuthenticatedRequest = {
  user: { sub: string; role: Role; email: string };
  ip?: string;
  headers: Record<string, string | string[]>;
};

@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  @Roles(Role.Admin, Role.Lender)
  async create(@Body() dto: CreateClientDto, @Req() req: AuthenticatedRequest) {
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
      gpsHash: Array.isArray(req.headers['x-gps-hash'])
        ? req.headers['x-gps-hash'][0]
        : req.headers['x-gps-hash'],
      ip: req.ip,
    };
    const created = await this.clientsService.create(dto, auth);
    return { id: created.id, geohash: created.geohash, status: created.status };
  }
}
