import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Response } from 'express';
import { RequestWithUser } from '../types/request-with-user';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithUser>();

    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const rawResponse = exception instanceof HttpException ? exception.getResponse() : null;
    const message =
      typeof rawResponse === 'string'
        ? rawResponse
        : rawResponse && typeof rawResponse === 'object' && 'message' in rawResponse
          ? (rawResponse as { message: unknown }).message
          : 'Internal server error';
    const issues =
      rawResponse && typeof rawResponse === 'object' && 'issues' in rawResponse
        ? (rawResponse as { issues: unknown }).issues
        : undefined;

    if (status >= 500) {
      this.logger.error(
        `requestId=${request?.requestId} path=${request?.originalUrl} ${exception instanceof Error ? exception.stack : String(exception)}`,
      );
    }

    response.status(status).json({
      statusCode: status,
      requestId: request?.requestId,
      message,
      issues,
      path: request?.originalUrl,
      timestamp: new Date().toISOString(),
    });
  }
}
