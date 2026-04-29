import { HttpStatus } from '@nestjs/common';
import { DomainException } from '@common/errors/domain.exception';
import { AuthErrorCode } from '@auth/enums/auth-error-codes.enum';

export class InvalidRefreshTokenException extends DomainException {
  constructor() {
    super(
      AuthErrorCode.InvalidRefreshToken,
      'Refresh token is invalid or expired',
      HttpStatus.UNAUTHORIZED,
    );
  }
}
