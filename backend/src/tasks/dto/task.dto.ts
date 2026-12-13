import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { sanitizeOptionalString, sanitizeString } from '../../common/utils/sanitize.js';

export const TASK_STATUSES = ['todo', 'in_progress', 'completed', 'done'] as const;

export class CreateTaskDto {
  @ApiProperty({ example: 'Finalisasi Rundown Acara' })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  @Transform(({ value }) => sanitizeString(value))
  title: string;

  @ApiPropertyOptional({ example: 'Koordinasi dengan MC dan pembicara' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) => sanitizeOptionalString(value))
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  assigneeId?: string | null;

  @ApiPropertyOptional({ example: 'Raissa' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  assigneeName?: string;

  @ApiPropertyOptional({ example: 'Acara' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  division?: string;

  @ApiPropertyOptional({ example: '2026-11-18' })
  @IsOptional()
  @IsString()
  dueDate?: string;

  @ApiPropertyOptional({ enum: TASK_STATUSES, default: 'todo' })
  @IsOptional()
  @IsIn(TASK_STATUSES)
  status?: string;
}

export class UpdateTaskDto {
  @ApiPropertyOptional({ enum: TASK_STATUSES })
  @IsOptional()
  @IsIn(TASK_STATUSES)
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(({ value }) => sanitizeOptionalString(value))
  description?: string;
}
