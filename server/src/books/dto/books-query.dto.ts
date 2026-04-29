import { IsOptional, IsString, IsNumber, IsEnum, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SortOrder } from '@common/enums/sort.enum';
import { PAGINATION } from '@common/constants/pagination.constants';
import { BookOrderBy } from '@books/enums/book-order-by.enum';

export class BooksQueryDto {
  @ApiPropertyOptional({ description: 'Full-text search across title, author, description' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ default: PAGINATION.DEFAULT_OFFSET, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  offset?: number = PAGINATION.DEFAULT_OFFSET;

  @ApiPropertyOptional({
    default: PAGINATION.DEFAULT_COUNT,
    minimum: 1,
    maximum: PAGINATION.MAX_COUNT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(PAGINATION.MAX_COUNT)
  count?: number = PAGINATION.DEFAULT_COUNT;

  @ApiPropertyOptional({ enum: BookOrderBy, default: BookOrderBy.CREATED_AT })
  @IsOptional()
  @IsEnum(BookOrderBy)
  orderBy?: BookOrderBy = BookOrderBy.CREATED_AT;

  @ApiPropertyOptional({ enum: SortOrder, default: SortOrder.ASC })
  @IsOptional()
  @IsEnum(SortOrder)
  order?: SortOrder = SortOrder.ASC;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;
}
