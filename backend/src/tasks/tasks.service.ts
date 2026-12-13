import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto, UpdateTaskDto } from './dto/task.dto.js';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async getTasks(eventId: string) {
    return this.prisma.committeeTask.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTask(eventId: string, dto: CreateTaskDto) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundException(`Event ${eventId} tidak ditemukan.`);
    }

    return this.prisma.committeeTask.create({
      data: {
        eventId,
        title: dto.title,
        description: dto.description ?? '',
        assigneeId: dto.assigneeId ?? null,
        assigneeName: dto.assigneeName || 'Panitia',
        division: dto.division || 'Umum',
        dueDate: dto.dueDate || '',
        status: dto.status || 'todo',
      },
    });
  }

  async updateTask(eventId: string, taskId: string, dto: UpdateTaskDto) {
    const existing = await this.prisma.committeeTask.findFirst({
      where: { id: taskId, eventId },
    });
    if (!existing) {
      throw new NotFoundException('Task panitia tidak ditemukan.');
    }

    return this.prisma.committeeTask.update({
      where: { id: taskId },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
    });
  }

  async deleteTask(eventId: string, taskId: string) {
    const existing = await this.prisma.committeeTask.findFirst({
      where: { id: taskId, eventId },
    });
    if (!existing) {
      throw new NotFoundException('Task panitia tidak ditemukan.');
    }

    await this.prisma.committeeTask.delete({ where: { id: taskId } });
    return { success: true };
  }
}
