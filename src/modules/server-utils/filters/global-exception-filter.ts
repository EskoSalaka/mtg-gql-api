import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost } from '@nestjs/common';
import type { GqlExceptionFilter } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';

const INTERNAL_SERVER_ERROR_MESSAGE = 'Internal server error';

/**
 * Whether the exception is meant to be shown to the client: a GraphQLError, which is only thrown on
 * purpose, or a Nest client error (4xx), like the ValidationPipe's BAD_REQUEST.
 */
function isClientError(exception: unknown): boolean {
  if (exception instanceof GraphQLError) {
    return true;
  }

  return exception instanceof HttpException && exception.getStatus() < 500;
}

/**
 * Catches every exception thrown in a controller or resolver. Exceptions that are not meant for the
 * client are replaced with a generic internal server error, so that internal details, such as
 * database errors, are only logged and never sent to the client.
 */
@Catch()
export class GlobalExceptionFilter implements GqlExceptionFilter {
  private logger = new Logger();

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType() === 'http') {
      const ctx = host.switchToHttp();
      const response = ctx.getResponse();
      const request = ctx.getRequest();

      let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
      let message: string | object = INTERNAL_SERVER_ERROR_MESSAGE;

      if (exception instanceof HttpException) {
        status = exception.getStatus();
        message = exception.getResponse();
      } else {
        this.logger.error('HTTP exception caught');
        this.logger.error(exception);
      }

      response.status(status).json({
        statusCode: status,
        timestamp: new Date().toISOString(),
        path: request.url,
        message,
      });
    } else {
      this.logger.error('GQL exception caught');
      this.logger.error(exception);

      if (isClientError(exception)) {
        return exception;
      }

      return new GraphQLError(INTERNAL_SERVER_ERROR_MESSAGE, {
        extensions: { code: 'INTERNAL_SERVER_ERROR' },
      });
    }

    return exception;
  }
}
