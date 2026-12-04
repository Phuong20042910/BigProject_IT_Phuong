import { CanActivate, ExecutionContext, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.ADMIN_API_KEY;
    if (!expected || expected === 'replace-with-a-long-random-secret') throw new ServiceUnavailableException('ADMIN_API_KEY is not configured');
    const supplied = context.switchToHttp().getRequest().headers['x-admin-api-key'];
    if (typeof supplied !== 'string') throw new UnauthorizedException();
    const a = Buffer.from(supplied), b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new UnauthorizedException();
    return true;
  }
}
