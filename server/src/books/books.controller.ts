import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiParam } from '@nestjs/swagger';
import { BooksService } from '@books/books.service';
import { BooksQueryDto } from '@books/dto/books-query.dto';
import { CreateBookDto } from '@books/dto/create-book.dto';
import { UpdateBookDto } from '@books/dto/update-book.dto';
import { BookResponseDto } from '@books/dto/book-response.dto';
import { PAGINATION } from '@common/constants/pagination.constants';

@ApiTags('books')
@Controller('books')
export class BooksController {
  constructor(private readonly books: BooksService) {}

  @Get()
  @ApiOperation({ summary: 'List books with pagination, search, filter, sort' })
  @ApiHeader({
    name: 'X-Total',
    description: 'Total matching records',
    schema: { type: 'integer' },
  })
  @ApiHeader({ name: 'X-Offset', description: 'Offset used', schema: { type: 'integer' } })
  @ApiHeader({ name: 'X-Count', description: 'Page size used', schema: { type: 'integer' } })
  @ApiResponse({ status: 200, type: [BookResponseDto] })
  async findAll(
    @Query() query: BooksQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<BookResponseDto[]> {
    const { books, total } = await this.books.findAll(query);

    res.header('X-Total', total.toString());
    res.header('X-Offset', (query.offset ?? PAGINATION.DEFAULT_OFFSET).toString());
    res.header('X-Count', (query.count ?? PAGINATION.DEFAULT_COUNT).toString());

    return books;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single book by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: BookResponseDto })
  @ApiResponse({ status: 404, description: 'Book not found' })
  async findOne(@Param('id') id: string): Promise<BookResponseDto> {
    return this.books.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new book' })
  @ApiResponse({ status: 201, type: BookResponseDto })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  async create(@Body() dto: CreateBookDto): Promise<BookResponseDto> {
    return this.books.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Partially update a book' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: BookResponseDto })
  @ApiResponse({ status: 404, description: 'Book not found' })
  async update(@Param('id') id: string, @Body() dto: UpdateBookDto): Promise<BookResponseDto> {
    return this.books.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a book' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Book not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.books.remove(id);
  }
}
