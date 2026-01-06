import { Body, Controller, Get, Param, Patch, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { AuthService } from './auth.service';
import { CreateLenderDto } from '../users/dto/create-lender.dto';
import { UsersService } from '../users/users.service';
import { UpdateLenderStatusDto } from '../users/dto/update-lender-status.dto';
import { ResetPasswordDto } from '../users/dto/reset-password.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminLendersController {
  constructor(private readonly authService: AuthService, private readonly usersService: UsersService) {}

  @Post('lenders')
  @Roles(Role.Admin)
  @UseInterceptors(FileInterceptor('profilePhoto', { storage: memoryStorage(), limits: { fileSize: 10_000_000 } }))
  async createLender(
    @Body() dto: CreateLenderDto,
    @UploadedFile() profilePhoto: Express.Multer.File | undefined,
    @Req() req: { user: { sub: string; role: Role }; ip?: string; headers?: Record<string, string> },
  ): Promise<{ id: string; email: string }> {
    const created = await this.authService.createLenderAccount(
      dto,
      {
        id: req.user.sub,
        role: req.user.role,
        ip: req.ip ?? null,
        userAgent: req.headers?.['user-agent'] ?? null,
        deviceId: (req.headers?.['x-device-id'] as string) ?? null,
      },
      profilePhoto,
    );
    return { id: created.id, email: created.email };
  }

  @Get('lenders')
  @Roles(Role.Admin)
  async listLenders() {
    const lenders = await this.usersService.listLenders();
    return lenders;
  }

  @Patch('lenders/:id/status')
  @Roles(Role.Admin)
  async updateStatus(@Param('id') id: string, @Body() dto: UpdateLenderStatusDto) {
    await this.usersService.setActiveStatus(id, dto.isActive);
    return { id, isActive: dto.isActive };
  }

  @Post('lenders/:id/reset-password')
  @Roles(Role.Admin)
  async resetPassword(@Param('id') id: string, @Body() dto: ResetPasswordDto) {
    const result = await this.authService.resetLenderPassword(id, dto.newPassword);
    return result;
  }
}
