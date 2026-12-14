import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Response } from 'express';
import { Observable, tap } from 'rxjs';
import { RequestWithUser } from '../types/request-with-user';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const response = context.switchToHttp().getResponse<Response>();
    const start = Date.now();

    return next.handle().pipe(
      tap(() => {
        const latencyMs = Date.now() - start;
        this.logger.log(
          `method=${request.method} path=${request.originalUrl} status=${response.statusCode} latencyMs=${latencyMs} requestId=${request.requestId} userId=${request.user?.userId ?? '-'}`,
        );
      }),
    );
  }
}
