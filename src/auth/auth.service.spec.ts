import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';
import { Role } from '../common/enums/role.enum';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { LoginDto } from './dto/login.dto';

const makeMockRepo = () => ({
  findOne: jest.fn(),
  update: jest.fn(),
  createQueryBuilder: jest.fn(() => ({ update: () => ({ set: () => ({ where: () => ({ execute: jest.fn() }) }) }) })),
  create: jest.fn(),
  save: jest.fn(),
});

describe('AuthService hardening', () => {
  const usersService: any = {
    findByEmailNormalized: jest.fn(),
    findById: jest.fn(),
    recordFailedLogin: jest.fn(),
    resetFailedLogin: jest.fn(),
    updatePassword: jest.fn(),
    setActiveStatus: jest.fn(),
    createLenderSkeleton: jest.fn(),
  };
  const jwtService: any = { signAsync: jest.fn().mockResolvedValue('access-token') };
  const configService: any = { get: jest.fn() };
  const auditService: any = { log: jest.fn().mockResolvedValue(null) };
  const refreshRepo: any = makeMockRepo();
  const activationRepo: any = makeMockRepo();

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();

    configService.get.mockImplementation((key: string) => {
      switch (key) {
        case 'JWT_ACCESS_SECRET':
          return 'test_access_secret';
        case 'JWT_REFRESH_SECRET':
          return 'test_refresh_secret';
        case 'REFRESH_TOKEN_DAYS':
          return '14';
        case 'ACTIVATION_TOKEN_HOURS':
          return '24';
        default:
          return undefined;
      }
    });

    service = new AuthService(
      usersService,
      jwtService,
      configService,
      refreshRepo as any,
      activationRepo as any,
      auditService,
    );
  });

  it('denies login when user is locked', async () => {
    const lockedUser = {
      id: 'u1',
      email: 'locked@example.com',
      passwordHash: 'hash',
      role: Role.Lender,
      isActive: true,
      lockedUntil: new Date(Date.now() + 10 * 60 * 1000),
      mustChangePassword: false,
    };
    usersService.findByEmailNormalized.mockResolvedValue(lockedUser);

    await expect(
      service.login({ email: 'locked@example.com', password: 'secret' } as LoginDto, { ip: '1.1.1.1' }),
    ).rejects.toThrow('Cuenta bloqueada temporalmente');

    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });

  it('revokes all tokens if password changed after refresh token creation', async () => {
    const user = {
      id: 'u1',
      email: 'user@example.com',
      role: Role.Lender,
      isActive: true,
      passwordUpdatedAt: new Date('2021-01-02T00:00:00Z'),
    };
    const tokenHash = await bcrypt.hash('s3cr3t', 4);
    const refreshEntity = {
      id: 'tid',
      tokenHash,
      revoked: false,
      createdAt: new Date('2021-01-01T00:00:00Z'),
      expiresAt: new Date(Date.now() + 10000),
      user,
    };
    refreshRepo.findOne.mockResolvedValue(refreshEntity);
    usersService.findById.mockResolvedValue(user);

    jest.spyOn<any, any>(service as any, 'revokeAllTokensForUser').mockResolvedValue(undefined);
    jest.spyOn<any, any>(service as any, 'revokeToken').mockResolvedValue(undefined);

    const dto: RefreshTokenDto = { refreshToken: 'tid.s3cr3t' } as any;

    await expect(service.refresh(dto)).rejects.toThrow('Credenciales inválidas');
    expect((service as any).revokeAllTokensForUser).toHaveBeenCalledWith('u1', 'password_changed');
  });
});
