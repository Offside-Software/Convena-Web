import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateExpenseDto,
  UpdateCategoryBudgetDto,
  UpdateExpenseDto,
  VerifySpjDto,
} from './dto/finance.dto.js';

const DEFAULT_CATEGORIES: { category: string; label: string }[] = [
  { category: 'venue', label: 'Sewa Gedung & Aula' },
  { category: 'catering', label: 'Konsumsi Peserta & Panitia' },
  { category: 'equipment', label: 'Sound, Lighting & Stage' },
  { category: 'marketing', label: 'Publikasi & Cetak Spanduk' },
  { category: 'speaker_honor', label: 'Honorarium Pembicara & Juri' },
  { category: 'logistics', label: 'Merchandise & Swag Kit' },
  { category: 'other', label: 'Biaya Lain-lain & Tak Terduga' },
];

@Injectable()
export class FinancesService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureEventExists(eventId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });
    if (event) return;

    if (eventId === 'evt-arkavidia-2026') {
      const anyUser = await this.prisma.user.findFirst({ select: { id: true } });
      if (anyUser) {
        await this.prisma.event.create({
          data: {
            id: 'evt-arkavidia-2026',
            createdBy: anyUser.id,
            title: 'Arkavidia 9.0: National Tech Festival & Hackathon',
            slug: 'arkavidia-9-2026',
            category: 'festival',
            status: 'published',
            startDate: '2026-10-24T08:00:00Z',
            endDate: '2026-10-25T17:00:00Z',
            organizationName: 'HMIF ITB',
            company: 'Institut Teknologi Bandung',
          },
        });
        return;
      }
    }

    throw new NotFoundException(`Event dengan ID ${eventId} tidak ditemukan.`);
  }

  private async ensureDefaultCategories(eventId: string) {
    const existing = await this.prisma.budgetCategoryPlan.findMany({
      where: { eventId },
    });
    if (existing.length > 0) return existing;

    await this.prisma.budgetCategoryPlan.createMany({
      data: DEFAULT_CATEGORIES.map((c) => ({
        eventId,
        category: c.category,
        label: c.label,
        plannedAmount: 0,
      })),
      skipDuplicates: true,
    });

    return this.prisma.budgetCategoryPlan.findMany({
      where: { eventId },
    });
  }

  async getBudgetSummary(eventId: string) {
    await this.ensureEventExists(eventId);
    const plans = await this.ensureDefaultCategories(eventId);
    const expenses = await this.prisma.expenseRecord.findMany({
      where: { eventId },
    });

    const activeExpenses = expenses.filter((e) => e.spjStatus !== 'rejected');

    const categories = DEFAULT_CATEGORIES.map((def) => {
      const plan = plans.find((p) => p.category === def.category);
      const spentAmount = activeExpenses
        .filter((e) => e.category === def.category)
        .reduce((sum, e) => sum + e.amount, 0);

      return {
        id: plan?.id,
        eventId,
        category: def.category,
        label: plan?.label ?? def.label,
        plannedAmount: plan?.plannedAmount ?? 0,
        spentAmount,
      };
    });

    const totalBudgetPlanned = categories.reduce((sum, c) => sum + c.plannedAmount, 0);
    const totalExpenseRealized = activeExpenses.reduce((sum, e) => sum + e.amount, 0);
    const remainingBudget = totalBudgetPlanned - totalExpenseRealized;
    const pendingSpjCount = expenses.filter((e) => e.spjStatus === 'submitted').length;

    return {
      eventId,
      totalBudgetPlanned,
      totalIncomeRealized: 0,
      totalExpenseRealized,
      remainingBudget,
      pendingSpjCount,
      categories,
    };
  }

  async getExpenses(eventId: string) {
    await this.ensureEventExists(eventId);
    return this.prisma.expenseRecord.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateCategoryBudget(eventId: string, dto: UpdateCategoryBudgetDto) {
    await this.ensureEventExists(eventId);
    await this.ensureDefaultCategories(eventId);

    const def = DEFAULT_CATEGORIES.find((c) => c.category === dto.category);
    await this.prisma.budgetCategoryPlan.upsert({
      where: {
        eventId_category: {
          eventId,
          category: dto.category,
        },
      },
      update: {
        plannedAmount: dto.plannedAmount,
      },
      create: {
        eventId,
        category: dto.category,
        label: def?.label ?? dto.category,
        plannedAmount: dto.plannedAmount,
      },
    });

    return this.getBudgetSummary(eventId);
  }

  async addExpense(eventId: string, dto: CreateExpenseDto, userName?: string, userId?: string) {
    await this.ensureEventExists(eventId);
    return this.prisma.expenseRecord.create({
      data: {
        eventId,
        title: dto.title,
        category: dto.category,
        amount: dto.amount,
        receiptUrl: dto.receiptUrl ?? null,
        receiptDate: dto.receiptDate ?? new Date().toISOString().split('T')[0],
        submittedById: userId ?? null,
        submittedBy: dto.submittedBy || userName || 'Panitia',
        division: dto.division || 'Divisi Kepanitiaan',
        spjStatus: 'submitted',
        notes: dto.notes ?? null,
      },
    });
  }

  async updateExpense(eventId: string, expenseId: string, dto: UpdateExpenseDto) {
    const existing = await this.prisma.expenseRecord.findFirst({
      where: { id: expenseId, eventId },
    });
    if (!existing) {
      throw new NotFoundException('Catatan pengeluaran tidak ditemukan.');
    }

    return this.prisma.expenseRecord.update({
      where: { id: expenseId },
      data: {
        title: dto.title ?? existing.title,
        category: dto.category ?? existing.category,
        amount: dto.amount ?? existing.amount,
        receiptUrl: dto.receiptUrl !== undefined ? dto.receiptUrl : existing.receiptUrl,
        receiptDate: dto.receiptDate ?? existing.receiptDate,
        division: dto.division ?? existing.division,
        notes: dto.notes !== undefined ? dto.notes : existing.notes,
      },
    });
  }

  async deleteExpense(eventId: string, expenseId: string) {
    const existing = await this.prisma.expenseRecord.findFirst({
      where: { id: expenseId, eventId },
    });
    if (!existing) {
      throw new NotFoundException('Catatan pengeluaran tidak ditemukan.');
    }

    await this.prisma.expenseRecord.delete({ where: { id: expenseId } });
    return { success: true, message: 'Pengeluaran berhasil dihapus.' };
  }

  async verifySpj(
    eventId: string,
    expenseId: string,
    dto: VerifySpjDto,
    approverName?: string,
    approverId?: string,
  ) {
    const existing = await this.prisma.expenseRecord.findFirst({
      where: { id: expenseId, eventId },
    });
    if (!existing) {
      throw new NotFoundException('Catatan pengeluaran tidak ditemukan.');
    }

    return this.prisma.expenseRecord.update({
      where: { id: expenseId },
      data: {
        spjStatus: dto.approved ? 'verified' : 'rejected',
        approvedById: approverId ?? null,
        approvedBy: approverName || 'Bendahara',
        notes: dto.notes !== undefined ? dto.notes : existing.notes,
      },
    });
  }
}
