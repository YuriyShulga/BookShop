import { HttpStatus } from '@nestjs/common';
import { DomainException } from '@common/errors/domain.exception';
import { AuthErrorCode } from '@auth/enums/auth-error-codes.enum';

export class EmailAlreadyTakenException extends DomainException {
  constructor(email: string) {
    super(
      AuthErrorCode.EmailAlreadyTaken,
      `Email ${email} is already registered`,
      HttpStatus.CONFLICT,
    );
  }
}
