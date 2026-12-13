import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsIn, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { sanitizeOptionalString, sanitizeString } from '../../common/utils/sanitize.js';

export class CreateSponsorPackageDto {
  @ApiProperty({ example: 'Platinum Sponsor' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  name: string;

  @ApiProperty({ example: 'platinum', enum: ['platinum', 'gold', 'silver'] })
  @IsString()
  tier: string;

  @ApiProperty({ example: 50000000 })
  @IsInt()
  @Min(0)
  price: number;

  @ApiPropertyOptional({ type: [String], example: ['Main Stage Logo', 'VIP Booth'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  benefits?: string[];

  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @IsInt()
  @Min(1)
  slotsTotal?: number;
}

export const PIPELINE_STAGES = [
  'prospect',
  'contacted',
  'proposal_sent',
  'negotiating',
  'committed',
  'paid',
  'confirmed',
  'rejected',
] as const;

export class CreateSponsorLeadDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  eventId?: string;

  @ApiProperty({ example: 'PT Telkom Indonesia' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  companyName: string;

  @ApiProperty({ example: 'Budi Santoso' })
  @IsString()
  @MinLength(2)
  @Transform(({ value }) => sanitizeString(value))
  contactPerson: string;

  @ApiPropertyOptional({ example: 'budi@telkom.co.id' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  contactEmail?: string;

  @ApiProperty({ example: 'Platinum Partner' })
  @IsString()
  @Transform(({ value }) => sanitizeString(value))
  packageName: string;

  @ApiPropertyOptional({ example: 25000000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  dealValue?: number;
}

export class UpdateSponsorStageDto {
  @ApiProperty({ enum: PIPELINE_STAGES, example: 'negotiating' })
  @IsIn(PIPELINE_STAGES)
  stage: string;
}
