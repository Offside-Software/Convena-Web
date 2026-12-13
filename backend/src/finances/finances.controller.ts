import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator.js';
import { FinancesService } from './finances.service.js';
import {
  CreateExpenseDto,
  UpdateCategoryBudgetDto,
  UpdateExpenseDto,
  VerifySpjDto,
} from './dto/finance.dto.js';

@ApiTags('Finances')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finances')
export class FinancesController {
  constructor(private readonly financesService: FinancesService) {}

  @Get('summary/:eventId')
  @ApiOperation({ summary: 'Get RAB budget summary & category allocations for an event' })
  getBudgetSummary(@Param('eventId') eventId: string) {
    return this.financesService.getBudgetSummary(eventId);
  }

  @Get('expenses/:eventId')
  @ApiOperation({ summary: 'Get all SPJ expense records for an event' })
  getExpenses(@Param('eventId') eventId: string) {
    return this.financesService.getExpenses(eventId);
  }

  @Patch('summary/:eventId/category')
  @ApiOperation({ summary: 'Update planned RAB amount for a category' })
  updateCategoryBudget(
    @Param('eventId') eventId: string,
    @Body() dto: UpdateCategoryBudgetDto,
  ) {
    return this.financesService.updateCategoryBudget(eventId, dto);
  }

  @Post('expenses/:eventId')
  @ApiOperation({ summary: 'Record a new SPJ expense' })
  addExpense(
    @Param('eventId') eventId: string,
    @Body() dto: CreateExpenseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.financesService.addExpense(eventId, dto, user.name, user.id);
  }

  @Patch('expenses/:eventId/:expenseId')
  @ApiOperation({ summary: 'Update an existing SPJ expense' })
  updateExpense(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @Body() dto: UpdateExpenseDto,
  ) {
    return this.financesService.updateExpense(eventId, expenseId, dto);
  }

  @Delete('expenses/:eventId/:expenseId')
  @ApiOperation({ summary: 'Delete an SPJ expense' })
  deleteExpense(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
  ) {
    return this.financesService.deleteExpense(eventId, expenseId);
  }

  @Patch('expenses/:eventId/:expenseId/verify')
  @ApiOperation({ summary: 'Approve or reject an SPJ receipt' })
  verifySpj(
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @Body() dto: VerifySpjDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.financesService.verifySpj(eventId, expenseId, dto, user.name, user.id);
  }
}
