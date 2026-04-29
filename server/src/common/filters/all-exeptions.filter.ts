import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { DomainException } from '@common/errors/domain.exception';
import { buildErrorCode } from '@common/errors/error-code.constants';
import { ErrorResponseBody } from '@common/types/error-response.interface';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: Logger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, error, errorCode, message } = this.resolve(exception);

    const body: ErrorResponseBody = {
      statusCode: status,
      error,
      errorCode,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} → ${status} [${errorCode}]`,
        exception instanceof Error ? exception.stack : String(exception),
        AllExceptionsFilter.name,
      );
    } else {
      this.logger.warn(
        `${request.method} ${request.url} → ${status} [${errorCode}]`,
        AllExceptionsFilter.name,
      );
    }

    response.status(status).json(body);
  }

  private resolve(exception: unknown): {
    status: number;
    error: string;
    errorCode: string;
    message: string | string[];
  } {
    if (exception instanceof DomainException) {
      return {
        status: exception.getStatus(),
        error: HttpStatus[exception.getStatus()] ?? 'Error',
        errorCode: exception.errorCode,
        message: exception.message,
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      const message =
        typeof res === 'string'
          ? res
          : ((res as { message?: string | string[] }).message ?? exception.message);
      return {
        status,
        error: HttpStatus[status] ?? 'Error',
        errorCode: buildErrorCode(this.fallbackCodeForStatus(status)),
        message,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.mapPrismaKnown(exception);
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        errorCode: buildErrorCode('PrismaValidationFailed'),
        message: 'Invalid query parameters',
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      errorCode: buildErrorCode('InternalError'),
      message: 'Something went wrong',
    };
  }

  private mapPrismaKnown(e: Prisma.PrismaClientKnownRequestError) {
    switch (e.code) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          error: 'Conflict',
          errorCode: buildErrorCode('UniqueConstraintViolation'),
          message: 'Unique constraint violation',
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          error: 'Not Found',
          errorCode: buildErrorCode('RecordNotFound'),
          message: 'Record not found',
        };
      case 'P2003':
        return {
          status: HttpStatus.BAD_REQUEST,
          error: 'Bad Request',
          errorCode: buildErrorCode('ForeignKeyConstraintViolation'),
          message: 'Foreign key constraint failed',
        };
      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          error: 'Internal Server Error',
          errorCode: buildErrorCode('DatabaseError'),
          message: 'Database error',
        };
    }
  }

  private fallbackCodeForStatus(status: number): string {
    switch (status as HttpStatus) {
      case HttpStatus.BAD_REQUEST:
        return 'ValidationFailed';
      case HttpStatus.UNAUTHORIZED:
        return 'Unauthorized';
      case HttpStatus.FORBIDDEN:
        return 'Forbidden';
      case HttpStatus.NOT_FOUND:
        return 'NotFound';
      case HttpStatus.CONFLICT:
        return 'Conflict';
      default:
        return 'HttpError';
    }
  }
}
