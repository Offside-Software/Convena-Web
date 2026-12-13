import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { FinancesService } from './finances.service.js';

describe('FinancesService', () => {
  let service: FinancesService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      event: {
        findUnique: vi.fn().mockResolvedValue({ id: 'evt-1' }),
      },
      budgetCategoryPlan: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'p1', eventId: 'evt-1', category: 'venue', label: 'Sewa Gedung & Aula', plannedAmount: 10000000 },
          { id: 'p2', eventId: 'evt-1', category: 'catering', label: 'Konsumsi Peserta & Panitia', plannedAmount: 5000000 },
        ]),
        createMany: vi.fn().mockResolvedValue({ count: 7 }),
        upsert: vi.fn().mockResolvedValue({}),
      },
      expenseRecord: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'e1', eventId: 'evt-1', category: 'venue', amount: 4000000, spjStatus: 'verified' },
          { id: 'e2', eventId: 'evt-1', category: 'catering', amount: 1500000, spjStatus: 'submitted' },
          { id: 'e3', eventId: 'evt-1', category: 'catering', amount: 2000000, spjStatus: 'rejected' },
        ]),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };

    service = new FinancesService(prismaMock);
  });

  it('should calculate budget summary and exclude rejected expenses from realized total', async () => {
    const summary = await service.getBudgetSummary('evt-1');

    expect(summary.totalBudgetPlanned).toBe(15000000);
    expect(summary.totalExpenseRealized).toBe(5500000);
    expect(summary.remainingBudget).toBe(9500000);
    expect(summary.pendingSpjCount).toBe(1);

    const venueCat = summary.categories.find((c) => c.category === 'venue');
    expect(venueCat?.spentAmount).toBe(4000000);

    const cateringCat = summary.categories.find((c) => c.category === 'catering');
    expect(cateringCat?.spentAmount).toBe(1500000);
  });

  it('should throw NotFoundException when event does not exist', async () => {
    prismaMock.event.findUnique.mockResolvedValueOnce(null);

    await expect(service.getBudgetSummary('missing-evt')).rejects.toThrow(NotFoundException);
  });

  it('should create a new expense record with submitted status', async () => {
    const created = {
      id: 'exp-new',
      eventId: 'evt-1',
      title: 'Cetak Banner',
      category: 'marketing',
      amount: 500000,
      spjStatus: 'submitted',
    };
    prismaMock.expenseRecord.create.mockResolvedValueOnce(created);

    const result = await service.addExpense(
      'evt-1',
      {
        title: 'Cetak Banner',
        category: 'marketing',
        amount: 500000,
        division: 'PDD',
      },
      'Raissa',
      'usr-1',
    );

    expect(result.spjStatus).toBe('submitted');
    expect(prismaMock.expenseRecord.create).toHaveBeenCalledOnce();
  });

  it('should verify an SPJ receipt and set approvedBy', async () => {
    prismaMock.expenseRecord.findFirst.mockResolvedValueOnce({
      id: 'e2',
      eventId: 'evt-1',
      notes: null,
    });
    prismaMock.expenseRecord.update.mockResolvedValueOnce({
      id: 'e2',
      spjStatus: 'verified',
      approvedBy: 'Raissa',
    });

    const result = await service.verifySpj('evt-1', 'e2', { approved: true }, 'Raissa', 'usr-1');
    expect(result.spjStatus).toBe('verified');
    expect(result.approvedBy).toBe('Raissa');
  });
});
