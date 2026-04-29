import { HttpStatus } from '@nestjs/common';
import { DomainException } from '@common/errors/domain.exception';
import { BookErrorCode } from '@books/enums/book-error-codes.enum';

export class BookNotFoundException extends DomainException {
  constructor(id: string) {
    super(BookErrorCode.NotFound, `Book with id ${id} not found`, HttpStatus.NOT_FOUND);
  }
}
