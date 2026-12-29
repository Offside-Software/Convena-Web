import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';
import { Subject, filter, map } from 'rxjs';
import {
  DEFAULT_BUDGET_CATEGORIES,
  DEFAULT_CAMPUS,
  generateSlug,
} from '../common/constants.js';
import { PrismaService } from '../prisma/prisma.service.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AttendanceStreamEvent {
  eventType: string;
  eventId: string;
  eventTitle: string;
  alreadyCheckedIn: boolean;
  message: string;
  registration: Record<string, unknown>;
  timestamp: string;
}

@Injectable()
export class EventsService {
  private readonly attendanceSubject = new Subject<AttendanceStreamEvent>();

  constructor(private readonly prisma: PrismaService) {}

  getAttendanceStream(eventId: string) {
    return this.attendanceSubject.asObservable().pipe(
      filter((ev) => ev.eventId === eventId),
      map((ev) => ({ data: ev })),
    );
  }

  private async resolveEvent(idOrSlug: string) {
    const event = UUID_REGEX.test(idOrSlug)
      ? await this.prisma.orm.public.Event.first({ id: idOrSlug })
      : await this.prisma.orm.public.Event.first({ slug: idOrSlug });

    if (!event) {
      throw new NotFoundException({
        message: 'Event tidak ditemukan',
        code: 'EVENT_NOT_FOUND',
      });
    }
    return event;
  }

  private async requireEventRole(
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
        message: 'Anda bukan panitia atau anggota event ini',
        code: 'FORBIDDEN',
      });
    }
    if (allowedRoles && !allowedRoles.includes(member.role)) {
      throw new ForbiddenException({
        message: 'Anda tidak memiliki hak akses untuk aksi ini',
        code: 'FORBIDDEN',
      });
    }
    return member;
  }

  async create(
    userId: string,
    dto: {
      title: string;
      slug?: string;
      organizationId?: string;
      description?: string;
      shortDescription?: string;
      bannerUrl?: string;
      category: string;
      status?: string;
      visibility?: string;
      startDate: string;
      endDate: string;
      locationType?: string;
      venueName?: string;
      address?: string;
      city?: string;
      onlineUrl?: string;
      latitude?: number;
      longitude?: number;
      organizationName?: string;
      company?: string;
      ticketTiers?: Array<{
        id: string;
        name: string;
        price: number;
        quota: number;
        sold?: number;
        benefits?: string[];
        isAvailable?: boolean;
      }>;
    },
  ) {
    if (!dto.title?.trim() || !dto.category?.trim() || !dto.startDate || !dto.endDate) {
      throw new BadRequestException({
        message: 'Judul, kategori, tanggal mulai, dan tanggal selesai wajib diisi',
        code: 'MISSING_REQUIRED_FIELDS',
      });
    }

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new BadRequestException({
        message: 'Format tanggal tidak valid',
        code: 'INVALID_DATE',
      });
    }

    const slug = dto.slug?.trim() || generateSlug(dto.title);
    const company = dto.company?.trim() || DEFAULT_CAMPUS;

    return this.prisma.transaction(async (tx) => {
      const event = await tx.orm.public.Event.create({
        createdBy: userId,
        organizationId: dto.organizationId ?? null,
        title: dto.title.trim(),
        slug,
        description: dto.description ?? null,
        shortDescription: dto.shortDescription ?? null,
        bannerUrl: dto.bannerUrl ?? null,
        category: dto.category.trim(),
        status: dto.status ?? 'draft',
        visibility: dto.visibility ?? 'public',
        startDate,
        endDate,
        locationType: dto.locationType ?? 'offline',
        venueName: dto.venueName ?? null,
        address: dto.address ?? null,
        city: dto.city ?? null,
        onlineUrl: dto.onlineUrl ?? null,
        latitude: dto.latitude ?? null,
        longitude: dto.longitude ?? null,
        organizationName: dto.organizationName ?? null,
        company,
        ticketTiers: dto.ticketTiers ?? [],
      });

      await tx.orm.public.EventMember.create({
        eventId: event.id,
        userId,
        role: 'owner',
        division: 'Inti',
        status: 'active',
      });

      for (const cat of DEFAULT_BUDGET_CATEGORIES) {
        await tx.orm.public.EventBudgetCategory.create({
          eventId: event.id,
          category: cat.category,
          label: cat.label,
          plannedAmount: 0,
        });
      }

      return event;
    });
  }

  async listPublic(query: {
    category?: string;
    search?: string;
    company?: string;
  }) {
    let collection = this.prisma.orm.public.Event.where({
      visibility: 'public',
    });

    if (query.category) {
      collection = collection.where({ category: query.category });
    }
    if (query.company) {
      collection = collection.where({ company: query.company });
    }
    if (query.search) {
      const term = `%${query.search}%`;
      collection = collection.where((e) =>
        or(e.title.ilike(term), e.description.ilike(term)),
      );
    }

    return collection.orderBy((e) => e.startDate.asc()).all();
  }

  async listMyEvents(userId: string) {
    const memberships = await this.prisma.orm.public.EventMember.where({
      userId,
      status: 'active',
    })
      .include('event')
      .all();

    return memberships.map((m) => ({
      ...m.event,
      myRole: m.role,
      myCustomTitle: m.customTitle,
      myDivision: m.division,
    }));
  }

  async findOne(idOrSlug: string) {
    return this.resolveEvent(idOrSlug);
  }

  async update(
    idOrSlug: string,
    userId: string,
    dto: Record<string, unknown>,
  ) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId, ['owner', 'admin', 'chair']);

    const patch: Record<string, unknown> = {};
    const copyFields = [
      'title',
      'organizationId',
      'description',
      'shortDescription',
      'bannerUrl',
      'category',
      'status',
      'visibility',
      'locationType',
      'venueName',
      'address',
      'city',
      'onlineUrl',
      'latitude',
      'longitude',
      'organizationName',
      'company',
      'ticketTiers',
    ];

    for (const key of copyFields) {
      if (dto[key] !== undefined) {
        patch[key] = dto[key];
      }
    }
    if (typeof dto.startDate === 'string') {
      patch.startDate = new Date(dto.startDate);
    }
    if (typeof dto.endDate === 'string') {
      patch.endDate = new Date(dto.endDate);
    }

    return this.prisma.orm.public.Event.where({ id: event.id }).update(patch);
  }

  async listMembers(idOrSlug: string, userId: string) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId);

    const members = await this.prisma.orm.public.EventMember.where({
      eventId: event.id,
    })
      .include('user')
      .orderBy((m) => m.joinedAt.asc())
      .all();

    return members.map((m) => ({
      id: m.id,
      eventId: m.eventId,
      userId: m.userId,
      displayName: m.user.displayName,
      username: m.user.username,
      email: m.user.email,
      company: m.user.company ?? DEFAULT_CAMPUS,
      role: m.role,
      customTitle: m.customTitle,
      division: m.division,
      status: m.status,
      joinedAt: m.joinedAt,
      updatedAt: m.updatedAt,
    }));
  }

  async addMember(
    idOrSlug: string,
    userId: string,
    dto: {
      identifier?: string;
      email?: string;
      role?: string;
      customTitle?: string;
      division?: string;
    },
  ) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId, ['owner', 'admin', 'chair']);

    const identifier = (dto.identifier ?? dto.email ?? '').trim().toLowerCase();
    if (!identifier) {
      throw new BadRequestException({
        message: 'Email atau username wajib diisi',
        code: 'MISSING_REQUIRED_FIELDS',
      });
    }

    const target = await this.prisma.orm.public.User.where((u) =>
      or(u.email.eq(identifier), u.username.eq(identifier)),
    ).first();

    if (!target) {
      throw new NotFoundException({
        message: 'Pengguna tidak ditemukan',
        code: 'USER_NOT_FOUND',
      });
    }

    const existing = await this.prisma.orm.public.EventMember.first({
      eventId: event.id,
      userId: target.id,
    });
    if (existing) {
      throw new ConflictException({
        message: 'Pengguna sudah terdaftar di kepanitiaan event ini',
        code: 'MEMBER_ALREADY_EXISTS',
      });
    }

    const created = await this.prisma.orm.public.EventMember.create({
      eventId: event.id,
      userId: target.id,
      role: dto.role ?? 'committee',
      customTitle: dto.customTitle ?? null,
      division: dto.division ?? 'Umum',
      status: 'active',
    });

    return {
      ...created,
      displayName: target.displayName,
      username: target.username,
      email: target.email,
      company: target.company ?? DEFAULT_CAMPUS,
    };
  }

  async updateMember(
    idOrSlug: string,
    targetUserId: string,
    userId: string,
    dto: { role?: string; customTitle?: string; division?: string; status?: string },
  ) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId, ['owner', 'admin', 'chair']);

    const member = await this.prisma.orm.public.EventMember.first({
      eventId: event.id,
      userId: targetUserId,
    });
    if (!member) {
      throw new NotFoundException({
        message: 'Anggota tidak ditemukan',
        code: 'MEMBER_NOT_FOUND',
      });
    }

    return this.prisma.orm.public.EventMember.where({ id: member.id }).update({
      ...(dto.role !== undefined ? { role: dto.role } : {}),
      ...(dto.customTitle !== undefined ? { customTitle: dto.customTitle } : {}),
      ...(dto.division !== undefined ? { division: dto.division } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    });
  }

  async removeMember(idOrSlug: string, targetUserId: string, userId: string) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId, ['owner', 'admin', 'chair']);

    const member = await this.prisma.orm.public.EventMember.first({
      eventId: event.id,
      userId: targetUserId,
    });
    if (!member) {
      throw new NotFoundException({
        message: 'Anggota tidak ditemukan',
        code: 'MEMBER_NOT_FOUND',
      });
    }

    await this.prisma.orm.public.EventMember.where({ id: member.id }).delete();
    return { message: 'Anggota berhasil dikeluarkan dari event' };
  }

  async listTasks(idOrSlug: string, userId: string) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId);

    return this.prisma.orm.public.EventTask.where({ eventId: event.id })
      .orderBy((t) => t.createdAt.desc())
      .all();
  }

  async createTask(
    idOrSlug: string,
    userId: string,
    dto: {
      title: string;
      description?: string;
      assigneeId?: string;
      assigneeName: string;
      division: string;
      dueDate: string;
      status?: string;
    },
  ) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId);

    return this.prisma.orm.public.EventTask.create({
      eventId: event.id,
      title: dto.title,
      description: dto.description ?? '',
      assigneeId: dto.assigneeId ?? null,
      assigneeName: dto.assigneeName,
      division: dto.division ?? 'Umum',
      dueDate: dto.dueDate,
      status: dto.status ?? 'todo',
    });
  }

  async updateTask(
    idOrSlug: string,
    taskId: string,
    userId: string,
    dto: {
      title?: string;
      description?: string;
      assigneeId?: string;
      assigneeName?: string;
      division?: string;
      dueDate?: string;
      status?: string;
    },
  ) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId);

    const existing = await this.prisma.orm.public.EventTask.first({
      id: taskId,
      eventId: event.id,
    });
    if (!existing) {
      throw new NotFoundException({
        message: 'Tugas tidak ditemukan',
        code: 'TASK_NOT_FOUND',
      });
    }

    return this.prisma.orm.public.EventTask.where({ id: taskId }).update({
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.assigneeId !== undefined ? { assigneeId: dto.assigneeId } : {}),
      ...(dto.assigneeName !== undefined ? { assigneeName: dto.assigneeName } : {}),
      ...(dto.division !== undefined ? { division: dto.division } : {}),
      ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    });
  }

  async deleteTask(idOrSlug: string, taskId: string, userId: string) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId);

    const existing = await this.prisma.orm.public.EventTask.first({
      id: taskId,
      eventId: event.id,
    });
    if (!existing) {
      throw new NotFoundException({
        message: 'Tugas tidak ditemukan',
        code: 'TASK_NOT_FOUND',
      });
    }

    await this.prisma.orm.public.EventTask.where({ id: taskId }).delete();
    return { message: 'Tugas berhasil dihapus' };
  }

  async registerForEvent(
    idOrSlug: string,
    userId: string,
    dto: {
      tierId: string;
      paymentMethod?: string;
      attendeeName?: string;
      attendeeEmail?: string;
      attendeePhone?: string;
      attendeeInstitution?: string;
    },
  ) {
    const event = await this.resolveEvent(idOrSlug);
    const user = await this.prisma.orm.public.User.first({ id: userId });
    if (!user) {
      throw new NotFoundException({
        message: 'Pengguna tidak ditemukan',
        code: 'USER_NOT_FOUND',
      });
    }

    const existing = await this.prisma.orm.public.EventRegistration.first({
      eventId: event.id,
      userId,
    });
    if (existing) {
      throw new ConflictException({
        message: 'Anda sudah terdaftar pada event ini',
        code: 'ALREADY_REGISTERED',
      });
    }

    const tiers = Array.isArray(event.ticketTiers)
      ? (event.ticketTiers as Array<{
          id: string;
          name: string;
          price: number;
          quota: number;
          sold?: number;
        }>)
      : [];

    const selectedTier = tiers.find((t) => t.id === dto.tierId) ?? {
      id: dto.tierId || 'general',
      name: 'General Admission',
      price: 0,
      quota: 100,
    };

    const ticketCode = `CNV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    return this.prisma.orm.public.EventRegistration.create({
      eventId: event.id,
      userId,
      tierId: selectedTier.id,
      tierName: selectedTier.name,
      price: selectedTier.price ?? 0,
      paymentMethod: dto.paymentMethod ?? (selectedTier.price > 0 ? 'transfer' : 'free'),
      paymentStatus: 'paid',
      status: 'confirmed',
      attendeeName: dto.attendeeName?.trim() || user.displayName,
      attendeeEmail: dto.attendeeEmail?.trim() || user.email,
      attendeePhone: dto.attendeePhone ?? null,
      attendeeInstitution:
        dto.attendeeInstitution?.trim() || user.company || DEFAULT_CAMPUS,
      ticketCode,
    });
  }

  async getMyRegistration(idOrSlug: string, userId: string) {
    const event = await this.resolveEvent(idOrSlug);
    return this.prisma.orm.public.EventRegistration.first({
      eventId: event.id,
      userId,
    });
  }

  async listMyRegistrations(userId: string) {
    return this.prisma.orm.public.EventRegistration.where({ userId })
      .include('event')
      .orderBy((r) => r.createdAt.desc())
      .all();
  }

  async listRegistrations(idOrSlug: string, userId: string) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId);

    return this.prisma.orm.public.EventRegistration.where({
      eventId: event.id,
    })
      .orderBy((r) => r.createdAt.desc())
      .all();
  }

  async checkInRegistration(
    idOrSlug: string,
    regId: string,
    userId: string,
  ) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId);

    const reg = await this.prisma.orm.public.EventRegistration.first({
      id: regId,
      eventId: event.id,
    });
    if (!reg) {
      throw new NotFoundException({
        message: 'Registrasi tidak ditemukan',
        code: 'REGISTRATION_NOT_FOUND',
      });
    }

    const alreadyCheckedIn = reg.checkedInAt !== null;
    const updated = alreadyCheckedIn
      ? reg
      : await this.prisma.orm.public.EventRegistration.where({
          id: reg.id,
        }).update({ checkedInAt: new Date() });

    const payload: AttendanceStreamEvent = {
      eventType: 'check_in',
      eventId: event.id,
      eventTitle: event.title,
      alreadyCheckedIn,
      message: alreadyCheckedIn
        ? `${reg.attendeeName} sudah melakukan check-in sebelumnya`
        : `${reg.attendeeName} berhasil check-in`,
      registration: updated ?? reg,
      timestamp: new Date().toISOString(),
    };
    this.attendanceSubject.next(payload);

    return payload;
  }

  async generateAttendanceQr(idOrSlug: string, userId: string) {
    const event = await this.resolveEvent(idOrSlug);
    await this.requireEventRole(event.id, userId, ['owner', 'admin', 'chair']);

    const token = `ATT-${crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase()}`;
    await this.prisma.orm.public.Event.where({ id: event.id }).update({
      attendanceQrToken: token,
    });

    return { eventId: event.id, attendanceQrToken: token };
  }

  async attendByQr(
    userId: string,
    dto: { qrCode: string; eventId?: string; registrationId?: string },
  ) {
    const code = dto.qrCode?.trim();
    if (!code) {
      throw new BadRequestException({
        message: 'QR code wajib diisi',
        code: 'MISSING_QR_CODE',
      });
    }

    const eventByToken = await this.prisma.orm.public.Event.first({
      attendanceQrToken: code,
    });

    if (eventByToken) {
      const reg = await this.prisma.orm.public.EventRegistration.first({
        eventId: eventByToken.id,
        userId,
      });
      if (!reg) {
        throw new NotFoundException({
          message: 'Anda belum terdaftar pada event ini',
          code: 'REGISTRATION_NOT_FOUND',
        });
      }
      const alreadyCheckedIn = reg.checkedInAt !== null;
      const updated = alreadyCheckedIn
        ? reg
        : await this.prisma.orm.public.EventRegistration.where({
            id: reg.id,
          }).update({ checkedInAt: new Date() });

      const payload: AttendanceStreamEvent = {
        eventType: 'check_in',
        eventId: eventByToken.id,
        eventTitle: eventByToken.title,
        alreadyCheckedIn,
        message: alreadyCheckedIn
          ? 'Anda sudah melakukan check-in sebelumnya'
          : 'Check-in berhasil',
        registration: updated ?? reg,
        timestamp: new Date().toISOString(),
      };
      this.attendanceSubject.next(payload);
      return payload;
    }

    const regByTicket = await this.prisma.orm.public.EventRegistration.where({
      ticketCode: code,
    })
      .include('event')
      .first();

    if (!regByTicket) {
      throw new NotFoundException({
        message: 'Kode QR atau tiket tidak valid',
        code: 'INVALID_QR_CODE',
      });
    }

    const alreadyCheckedIn = regByTicket.checkedInAt !== null;
    const updated = alreadyCheckedIn
      ? regByTicket
      : await this.prisma.orm.public.EventRegistration.where({
          id: regByTicket.id,
        }).update({ checkedInAt: new Date() });

    const payload: AttendanceStreamEvent = {
      eventType: 'check_in',
      eventId: regByTicket.eventId,
      eventTitle: regByTicket.event.title,
      alreadyCheckedIn,
      message: alreadyCheckedIn
        ? `${regByTicket.attendeeName} sudah check-in sebelumnya`
        : `${regByTicket.attendeeName} berhasil check-in`,
      registration: updated ?? regByTicket,
      timestamp: new Date().toISOString(),
    };
    this.attendanceSubject.next(payload);
    return payload;
  }
}
