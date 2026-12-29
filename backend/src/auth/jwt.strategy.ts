import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { AuthenticatedUser } from '../common/decorators';
import { RoleName } from '../common/enums';

export interface JwtPayload {
  sub: number;
  employeeId: string;
  email: string;
  role: RoleName;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'dev_jwt_secret_change_me'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account is inactive or no longer exists');
    }
    return {
      id: user.id,
      employeeId: user.employeeId,
      email: user.email,
      role: user.role.name as RoleName,
      roleId: user.roleId,
      permissions: (user.role?.permissions || []).map((p) => p.name),
      employeeRecordId: user.employee?.id,
    };
  }
}
