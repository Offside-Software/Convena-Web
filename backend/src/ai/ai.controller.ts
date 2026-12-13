import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { AnalyzeBudgetDto, GenerateProposalEmailDto } from './dto/ai.dto.js';

@ApiTags('AI / LLM Integration')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generate-proposal-email')
  @ApiOperation({ summary: 'Generate sponsorship proposal email draft using Groq/Gemini LLM' })
  generateProposalEmail(@Body() dto: GenerateProposalEmailDto) {
    return this.aiService.generateProposalEmail(dto);
  }

  @Post('analyze-budget')
  @ApiOperation({ summary: 'Analyze event RAB & SPJ expenses using Groq/Gemini LLM' })
  analyzeBudget(@Body() dto: AnalyzeBudgetDto) {
    return this.aiService.analyzeBudget(dto);
  }
}
