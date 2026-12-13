import { Module } from '@nestjs/common';
import { FinancesController } from './finances.controller.js';
import { FinancesService } from './finances.service.js';

@Module({
  controllers: [FinancesController],
  providers: [FinancesService],
  exports: [FinancesService],
})
export class FinancesModule {}
