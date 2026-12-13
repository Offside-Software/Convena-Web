import { apiClient } from './api/client.ts'
import type { EventBudgetSummary, ExpenseRecord, ExpenseCategory } from '../types/finance.ts'

const DEFAULT_EVENT_ID = 'evt-arkavidia-2026'

export class FinanceService {
  async getBudgetSummary(eventId = DEFAULT_EVENT_ID): Promise<EventBudgetSummary> {
    return await apiClient.get<EventBudgetSummary>(`/finances/summary/${eventId}`)
  }

  async getExpenses(eventId = DEFAULT_EVENT_ID): Promise<ExpenseRecord[]> {
    return await apiClient.get<ExpenseRecord[]>(`/finances/expenses/${eventId}`)
  }

  async updateTotalBudget(
    eventId: string,
    plannedAmount: number
  ): Promise<EventBudgetSummary> {
    return await apiClient.patch<EventBudgetSummary>(
      `/finances/summary/${eventId || DEFAULT_EVENT_ID}/category`,
      { category: 'other', plannedAmount }
    )
  }

  async updateCategoryBudget(
    eventId: string,
    category: ExpenseCategory,
    plannedAmount: number
  ): Promise<EventBudgetSummary> {
    return await apiClient.patch<EventBudgetSummary>(
      `/finances/summary/${eventId || DEFAULT_EVENT_ID}/category`,
      { category, plannedAmount }
    )
  }

  async addExpense(
    expenseData: Partial<ExpenseRecord> & { eventId?: string }
  ): Promise<ExpenseRecord> {
    const eventId = expenseData.eventId || DEFAULT_EVENT_ID
    return await apiClient.post<ExpenseRecord>(`/finances/expenses/${eventId}`, expenseData)
  }

  async deleteExpense(expenseId: string, eventId = DEFAULT_EVENT_ID): Promise<boolean> {
    await apiClient.delete(`/finances/expenses/${eventId}/${expenseId}`)
    return true
  }

  async uploadReceipt(
    expenseId: string,
    receiptData: { receiptNumber?: string; receiptUrl?: string; notes?: string },
    eventId = DEFAULT_EVENT_ID
  ): Promise<ExpenseRecord> {
    return await apiClient.patch<ExpenseRecord>(
      `/finances/expenses/${eventId}/${expenseId}`,
      receiptData
    )
  }

  async verifySpj(
    expenseId: string,
    approved: boolean,
    eventId = DEFAULT_EVENT_ID
  ): Promise<ExpenseRecord> {
    return await apiClient.patch<ExpenseRecord>(
      `/finances/expenses/${eventId}/${expenseId}/verify`,
      { approved }
    )
  }
}

export const financeService = new FinanceService()
