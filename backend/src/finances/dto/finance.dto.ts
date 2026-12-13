import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { sanitizeOptionalString, sanitizeString } from '../../common/utils/sanitize.js';

export const EXPENSE_CATEGORIES = [
  'venue',
  'catering',
  'equipment',
  'marketing',
  'speaker_honor',
  'logistics',
  'other',
] as const;

export type ExpenseCategoryDtoType = (typeof EXPENSE_CATEGORIES)[number];

export class UpdateCategoryBudgetDto {
  @ApiProperty({ enum: EXPENSE_CATEGORIES, example: 'venue' })
  @IsIn(EXPENSE_CATEGORIES)
  category: ExpenseCategoryDtoType;

  @ApiProperty({ example: 15000000 })
  @IsNumber()
  @Min(0)
  plannedAmount: number;
}

export class CreateExpenseDto {
  @ApiProperty({ example: 'Sewa Sound System Line Array' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  @Transform(({ value }) => sanitizeString(value))
  title: string;

  @ApiProperty({ enum: EXPENSE_CATEGORIES, example: 'equipment' })
  @IsIn(EXPENSE_CATEGORIES)
  category: ExpenseCategoryDtoType;

  @ApiProperty({ example: 3500000 })
  @IsNumber()
  @Min(1)
  amount: number;

  @ApiPropertyOptional({ example: 'https://example.com/receipt.pdf' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  receiptUrl?: string;

  @ApiPropertyOptional({ example: '2026-11-15' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  receiptDate?: string;

  @ApiPropertyOptional({ example: 'Divisi Logistik' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(({ value }) => sanitizeOptionalString(value))
  division?: string;

  @ApiPropertyOptional({ example: 'Raissa (Panitia)' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(({ value }) => sanitizeOptionalString(value))
  submittedBy?: string;

  @ApiPropertyOptional({ example: 'Nota DP 50% vendor audio' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) => sanitizeOptionalString(value))
  notes?: string;
}

export class UpdateExpenseDto {
  @ApiPropertyOptional({ example: 'Sewa Sound System Update' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  @Transform(({ value }) => sanitizeOptionalString(value))
  title?: string;

  @ApiPropertyOptional({ enum: EXPENSE_CATEGORIES })
  @IsOptional()
  @IsIn(EXPENSE_CATEGORIES)
  category?: ExpenseCategoryDtoType;

  @ApiPropertyOptional({ example: 4000000 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  amount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  receiptUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  receiptDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(({ value }) => sanitizeOptionalString(value))
  division?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) => sanitizeOptionalString(value))
  notes?: string;
}

export class VerifySpjDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  approved: boolean;

  @ApiPropertyOptional({ example: 'Kuitansi valid dan sesuai RAB.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) => sanitizeOptionalString(value))
  notes?: string;
}
