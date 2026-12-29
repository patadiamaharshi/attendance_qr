import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { LoginDto, ChangePasswordDto, ResetPasswordDto } from './auth.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private async issueTokens(user: any) {
    const payload = {
      sub: user.id,
      employeeId: user.employeeId,
      email: user.email,
      role: user.role.name,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_SECRET', 'dev_jwt_secret_change_me'),
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN', '15m'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>(
        'JWT_REFRESH_SECRET',
        'dev_refresh_secret_change_me',
      ),
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
    });

    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await this.usersService.updateRefreshTokenHash(user.id, refreshHash);

    return { accessToken, refreshToken };
  }

  async login(dto: LoginDto, ipAddress?: string) {
    const user = await this.usersService.findByEmployeeIdWithPassword(dto.employeeId);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated. Please contact HR/Admin.');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.password);
    if (!passwordValid) {
      await this.auditLogsService.log(
        user.id,
        'LOGIN_FAILED',
        `Failed login attempt for ${user.employeeId}`,
        ipAddress,
      );
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.issueTokens(user);
    await this.auditLogsService.log(
      user.id,
      'LOGIN_SUCCESS',
      `User ${user.employeeId} logged in`,
      ipAddress,
    );

    return {
      ...tokens,
      user: {
        id: user.id,
        employeeId: user.employeeId,
        email: user.email,
        role: user.role.name,
        permissions: (user.role?.permissions || []).map((p) => p.name),
        employee: user.employee
          ? {
              id: user.employee.id,
              firstName: user.employee.firstName,
              lastName: user.employee.lastName,
              designation: user.employee.designation,
              department: user.employee.department?.departmentName || null,
            }
          : null,
      },
    };
  }

  async logout(userId: number, ipAddress?: string) {
    await this.usersService.updateRefreshTokenHash(userId, null);
    await this.auditLogsService.log(userId, 'LOGOUT', 'User logged out', ipAddress);
    return { message: 'Logged out successfully' };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>(
          'JWT_REFRESH_SECRET',
          'dev_refresh_secret_change_me',
        ),
      });
      const user = await this.usersService.findByIdWithSecrets(payload.sub);
      if (!user || !user.isActive || !user.refreshTokenHash) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      const match = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!match) {
        throw new UnauthorizedException('Refresh token revoked or mismatch');
      }
      return this.issueTokens(user);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async changePassword(userId: number, dto: ChangePasswordDto, ipAddress?: string) {
    const user = await this.usersService.findByIdWithSecrets(userId);
    if (!user) throw new UnauthorizedException('User not found');
    const valid = await bcrypt.compare(dto.currentPassword, user.password);
    if (!valid) {
      throw new BadRequestException('Current password is incorrect');
    }
    await this.usersService.updatePassword(userId, dto.newPassword);
    await this.auditLogsService.log(
      userId,
      'PASSWORD_CHANGED',
      'User changed their password',
      ipAddress,
    );
    return { message: 'Password updated successfully. Please login again.' };
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmailWithReset(email.toLowerCase());
    if (!user) {
      // Do not reveal user existence
      return { message: 'If an account with that email exists, a reset link has been sent.' };
    }
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const ttlMinutes = Number(this.configService.get('RESET_TOKEN_EXPIRY_MINUTES', 30));
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
    await this.usersService.setResetToken(user.id, tokenHash, expiresAt);

    // Log token in non-production environments (replace with SMTP mailer in production)
    if (process.env.NODE_ENV !== 'production') {
      this.logger.warn(`[DEV ONLY] Password reset token for ${email}: ${rawToken}`);
    }
    return {
      message: 'If an account with that email exists, a reset link has been sent.',
      ...(process.env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.usersService.findByEmailWithReset(dto.email.toLowerCase());
    if (!user || !user.resetTokenHash || !user.resetTokenExpiresAt) {
      throw new BadRequestException('Invalid or expired reset token');
    }
    if (new Date(user.resetTokenExpiresAt).getTime() < Date.now()) {
      throw new BadRequestException('Reset token has expired');
    }
    const incomingHash = crypto.createHash('sha256').update(dto.token).digest('hex');
    if (incomingHash !== user.resetTokenHash) {
      throw new BadRequestException('Invalid reset token');
    }
    await this.usersService.updatePassword(user.id, dto.newPassword);
    await this.auditLogsService.log(user.id, 'PASSWORD_RESET', 'Password reset completed');
    return { message: 'Password reset successful. You can now login.' };
  }
}
