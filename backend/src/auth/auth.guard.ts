import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { AUTH_COOKIE_NAME } from './auth.constants';
import type { AuthTokenPayload } from './auth.service';

type AuthenticatedRequest = Request & {
  authUser: AuthTokenPayload;
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request =
      context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookie = request.headers.cookie
      ?.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${AUTH_COOKIE_NAME}=`));
    const token = cookie?.slice(AUTH_COOKIE_NAME.length + 1);

    if (!token) {
      throw new UnauthorizedException('Zaloguj się, aby kontynuować.');
    }

    try {
      request.authUser =
        await this.jwtService.verifyAsync<AuthTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Sesja jest nieprawidłowa lub wygasła.');
    }

    if (!Number.isInteger(request.authUser.sub)) {
      throw new UnauthorizedException('Sesja jest nieprawidłowa lub wygasła.');
    }

    return true;
  }
}
