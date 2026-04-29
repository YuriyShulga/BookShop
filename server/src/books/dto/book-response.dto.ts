import { Book } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class BookResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  declare id: string;

  @ApiProperty({ example: 'The Hobbit' })
  declare title: string;

  @ApiProperty({ example: 'J.R.R. Tolkien' })
  declare author: string;

  @ApiProperty({ example: 'A fantasy novel.', nullable: true })
  declare description: string | null;

  @ApiProperty({ example: 19.99 })
  price: number;

  @ApiProperty({ example: 10 })
  declare stock: number;

  @ApiProperty()
  declare createdAt: Date;

  @ApiProperty()
  declare updatedAt: Date;

  constructor(book: Book) {
    Object.assign(this, book);
    this.price = Number(book.price);
  }
}
