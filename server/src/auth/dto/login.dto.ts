import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'reader@example.com',
    format: 'email',
  })
  @IsEmail()
  declare email: string;

  @ApiProperty({ example: 'P@ssw0rd!' })
  @IsString()
  declare password: string;
}
