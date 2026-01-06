import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { LogoutDto } from './dto/logout.dto';
import { ActivateAccountDto } from './dto/activate-account.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

import { UsersService } from '../users/users.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService, private readonly usersService: UsersService) { }

  @Post('location')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 60, ttl: 60 } })
  async updateLocation(
    @Body() dto: { latitude: number; longitude: number; batteryLevel?: number; isOnline?: boolean },
    @Req() req: { user: { sub: string } },
  ): Promise<{ success: true }> {
    await this.usersService.updateLocation(req.user.sub, dto.latitude, dto.longitude, dto.batteryLevel, dto.isOnline);
    return { success: true };
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60 } })
  async login(
    @Body() dto: LoginDto,
    @Req()
    req: {
      ip?: string;
      headers?: Record<string, string>;
    },
  ): Promise<{ accessToken: string; refreshToken: string; user: { id: string; email: string; role: string; mustChangePassword: boolean } }> {
    const deviceIdHeader = req.headers?.['x-device-id'] ?? req.headers?.['X-Device-Id'];
    const deviceId = Array.isArray(deviceIdHeader) ? deviceIdHeader[0] : deviceIdHeader;

    // eslint-disable-next-line no-console
    console.log(`AuthController.login called for email: ${dto.email}`);

    try {
      const result = await this.authService.login(dto, {
        ip: req.ip ?? null,
        userAgent: req.headers?.['user-agent'] ?? null,
        deviceId: dto.deviceId ?? deviceId ?? null,
      });
      return {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: {
          id: result.user.id,
          email: result.user.email,
          role: result.user.role,
          mustChangePassword: result.mustChangePassword,
        },
      };
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Login error for', dto.email, err);
      throw err;
    }
  }

  @Post('refresh')
  @Throttle({ default: { limit: 10, ttl: 120 } })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: { ip?: string; headers?: Record<string, string> },
  ): Promise<{ accessToken: string; refreshToken: string; role: string }> {
    const deviceIdHeader = req.headers?.['x-device-id'] ?? req.headers?.['X-Device-Id'];
    const deviceId = Array.isArray(deviceIdHeader) ? deviceIdHeader[0] : deviceIdHeader;
    const result = await this.authService.refresh(dto, {
      ip: req.ip ?? null,
      userAgent: req.headers?.['user-agent'] ?? null,
      deviceId: deviceId ?? null,
    });
    return { accessToken: result.accessToken, refreshToken: result.refreshToken, role: result.role };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 30, ttl: 60 } })
  async logout(
    @Body() dto: LogoutDto,
    @Req() req: { user?: { sub: string }; ip?: string; headers?: Record<string, string> },
  ): Promise<{ success: true }> {
    await this.authService.logout(req.user?.sub ?? null, dto, {
      ip: req.ip ?? null,
      userAgent: req.headers?.['user-agent'] ?? null,
    });
    return { success: true };
  }

  @Post('activate-account')
  @Throttle({ default: { limit: 10, ttl: 60 } })
  async activate(
    @Body() dto: ActivateAccountDto,
    @Req() req: { ip?: string; headers?: Record<string, string> },
  ): Promise<{ success: true }> {
    await this.authService.activateAccount(dto, {
      ip: req.ip ?? null,
      userAgent: req.headers?.['user-agent'] ?? null,
    });
    return { success: true };
  }
}
