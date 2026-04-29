import { HttpStatus } from '@nestjs/common';
import { DomainException } from '@common/errors/domain.exception';
import { AuthErrorCode } from '@auth/enums/auth-error-codes.enum';

export class InvalidCredentialsException extends DomainException {
  constructor() {
    super(AuthErrorCode.InvalidCredentials, 'Invalid email or password', HttpStatus.UNAUTHORIZED);
  }
}
