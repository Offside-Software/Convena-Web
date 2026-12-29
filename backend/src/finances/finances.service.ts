import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DEFAULT_BUDGET_CATEGORIES } from '../common/constants.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class FinancesService {
  constructor(private readonly prisma: PrismaService) {}

  private async requireEventMember(
    eventId: string,
    userId: string,
    allowedRoles?: string[],
  ) {
    const member = await this.prisma.orm.public.EventMember.first({
      eventId,
      userId,
    });
    if (!member || member.status !== 'active') {
      throw new ForbiddenException({
        message: 'Anda tidak memiliki akses ke keuangan event ini',
        code: 'FORBIDDEN',
      });
    }
    if (allowedRoles && !allowedRoles.includes(member.role)) {
      throw new ForbiddenException({
        message: 'Anda tidak memiliki izin untuk aksi keuangan ini',
        code: 'FORBIDDEN',
      });
    }
    return member;
  }

  private async ensureDefaultCategories(eventId: string) {
    const existing = await this.prisma.orm.public.EventBudgetCategory.where({
      eventId,
    }).all();

    if (existing.length === 0) {
      for (const cat of DEFAULT_BUDGET_CATEGORIES) {
        await this.prisma.orm.public.EventBudgetCategory.create({
          eventId,
          category: cat.category,
          label: cat.label,
          plannedAmount: 0,
        });
      }
      return this.prisma.orm.public.EventBudgetCategory.where({
        eventId,
      }).all();
    }
    return existing;
  }

  async getSummary(eventId: string, userId: string) {
    await this.requireEventMember(eventId, userId);

    const categories = await this.ensureDefaultCategories(eventId);
    const expenses = await this.prisma.orm.public.EventExpense.where({
      eventId,
    }).all();

    const registrations = await this.prisma.orm.public.EventRegistration.where({
      eventId,
      paymentStatus: 'paid',
    }).all();

    const totalIncomeRealized = registrations.reduce(
      (sum, r) => sum + (r.price ?? 0),
      0,
    );

    const spentByCat = new Map<string, number>();
    let totalExpenseRealized = 0;
    let pendingSpjCount = 0;

    for (const exp of expenses) {
      if (exp.spjStatus === 'pending' || exp.spjStatus === 'submitted') {
        pendingSpjCount += 1;
      }
      if (exp.spjStatus !== 'rejected') {
        totalExpenseRealized += exp.amount;
        spentByCat.set(
          exp.category,
          (spentByCat.get(exp.category) ?? 0) + exp.amount,
        );
      }
    }

    const totalBudgetPlanned = categories.reduce(
      (sum, c) => sum + c.plannedAmount,
      0,
    );

    return {
      eventId,
      totalBudgetPlanned,
      totalIncomeRealized,
      totalExpenseRealized,
      remainingBudget: totalBudgetPlanned - totalExpenseRealized,
      pendingSpjCount,
      categories: categories.map((c) => ({
        id: c.id,
        eventId: c.eventId,
        category: c.category,
        label: c.label,
        plannedAmount: c.plannedAmount,
        spentAmount: spentByCat.get(c.category) ?? 0,
      })),
    };
  }

  async updateCategoryBudget(
    eventId: string,
    userId: string,
    dto: { category: string; plannedAmount: number },
  ) {
    await this.requireEventMember(eventId, userId, [
      'owner',
      'admin',
      'treasurer',
    ]);

    const existing = await this.prisma.orm.public.EventBudgetCategory.first({
      eventId,
      category: dto.category,
    });

    if (!existing) {
      const label =
        DEFAULT_BUDGET_CATEGORIES.find((c) => c.category === dto.category)
          ?.label ?? dto.category;
      return this.prisma.orm.public.EventBudgetCategory.create({
        eventId,
        category: dto.category,
        label,
        plannedAmount: dto.plannedAmount,
      });
    }

    return this.prisma.orm.public.EventBudgetCategory.where({
      id: existing.id,
    }).update({
      plannedAmount: dto.plannedAmount,
    });
  }

  async listExpenses(eventId: string, userId: string) {
    await this.requireEventMember(eventId, userId);

    return this.prisma.orm.public.EventExpense.where({ eventId })
      .orderBy((e) => e.createdAt.desc())
      .all();
  }

  async createExpense(
    eventId: string,
    userId: string,
    dto: {
      title: string;
      category: string;
      amount: number;
      receiptUrl?: string;
      receiptDate?: string;
      division?: string;
      submittedBy?: string;
      notes?: string;
    },
  ) {
    if (!eventId) {
      throw new BadRequestException({
        message: 'eventId wajib diisi',
        code: 'MISSING_EVENT_ID',
      });
    }
    await this.requireEventMember(eventId, userId);

    const user = await this.prisma.orm.public.User.first({ id: userId });

    return this.prisma.orm.public.EventExpense.create({
      eventId,
      title: dto.title,
      category: dto.category,
      amount: dto.amount,
      receiptUrl: dto.receiptUrl ?? null,
      receiptDate: dto.receiptDate ? new Date(dto.receiptDate) : new Date(),
      submittedById: userId,
      submittedBy: dto.submittedBy ?? user?.displayName ?? 'Panitia',
      division: dto.division ?? 'Umum',
      spjStatus: 'submitted',
      notes: dto.notes ?? null,
    });
  }

  async updateExpense(
    eventId: string,
    expenseId: string,
    userId: string,
    dto: {
      title?: string;
      category?: string;
      amount?: number;
      receiptUrl?: string;
      receiptDate?: string;
      division?: string;
      notes?: string;
    },
  ) {
    await this.requireEventMember(eventId, userId);

    const existing = await this.prisma.orm.public.EventExpense.first({
      id: expenseId,
      eventId,
    });
    if (!existing) {
      throw new NotFoundException({
        message: 'Pengeluaran tidak ditemukan',
        code: 'EXPENSE_NOT_FOUND',
      });
    }

    return this.prisma.orm.public.EventExpense.where({ id: expenseId }).update({
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
      ...(dto.receiptUrl !== undefined ? { receiptUrl: dto.receiptUrl } : {}),
      ...(dto.receiptDate !== undefined
        ? { receiptDate: new Date(dto.receiptDate) }
        : {}),
      ...(dto.division !== undefined ? { division: dto.division } : {}),
      ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
    });
  }

  async deleteExpense(eventId: string, expenseId: string, userId: string) {
    await this.requireEventMember(eventId, userId);

    const existing = await this.prisma.orm.public.EventExpense.first({
      id: expenseId,
      eventId,
    });
    if (!existing) {
      throw new NotFoundException({
        message: 'Pengeluaran tidak ditemukan',
        code: 'EXPENSE_NOT_FOUND',
      });
    }

    await this.prisma.orm.public.EventExpense.where({ id: expenseId }).delete();
    return { message: 'Pengeluaran berhasil dihapus' };
  }

  async verifySpj(
    eventId: string,
    expenseId: string,
    userId: string,
    dto: { approved: boolean; notes?: string },
  ) {
    await this.requireEventMember(eventId, userId, [
      'owner',
      'admin',
      'treasurer',
    ]);

    const existing = await this.prisma.orm.public.EventExpense.first({
      id: expenseId,
      eventId,
    });
    if (!existing) {
      throw new NotFoundException({
        message: 'Pengeluaran tidak ditemukan',
        code: 'EXPENSE_NOT_FOUND',
      });
    }

    const user = await this.prisma.orm.public.User.first({ id: userId });

    return this.prisma.orm.public.EventExpense.where({ id: expenseId }).update({
      spjStatus: dto.approved ? 'verified' : 'rejected',
      approvedById: userId,
      approvedBy: user?.displayName ?? 'Bendahara',
      ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
    });
  }
}
