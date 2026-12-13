import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AttendEventDto,
  CreateEventDto,
  InviteEventMemberDto,
  RegisterTicketDto,
  UpdateEventDto,
  UpdateEventMemberDto,
} from './dto/event.dto.js';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: {
    category?: string;
    status?: string;
    search?: string;
    company?: string;
    city?: string;
  }) {
    const events = await this.prisma.event.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return events.filter((e) => {
      if (filters.category && filters.category !== 'all' && e.category !== filters.category) {
        return false;
      }
      if (filters.status && filters.status !== 'all' && e.status !== filters.status) {
        return false;
      }
      if (filters.city && e.city?.toLowerCase() !== filters.city.toLowerCase()) {
        return false;
      }
      if (filters.company && filters.company !== 'all') {
        const text = `${e.company || ''} ${e.organizationName || ''}`.toLowerCase();
        if (!text.includes(filters.company.toLowerCase())) return false;
      }
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const text = `${e.title} ${e.description || ''} ${e.organizationName || ''} ${e.company || ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }

  async findMyEvents(userId: string) {
    const memberships = await this.prisma.eventMember.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { joinedAt: 'desc' },
    });

    const createdEvents = await this.prisma.event.findMany({
      where: { createdBy: userId },
      orderBy: { createdAt: 'desc' },
    });

    const map = new Map<string, any>();

    for (const m of memberships) {
      map.set(m.event.id, {
        ...m.event,
        myRole: m.role,
        myCustomTitle: m.customTitle,
        myDivision: m.division,
      });
    }

    for (const evt of createdEvents) {
      if (!map.has(evt.id)) {
        map.set(evt.id, {
          ...evt,
          myRole: 'owner',
        });
      }
    }

    return Array.from(map.values());
  }

  async findOne(id: string) {
    const event = await this.prisma.event.findFirst({
      where: { OR: [{ id }, { slug: id }] },
    });
    if (!event) {
      throw new NotFoundException(`Event ${id} tidak ditemukan.`);
    }
    return event;
  }

  async create(userId: string, dto: CreateEventDto) {
    const slugBase =
      dto.slug ||
      dto.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;

    const tiers = Array.isArray(dto.ticketTiers) ? dto.ticketTiers : [];
    const totalCapacity =
      tiers.reduce((sum: number, t: any) => sum + (Number(t?.quota) || 0), 0) || 500;

    const event = await this.prisma.event.create({
      data: {
        createdBy: userId,
        organizationId: dto.organizationId ?? null,
        title: dto.title,
        slug,
        description: dto.description ?? '',
        shortDescription: dto.shortDescription ?? dto.description?.slice(0, 120) ?? '',
        bannerUrl:
          dto.bannerUrl ??
          'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80',
        category: dto.category || 'seminar',
        status: dto.status || 'published',
        visibility: dto.visibility || 'public',
        startDate: dto.startDate,
        endDate: dto.endDate,
        locationType: dto.locationType || 'offline',
        venueName: dto.venueName ?? null,
        address: dto.address ?? null,
        city: dto.city ?? null,
        onlineUrl: dto.onlineUrl ?? null,
        latitude: dto.latitude ?? null,
        longitude: dto.longitude ?? null,
        organizationName: dto.organizationName ?? 'HMRPL',
        company: dto.company ?? dto.university ?? 'Telkom University',
        ticketTiers: tiers as any,
        totalCapacity,
        attendanceQrToken: randomUUID(),
      },
    });

    await this.prisma.eventMember.create({
      data: {
        eventId: event.id,
        userId,
        role: 'owner',
        customTitle: 'Ketua Pelaksana',
        division: 'Inti',
      },
    });

    return { event, role: 'owner' };
  }

  async update(id: string, dto: UpdateEventDto) {
    await this.findOne(id);
    const updated = await this.prisma.event.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.shortDescription !== undefined && { shortDescription: dto.shortDescription }),
        ...(dto.bannerUrl !== undefined && { bannerUrl: dto.bannerUrl }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.startDate !== undefined && { startDate: dto.startDate }),
        ...(dto.endDate !== undefined && { endDate: dto.endDate }),
        ...(dto.locationType !== undefined && { locationType: dto.locationType }),
        ...(dto.venueName !== undefined && { venueName: dto.venueName }),
        ...(dto.address !== undefined && { address: dto.address }),
        ...(dto.city !== undefined && { city: dto.city }),
        ...(dto.ticketTiers !== undefined && { ticketTiers: dto.ticketTiers as any }),
      },
    });
    return { event: updated };
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.event.delete({ where: { id } });
    return { success: true, message: 'Event berhasil dihapus.' };
  }

  async getMembers(eventId: string) {
    const members = await this.prisma.eventMember.findMany({
      where: { eventId },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
      },
    });
    return members.map((m) => ({
      id: m.id,
      eventId: m.eventId,
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      avatarUrl: m.user.avatarUrl,
      role: m.role,
      customTitle: m.customTitle,
      division: m.division,
      joinedAt: m.joinedAt,
    }));
  }

  async addMember(eventId: string, dto: InviteEventMemberDto) {
    await this.findOne(eventId);
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      throw new NotFoundException(`Pengguna dengan email ${dto.email} tidak ditemukan.`);
    }

    const member = await this.prisma.eventMember.upsert({
      where: { eventId_userId: { eventId, userId: user.id } },
      update: {
        role: dto.role,
        customTitle: dto.customTitle ?? null,
        division: dto.division ?? null,
      },
      create: {
        eventId,
        userId: user.id,
        role: dto.role,
        customTitle: dto.customTitle ?? null,
        division: dto.division ?? null,
      },
    });

    return { success: true, member };
  }

  async updateMember(eventId: string, userId: string, dto: UpdateEventMemberDto) {
    const member = await this.prisma.eventMember.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (!member) {
      throw new NotFoundException('Anggota event tidak ditemukan.');
    }

    return this.prisma.eventMember.update({
      where: { id: member.id },
      data: {
        ...(dto.role !== undefined && { role: dto.role }),
        ...(dto.customTitle !== undefined && { customTitle: dto.customTitle }),
        ...(dto.division !== undefined && { division: dto.division }),
      },
    });
  }

  async removeMember(eventId: string, userId: string) {
    const member = await this.prisma.eventMember.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (!member) {
      throw new NotFoundException('Anggota event tidak ditemukan.');
    }
    await this.prisma.eventMember.delete({ where: { id: member.id } });
    return { success: true };
  }

  async registerTicket(eventId: string, userId: string, dto: RegisterTicketDto) {
    const event = await this.findOne(eventId);
    const tiers = Array.isArray(event.ticketTiers) ? (event.ticketTiers as any[]) : [];
    const tier = tiers.find((t) => t.id === dto.tierId) || tiers[0] || {
      id: 'tier-standard',
      name: 'Standard',
      price: 0,
    };

    const ticketCode = `CONV-${event.id.slice(0, 4).toUpperCase()}-${Date.now().toString().slice(-5)}`;
    const registration = await this.prisma.eventRegistration.create({
      data: {
        eventId: event.id,
        userId,
        tierId: tier.id || 'tier-standard',
        tierName: tier.name || 'Standard',
        price: Number(tier.price) || 0,
        paymentMethod: dto.paymentMethod || 'free',
        paymentStatus: 'paid',
        status: 'confirmed',
        attendeeName: dto.name,
        attendeeEmail: dto.email,
        attendeePhone: dto.phone ?? null,
        attendeeInstitution: dto.institution ?? null,
        ticketCode,
      },
    });

    await this.prisma.event.update({
      where: { id: event.id },
      data: { attendeeCount: { increment: 1 } },
    });

    return {
      message: 'Pendaftaran tiket berhasil!',
      registration,
    };
  }

  async getMyRegistration(eventId: string, userId: string) {
    const registration = await this.prisma.eventRegistration.findFirst({
      where: { eventId, userId },
      orderBy: { createdAt: 'desc' },
    });
    return { registration };
  }

  async getMyRegistrations(userId: string) {
    return this.prisma.eventRegistration.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getEventRegistrations(eventId: string) {
    return this.prisma.eventRegistration.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async generateAttendanceQr(eventId: string) {
    const event = await this.findOne(eventId);
    const qrToken = event.attendanceQrToken || randomUUID();
    if (!event.attendanceQrToken) {
      await this.prisma.event.update({
        where: { id: event.id },
        data: { attendanceQrToken: qrToken },
      });
    }
    return {
      eventId: event.id,
      eventTitle: event.title,
      qrToken,
      qrPayload: `convena://attend/${event.id}/${qrToken}`,
      message: 'QR Presensi siap digunakan.',
    };
  }

  async attendEvent(userId: string, dto: AttendEventDto) {
    if (dto.ticketCode) {
      const reg = await this.prisma.eventRegistration.findUnique({
        where: { ticketCode: dto.ticketCode },
        include: { event: true },
      });
      if (!reg) {
        throw new NotFoundException('Kode tiket tidak ditemukan.');
      }
      const alreadyCheckedIn = reg.status === 'checked_in';
      const updated = alreadyCheckedIn
        ? reg
        : await this.prisma.eventRegistration.update({
            where: { id: reg.id },
            data: { status: 'checked_in', checkedInAt: new Date().toISOString() },
          });
      return {
        message: alreadyCheckedIn
          ? 'Peserta sudah melakukan check-in sebelumnya.'
          : 'Check-in peserta berhasil!',
        alreadyCheckedIn,
        eventTitle: reg.event.title,
        registration: updated,
      };
    }

    if (dto.qrPayload) {
      const parts = dto.qrPayload.replace('convena://attend/', '').split('/');
      const eventId = parts[0];
      const reg = await this.prisma.eventRegistration.findFirst({
        where: { eventId, userId },
        include: { event: true },
      });
      if (!reg) {
        throw new NotFoundException('Anda belum terdaftar pada event ini.');
      }
      const alreadyCheckedIn = reg.status === 'checked_in';
      const updated = alreadyCheckedIn
        ? reg
        : await this.prisma.eventRegistration.update({
            where: { id: reg.id },
            data: { status: 'checked_in', checkedInAt: new Date().toISOString() },
          });
      return {
        message: alreadyCheckedIn
          ? 'Anda sudah melakukan check-in sebelumnya.'
          : 'Presensi berhasil dicatat!',
        alreadyCheckedIn,
        eventTitle: reg.event.title,
        registration: updated,
      };
    }

    throw new BadRequestException('Sertakan qrPayload atau ticketCode.');
  }
}
