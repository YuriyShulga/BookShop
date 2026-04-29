import { HttpException } from '@nestjs/common';
import { buildErrorCode } from '@common/errors/error-code.constants';

export class DomainException extends HttpException {
  public readonly errorCode: string;

  constructor(shortCode: string, message: string, status: number) {
    const errorCode = buildErrorCode(shortCode);
    super({ message, errorCode }, status);
    this.errorCode = errorCode;
  }
}
