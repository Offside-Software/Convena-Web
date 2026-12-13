import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { sanitizeOptionalString, sanitizeString } from '../../common/utils/sanitize.js';

export class CreateEventDto {
  @ApiProperty({ example: 'Telkom University Software Engineering Hackathon 2026' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  @Transform(({ value }) => sanitizeString(value))
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  organizationId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  shortDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bannerUrl?: string;

  @ApiProperty({ example: 'competition' })
  @IsString()
  category: string;

  @ApiPropertyOptional({ example: 'published' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 'public' })
  @IsOptional()
  @IsString()
  visibility?: string;

  @ApiProperty({ example: '2026-11-20T08:00:00Z' })
  @IsString()
  startDate: string;

  @ApiProperty({ example: '2026-11-21T17:00:00Z' })
  @IsString()
  endDate: string;

  @ApiPropertyOptional({ example: 'offline' })
  @IsOptional()
  @IsString()
  locationType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  venueName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  onlineUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  latitude?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  longitude?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  organizationName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  company?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  university?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  ticketTiers?: unknown[];
}

export class UpdateEventDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  @Transform(({ value }) => sanitizeOptionalString(value))
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  shortDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bannerUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  venueName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  ticketTiers?: unknown[];
}

export class RegisterTicketDto {
  @ApiProperty({ example: 'Raissa Putri' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  name: string;

  @ApiProperty({ example: 'raissa@telkomuniversity.ac.id' })
  @IsString()
  @Transform(({ value }) => sanitizeString(value).toLowerCase())
  email: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tierId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  institution?: string;
}

export class AttendEventDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  qrPayload?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ticketCode?: string;
}

export class InviteEventMemberDto {
  @ApiProperty({ example: 'panitia@telkomuniversity.ac.id' })
  @IsString()
  @Transform(({ value }) => sanitizeString(value).toLowerCase())
  email: string;

  @ApiProperty({ example: 'committee' })
  @IsString()
  role: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  customTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  division?: string;
}

export class UpdateEventMemberDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  customTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  division?: string;
}
