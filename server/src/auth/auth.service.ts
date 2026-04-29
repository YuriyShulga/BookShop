import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '@db/prisma.service';
import { RegisterDto } from '@auth/dto/register.dto';
import { AuthResponseDto, AuthUserDto } from '@auth/dto/auth-response.dto';
import { EmailAlreadyTakenException } from '@auth/errors/email-already-taken.exception';
import { LoginDto } from '@auth/dto/login.dto';
import { InvalidCredentialsException } from '@auth/errors/invalid-credentials.exception';
import { RefreshTokenDto } from '@auth/dto/refresh-token.dto';
import { InvalidRefreshTokenException } from '@auth/errors/invalid-refresh-token.exception';

const BCRYPT_ROUNDS = 12; // TODO: Move to constants
// Pre-computed valid bcrypt hash. Compared against on missing-user logins so
// the not-found and wrong-password paths take the same time (~250ms) — prevents
// email enumeration via response-time analysis.
const DUMMY_PASSWORD_HASH = '$2b$12$CwTycUXWue0Thq9StjUM0uJ8X8.gAkZ0J9P8N9VxQ1y3sKJWJxq8u';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });

    if (existing) {
      throw new EmailAlreadyTakenException(dto.email);
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user: User = await this.prisma.user.create({
      data: { email: dto.email, passwordHash, role: Role.USER },
    });

    return this.issueTokens(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      // Equalise response time vs. wrong-password path — see DUMMY_PASSWORD_HASH note.
      await bcrypt.compare(dto.password, DUMMY_PASSWORD_HASH);
      throw new InvalidCredentialsException();
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new InvalidCredentialsException();
    }

    return this.issueTokens(user);
  }

  async refresh(dto: RefreshTokenDto): Promise<AuthResponseDto> {
    const refreshSecret = this.config.getOrThrow<string>('JWT_REFRESH_SECRET');

    let payload: { sub: string; jti: string };
    try {
      payload = await this.jwt.verifyAsync(dto.refreshToken, {
        secret: refreshSecret,
      });
    } catch {
      // Bad signature, expired, or malformed.
      throw new InvalidRefreshTokenException();
    }

    const record = await this.prisma.refreshToken.findUnique({
      where: { id: payload.jti },
    });

    if (!record || record.userId !== payload.sub || record.expiresAt < new Date()) {
      throw new InvalidRefreshTokenException();
    }

    // Reuse detection: signature valid + jti exists + ALREADY revoked = replay attack.
    // Burn every active session for this user — better safe than sorry.
    if (record.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new InvalidRefreshTokenException();
    }

    const tokenMatches = await bcrypt.compare(dto.refreshToken, record.tokenHash);
    if (!tokenMatches) {
      throw new InvalidRefreshTokenException();
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: record.userId,
      },
    });
    if (!user) {
      throw new InvalidRefreshTokenException();
    }

    // Rotate: revoke the used token, issue a fresh pair.
    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(user);
  }

  async logout(userId: string, refreshToken: string): Promise<void> {
    const refreshSecret = this.config.getOrThrow<string>('JWT_REFRESH_SECRET');

    let payload: { sub: string; jti: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, { secret: refreshSecret });
    } catch {
      // Bad/expired token = already effectively logged out. Silent success.
      return;
    }

    if (payload.sub !== userId) {
      // Refresh token belongs to a different user. Silent no-op (don't leak existence).
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: { id: payload.jti, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(user: User): Promise<AuthResponseDto> {
    const refreshSecret = this.config.getOrThrow<string>('JWT_REFRESH_SECRET');
    const refreshTtlSec = Number(this.config.getOrThrow<string>('JWT_REFRESH_TTL'));

    const refreshRecord = await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: '',
        expiresAt: new Date(Date.now() + refreshTtlSec * 1000),
      },
    });

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti: refreshRecord.id },
      { secret: refreshSecret, expiresIn: refreshTtlSec },
    );

    const refreshTokenHash = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);
    await this.prisma.refreshToken.update({
      where: { id: refreshRecord.id },
      data: { tokenHash: refreshTokenHash },
    });

    return this.buildAuthResponse(user, accessToken, refreshToken);
  }

  private buildAuthResponse(
    user: User,
    accessToken: string,
    refreshToken: string,
  ): AuthResponseDto {
    const userDto: AuthUserDto = { id: user.id, email: user.email, role: user.role };
    return { accessToken, refreshToken, user: userDto };
  }
}
