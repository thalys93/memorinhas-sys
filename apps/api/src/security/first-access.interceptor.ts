import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import type { AuthUser } from 'src/auth/interfaces/auth-user.interface';

type RequestWithUser = {
  method?: string;
  path?: string;
  url?: string;
  user?: AuthUser;
};

/**
 * Enquanto o usuário estiver no primeiro acesso (senha descartável),
 * qualquer rota autenticada é bloqueada, exceto a leitura do próprio
 * perfil e a troca de senha.
 */
@Injectable()
export class FirstAccessInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user?.mustChangePassword) {
      return next.handle();
    }

    const method = (request.method ?? '').toUpperCase();
    const path = request.path ?? request.url ?? '';

    const allowed =
      (method === 'GET' && path.endsWith('/auth/me')) ||
      (method === 'PATCH' && path.endsWith('/auth/password/change')) ||
      (method === 'POST' && path.endsWith('/auth/login'));

    if (!allowed) {
      throw new ForbiddenException('api.password.change.required');
    }

    return next.handle();
  }
}
