import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiService } from './ai.service.js';

describe('AiService', () => {
  let service: AiService;
  let configMock: any;
  let financesMock: any;

  beforeEach(() => {
    configMock = {
      get: vi.fn().mockReturnValue(''),
    };
    financesMock = {
      getBudgetSummary: vi.fn().mockResolvedValue({
        eventId: 'evt-1',
        totalBudgetPlanned: 10000000,
        totalExpenseRealized: 6000000,
        remainingBudget: 4000000,
        pendingSpjCount: 1,
        categories: [
          {
            category: 'venue',
            label: 'Sewa Gedung & Aula',
            plannedAmount: 5000000,
            spentAmount: 6000000,
          },
        ],
      }),
    };

    service = new AiService(configMock, financesMock);
  });

  it('should generate a sponsorship proposal email draft', async () => {
    const res = await service.generateProposalEmail({
      companyName: 'PT Telkom Indonesia',
      contactPerson: 'Budi Santoso',
      packageName: 'Platinum',
      eventTitle: 'Hackathon 2026',
    });

    expect(res.draft).toContain('PT Telkom Indonesia');
    expect(res.draft).toContain('Hackathon 2026');
  });

  it('should analyze event budget and flag over-budget categories', async () => {
    const res = await service.analyzeBudget({ eventId: 'evt-1' });

    expect(res.eventId).toBe('evt-1');
    expect(res.analysis).toContain('Sewa Gedung & Aula');
    expect(res.summary.totalBudgetPlanned).toBe(10000000);
  });
});
