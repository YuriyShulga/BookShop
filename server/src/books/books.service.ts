import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma.service';
import { BooksQueryDto } from '@books/dto/books-query.dto';
import { CreateBookDto } from '@books/dto/create-book.dto';
import { UpdateBookDto } from '@books/dto/update-book.dto';
import { BookResponseDto } from '@books/dto/book-response.dto';
import { BookOrderBy } from '@books/enums/book-order-by.enum';
import { BookNotFoundException } from '@books/errors/book-not-found.exception';

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(dto: BooksQueryDto): Promise<{ books: BookResponseDto[]; total: number }> {
    const { search, offset, count, orderBy, order, minPrice, maxPrice } = dto;

    const where = {
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { author: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? { price: { gte: minPrice, lte: maxPrice } }
        : {}),
    };

    const [books, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        orderBy: { [orderBy ?? BookOrderBy.CREATED_AT]: order },
        skip: offset,
        take: count,
      }),
      this.prisma.book.count({ where }),
    ]);

    return { books: books.map((b) => new BookResponseDto(b)), total };
  }

  async findOne(id: string): Promise<BookResponseDto> {
    const book = await this.prisma.book.findUnique({ where: { id } });

    if (!book) {
      throw new BookNotFoundException(id);
    }

    return new BookResponseDto(book);
  }

  async create(dto: CreateBookDto): Promise<BookResponseDto> {
    const book = await this.prisma.book.create({ data: dto });
    return new BookResponseDto(book);
  }

  async update(id: string, dto: UpdateBookDto): Promise<BookResponseDto> {
    await this.findOne(id);
    const book = await this.prisma.book.update({ where: { id }, data: dto });
    return new BookResponseDto(book);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.book.delete({ where: { id } });
  }
}
