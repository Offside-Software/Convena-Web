import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { sanitizeOptionalString, sanitizeString } from '../../common/utils/sanitize.js';

export class GenerateProposalEmailDto {
  @ApiProperty({ example: 'PT Telkom Indonesia' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  companyName: string;

  @ApiProperty({ example: 'Bapak Budi Santoso' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  contactPerson: string;

  @ApiProperty({ example: 'Platinum Sponsor' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  packageName: string;

  @ApiProperty({ example: 'Telkom University Software Engineering Hackathon 2026' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  eventTitle: string;

  @ApiPropertyOptional({ enum: ['formal', 'warm'], default: 'formal' })
  @IsOptional()
  @IsIn(['formal', 'warm'])
  tone?: 'formal' | 'warm';
}

export class AnalyzeBudgetDto {
  @ApiProperty({ example: 'event-uuid-123' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  eventId: string;

  @ApiPropertyOptional({ example: 'Berikan rekomendasi efisiensi biaya untuk pos konsumsi dan venue' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  question?: string;
}
