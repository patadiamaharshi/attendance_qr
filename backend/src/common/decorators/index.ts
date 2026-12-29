import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RoleName } from '../enums';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: RoleName[]) => SetMetadata(ROLES_KEY, roles);

export const PERMISSIONS_KEY = 'permissions';
export const Permissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export interface AuthenticatedUser {
  id: number;
  employeeId: string;
  email: string;
  role: RoleName;
  roleId: number;
  permissions: string[];
  employeeRecordId?: number;
}

export const CurrentUser = createParamDecorator(
  (data: keyof AuthenticatedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: AuthenticatedUser = request.user;
    if (!user) return null;
    return data ? user[data] : user;
  },
);
