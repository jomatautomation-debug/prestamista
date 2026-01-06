import { Body, Controller, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MediaService } from './media.service';
import { PresignRequestDto } from './dto/presign-request.dto';
import { ConfirmRequestDto } from './dto/confirm-request.dto';
import { Role } from '../common/enums/role.enum';

@Controller('media')
@UseGuards(JwtAuthGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('presign')
  async presign(
    @Body() dto: PresignRequestDto,
    @Req() req: Request,
    @Headers('x-device-id') deviceId?: string,
  ) {
    const user = req.user as { sub: string; role: Role };
    const ip = req.ip ?? (req.headers['x-forwarded-for'] as string | undefined) ?? null;
    return this.mediaService.presign(dto, {
      userId: user.sub,
      role: user.role,
      deviceId: deviceId ?? null,
      ip,
    });
  }

  @Post('confirm')
  async confirm(
    @Body() dto: ConfirmRequestDto,
    @Req() req: Request,
    @Headers('x-device-id') deviceId?: string,
  ) {
    const user = req.user as { sub: string; role: Role };
    const ip = req.ip ?? (req.headers['x-forwarded-for'] as string | undefined) ?? null;
    return this.mediaService.confirm(dto, {
      userId: user.sub,
      role: user.role,
      deviceId: deviceId ?? null,
      ip,
    });
  }
}
