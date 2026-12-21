import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppEnv } from '../../platform/config/env.schema';
import { APP_ENV } from '../../platform/config/app-env.token';

interface JwtUser {
  sub: string;
  email: string;
}

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(APP_ENV) private readonly config: AppEnv,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user: JwtUser }>();
    const user = request.user;

    if (!user) {
      return false;
    }

    const hasAllRole = requiredRoles.includes('all');
    if (hasAllRole) {
      return true;
    }

    const userRole = this.config.APP_ROLE;
    if (!userRole) {
      return false;
    }

    const hasMatchingRole = requiredRoles.includes(userRole);
    if (hasMatchingRole) {
      return true;
    }

    throw new ForbiddenException('Insufficient role');
  }
}
