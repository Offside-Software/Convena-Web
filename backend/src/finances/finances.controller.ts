import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard, type JwtPayload } from '../auth/jwt-auth.guard.js';
import { FinancesService } from './finances.service.js';

@UseGuards(JwtAuthGuard)
@Controller('finances')
export class FinancesController {
  constructor(private readonly financesService: FinancesService) {}

  @Get('summary/:eventId')
  getSummary(
    @Param('eventId') eventId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.financesService.getSummary(eventId, user.sub);
  }

  @Patch('summary/:eventId/category')
  updateCategoryBudget(
    @Param('eventId') eventId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: { category: string; plannedAmount: number },
  ) {
    return this.financesService.updateCategoryBudget(eventId, user.sub, dto);
  }

  @Post('expenses')
  createExpenseBody(
    @CurrentUser() user: JwtPayload,
    @Body()
    dto: Parameters<FinancesService['createExpense']>[2] & { eventId: string },
  ) {
    return this.financesService.createExpense(dto.eventId, user.sub, dto);
  }

  @Get('expenses/:eventId')
  listExpenses(
    @Param('eventId') eventId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.financesService.listExpenses(eventId, user.sub);
  }

  @Post('expenses/:eventId')
  createExpense(
    @Param('eventId') eventId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: Parameters<FinancesService['createExpense']>[2],
  ) {
    return this.financesService.createExpense(eventId, user.sub, dto);
  }

  @Patch('expenses/:eventId/:expenseId')
  updateExpense(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: Parameters<FinancesService['updateExpense']>[3],
  ) {
    return this.financesService.updateExpense(
      eventId,
      expenseId,
      user.sub,
      dto,
    );
  }

  @Put('expenses/:eventId/:expenseId')
  putExpense(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: Parameters<FinancesService['updateExpense']>[3],
  ) {
    return this.financesService.updateExpense(
      eventId,
      expenseId,
      user.sub,
      dto,
    );
  }

  @Delete('expenses/:eventId/:expenseId')
  deleteExpense(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.financesService.deleteExpense(eventId, expenseId, user.sub);
  }

  @Patch('expenses/:eventId/:expenseId/verify')
  verifySpj(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: { approved: boolean; notes?: string },
  ) {
    return this.financesService.verifySpj(eventId, expenseId, user.sub, dto);
  }
}
