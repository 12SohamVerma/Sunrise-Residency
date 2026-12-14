import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { RequestWithUser } from '../types/request-with-user';

/**
 * Enforces tenant isolation for any route with a `:societyId` param. Runs after
 * JwtAuthGuard. A caller can only act within a society they hold a membership in —
 * checked here, before the handler (and therefore before any query) runs, never after.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const routeSocietyId = request.params?.societyId;

    if (!routeSocietyId || !request.user) {
      return true;
    }

    if (request.user.isPlatformAdmin) {
      return true;
    }

    const membership = request.user.memberships.find((m) => m.societyId === routeSocietyId);
    if (!membership) {
      throw new ForbiddenException('You do not have access to this society');
    }

    request.membership = membership;
    return true;
  }
}
