import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { sanitizeOptionalString, sanitizeString } from '../../common/utils/sanitize.js';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'HMRPL Telkom University' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  @Transform(({ value }) => sanitizeString(value))
  name: string;

  @ApiPropertyOptional({ example: 'himpunan' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiProperty({ example: 'Telkom University' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  university: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  logoUrl?: string;
}

export class UpdateOrganizationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  university?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  description?: string;
}

export class CreateRoleDto {
  @ApiProperty({ example: 'Bendahara Umum' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  description?: string;

  @ApiProperty({ type: [String], example: ['finance.read', 'finance.write'] })
  @IsArray()
  @IsString({ each: true })
  permissions: string[];
}

export class UpdateRoleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  description?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];
}

export class AddOrgMemberDto {
  @ApiProperty({ example: 'anggota@telkomuniversity.ac.id' })
  @IsString()
  @Transform(({ value }) => sanitizeString(value).toLowerCase())
  email: string;

  @ApiProperty()
  @IsString()
  roleId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  division?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  customTitle?: string;
}

export class UpdateOrgMemberDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  roleId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  division?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  customTitle?: string;
}
