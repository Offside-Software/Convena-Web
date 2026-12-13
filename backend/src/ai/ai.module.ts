import { Module } from '@nestjs/common';
import { FinancesModule } from '../finances/finances.module.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';

@Module({
  imports: [FinancesModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
