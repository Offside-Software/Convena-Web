import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { sanitizeOptionalString, sanitizeString } from '../../common/utils/sanitize.js';

export class RegisterDto {
  @ApiProperty({ example: 'Raissa Putri' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Transform(({ value }) => sanitizeString(value))
  name: string;

  @ApiProperty({ example: 'raissa@telkomuniversity.ac.id' })
  @IsEmail()
  @Transform(({ value }) => sanitizeString(value).toLowerCase())
  email: string;

  @ApiProperty({ example: 'Password123!' })
  @IsString()
  @MinLength(6)
  @MaxLength(100)
  password: string;

  @ApiPropertyOptional({ example: 'raissa' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  @Transform(({ value }) => sanitizeOptionalString(value))
  username?: string;

  @ApiPropertyOptional({ example: 'Telkom University' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => sanitizeOptionalString(value))
  university?: string;

  @ApiPropertyOptional({ example: 'HMRPL' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => sanitizeOptionalString(value))
  company?: string;

  @ApiPropertyOptional({ example: 'student' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  role?: string;
}

export class LoginDto {
  @ApiPropertyOptional({ example: 'raissa@telkomuniversity.ac.id' })
  @IsOptional()
  @IsEmail()
  @Transform(({ value }) => sanitizeOptionalString(value)?.toLowerCase())
  email?: string;

  @ApiPropertyOptional({ example: 'raissa@telkomuniversity.ac.id' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value)?.toLowerCase())
  identifier?: string;

  @ApiProperty({ example: 'Password123!' })
  @IsString()
  @MinLength(6)
  password: string;
}
