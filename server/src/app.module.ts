import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { BooksModule } from '@books/books.module';
import { PrismaModule } from '@db/prisma.module';
import { AuthModule } from '@auth/auth.module';
import { AllExceptionsFilter } from '@common/filters/all-exeptions.filter';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), BooksModule, PrismaModule, AuthModule],
  providers: [Logger, { provide: APP_FILTER, useClass: AllExceptionsFilter }],
})
export class AppModule {}
