import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { Role } from '../common/enums/role.enum';
import { UsersService } from '../users/users.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService, private readonly usersService: UsersService) {
    const accessSecret = configService.get<string>('JWT_ACCESS_SECRET');
    if (!accessSecret) {
      throw new Error('JWT_ACCESS_SECRET is missing');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: accessSecret,
    });
  }

  async validate(payload: JwtPayload): Promise<JwtPayload & { isActive: boolean; lockedUntil: Date | null }>
  {
    const user = await this.usersService.findById(payload.sub);
    const now = new Date();
    if (!user || !user.isActive || (user.lockedUntil && user.lockedUntil > now)) {
      throw new UnauthorizedException();
    }
    return { ...payload, isActive: user.isActive, lockedUntil: user.lockedUntil ?? null };
  }
}
