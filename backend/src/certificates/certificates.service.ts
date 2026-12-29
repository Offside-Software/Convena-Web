import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DEFAULT_CAMPUS } from '../common/constants.js';
import { PrismaService } from '../prisma/prisma.service.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type CertificateCategory =
  | 'winner'
  | 'attendance'
  | 'group'
  | 'speaker'
  | 'committee'
  | 'custom';

function mapCategoryToRole(category?: string): string {
  switch (category) {
    case 'winner':
      return 'winner';
    case 'attendance':
      return 'attendee';
    case 'speaker':
      return 'speaker';
    case 'committee':
      return 'committee';
    case 'group':
      return 'group';
    default:
      return 'custom';
  }
}

function formatCertificateNumber(
  eventSlugOrTitle: string,
  category: CertificateCategory,
  sequenceIndex: number,
): string {
  const year = new Date().getFullYear();
  const cleanCode =
    eventSlugOrTitle
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4) || 'CNV';
  const categoryPrefix: Record<CertificateCategory, string> = {
    winner: 'WIN',
    attendance: 'ATT',
    group: 'GRP',
    speaker: 'SPK',
    committee: 'COM',
    custom: 'CRT',
  };
  const suffix = String(1000 + sequenceIndex).slice(-4);
  return `CNV-${year}-${cleanCode}-${categoryPrefix[category] ?? 'CRT'}-${suffix}`;
}

@Injectable()
export class CertificatesService {
  constructor(private readonly prisma: PrismaService) {}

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

  async verifyCertificate(code: string) {
    const cleanCode = code.trim().toUpperCase();
    const cert = await this.prisma.orm.public.Certificate.first({
      certificateNumber: cleanCode,
    });
    if (!cert) {
      throw new NotFoundException({
        message: 'Sertifikat tidak ditemukan',
        code: 'CERTIFICATE_NOT_FOUND',
      });
    }
    return cert;
  }

  async listTemplates(eventIdOrSlug: string) {
    const event = await this.resolveEvent(eventIdOrSlug);
    return this.prisma.orm.public.CertificateTemplate.where({
      eventId: event.id,
    }).all();
  }

  async createTemplate(eventIdOrSlug: string, dto: Record<string, unknown>) {
    const event = await this.resolveEvent(eventIdOrSlug);
    return this.prisma.orm.public.CertificateTemplate.create({
      eventId: event.id,
      name: String(dto.name ?? 'Template Sertifikat'),
      category: String(dto.category ?? 'attendance'),
      colors: (dto.colors ?? {}) as never,
      borderStyle: String(dto.borderStyle ?? 'rounded'),
      borderWidth: Number(dto.borderWidth ?? 4),
      orientation: String(dto.orientation ?? 'landscape'),
      logoUrl: dto.logoUrl ? String(dto.logoUrl) : null,
      embedLogoInQr: dto.embedLogoInQr !== false,
      badgeText: dto.badgeText ? String(dto.badgeText) : null,
      title: String(dto.title ?? 'SERTIFIKAT'),
      subtitle: String(dto.subtitle ?? 'Diberikan kepada:'),
      description: String(dto.description ?? ''),
      showStudentId: dto.showStudentId !== false,
      showGroupMembers: dto.showGroupMembers === true,
      signatories: (Array.isArray(dto.signatories) ? dto.signatories : []) as never,
    });
  }

  async updateTemplate(
    eventIdOrSlug: string,
    templateId: string,
    dto: Record<string, unknown>,
  ) {
    const event = await this.resolveEvent(eventIdOrSlug);
    const existing = await this.prisma.orm.public.CertificateTemplate.first({
      id: templateId,
      eventId: event.id,
    });
    if (!existing) {
      throw new NotFoundException({
        message: 'Template sertifikat tidak ditemukan',
        code: 'TEMPLATE_NOT_FOUND',
      });
    }

    return this.prisma.orm.public.CertificateTemplate.where({
      id: templateId,
    }).update({
      ...(dto.name !== undefined ? { name: String(dto.name) } : {}),
      ...(dto.category !== undefined ? { category: String(dto.category) } : {}),
      ...(dto.colors !== undefined ? { colors: dto.colors as never } : {}),
      ...(dto.borderStyle !== undefined ? { borderStyle: String(dto.borderStyle) } : {}),
      ...(dto.borderWidth !== undefined ? { borderWidth: Number(dto.borderWidth) } : {}),
      ...(dto.orientation !== undefined ? { orientation: String(dto.orientation) } : {}),
      ...(dto.logoUrl !== undefined ? { logoUrl: dto.logoUrl ? String(dto.logoUrl) : null } : {}),
      ...(dto.embedLogoInQr !== undefined ? { embedLogoInQr: Boolean(dto.embedLogoInQr) } : {}),
      ...(dto.badgeText !== undefined ? { badgeText: dto.badgeText ? String(dto.badgeText) : null } : {}),
      ...(dto.title !== undefined ? { title: String(dto.title) } : {}),
      ...(dto.subtitle !== undefined ? { subtitle: String(dto.subtitle) } : {}),
      ...(dto.description !== undefined ? { description: String(dto.description) } : {}),
      ...(dto.showStudentId !== undefined ? { showStudentId: Boolean(dto.showStudentId) } : {}),
      ...(dto.showGroupMembers !== undefined ? { showGroupMembers: Boolean(dto.showGroupMembers) } : {}),
      ...(dto.signatories !== undefined
        ? { signatories: (Array.isArray(dto.signatories) ? dto.signatories : []) as never }
        : {}),
    });
  }

  async deleteTemplate(eventIdOrSlug: string, templateId: string) {
    const event = await this.resolveEvent(eventIdOrSlug);
    const existing = await this.prisma.orm.public.CertificateTemplate.first({
      id: templateId,
      eventId: event.id,
    });
    if (!existing) {
      throw new NotFoundException({
        message: 'Template sertifikat tidak ditemukan',
        code: 'TEMPLATE_NOT_FOUND',
      });
    }
    await this.prisma.orm.public.CertificateTemplate.where({
      id: templateId,
    }).delete();
    return { message: 'Template sertifikat berhasil dihapus' };
  }

  async listEventCertificates(eventIdOrSlug: string) {
    const event = await this.resolveEvent(eventIdOrSlug);
    return this.prisma.orm.public.Certificate.where({
      eventId: event.id,
    }).all();
  }

  async issueCertificates(
    eventIdOrSlug: string,
    dto: {
      templateId?: string;
      template?: Record<string, unknown>;
      category?: string;
      issueDate?: string;
      recipients?: Array<{
        id?: string;
        type?: string;
        name: string;
        email?: string;
        studentId?: string;
        institution?: string;
        category?: string;
        roleLabel?: string;
        rank?: string;
        groupName?: string;
        groupMembers?: string[];
      }>;
    },
  ) {
    const event = await this.resolveEvent(eventIdOrSlug);
    const existing = await this.prisma.orm.public.Certificate.where({
      eventId: event.id,
    }).all();

    let seq = existing.length + 1;
    const created = [];
    const recipients = Array.isArray(dto.recipients) ? dto.recipients : [];
    const templateSignatories = Array.isArray(dto.template?.signatories)
      ? (dto.template.signatories as Array<{
          name: string;
          title: string;
          idNumber?: string;
        }>)
      : [];

    for (const r of recipients) {
      const cat = (r.category ?? dto.category ?? 'attendance') as CertificateCategory;
      let certNumber = formatCertificateNumber(event.slug || event.title, cat, seq);
      while (
        await this.prisma.orm.public.Certificate.first({
          certificateNumber: certNumber,
        })
      ) {
        seq += 1;
        certNumber = formatCertificateNumber(event.slug || event.title, cat, seq);
      }
      seq += 1;

      const verifyPath = `/verify/${encodeURIComponent(certNumber)}`;
      const signatories = templateSignatories.map((s, idx) => ({
        name: s.name,
        title: s.title,
        ...(s.idNumber ? { idNumber: s.idNumber } : {}),
        signatureQrValue: `${verifyPath}?sig=${idx + 1}&signer=${encodeURIComponent(s.name)}&role=${encodeURIComponent(s.title)}`,
      }));

      const item = await this.prisma.orm.public.Certificate.create({
        eventId: event.id,
        templateId: dto.templateId && UUID_REGEX.test(dto.templateId) ? dto.templateId : null,
        certificateNumber: certNumber,
        recipientName: r.name,
        recipientEmail: r.email ?? `${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@student.telkomuniversity.ac.id`,
        studentId: r.studentId ?? null,
        company: r.institution ?? event.company ?? DEFAULT_CAMPUS,
        eventTitle: event.title,
        organizationName: event.organizationName ?? 'Convena',
        issueDate: dto.issueDate ?? new Date().toISOString().slice(0, 10),
        role: mapCategoryToRole(cat),
        category: cat,
        recipientType: r.type ?? 'participant',
        groupName: r.groupName ?? null,
        groupMembers: r.groupMembers ? (r.groupMembers as never) : null,
        rank: r.rank ?? null,
        roleLabel: r.roleLabel ?? null,
        verified: true,
        qrCodeUrl: verifyPath,
        signatories: signatories as never,
        templateSnapshot: dto.template ? (dto.template as never) : null,
      });
      created.push(item);
    }

    return created;
  }

  async revokeCertificate(eventIdOrSlug: string, certificateId: string) {
    const event = await this.resolveEvent(eventIdOrSlug);
    const existing = await this.prisma.orm.public.Certificate.first({
      id: certificateId,
      eventId: event.id,
    });
    if (!existing) {
      throw new NotFoundException({
        message: 'Sertifikat tidak ditemukan',
        code: 'CERTIFICATE_NOT_FOUND',
      });
    }
    await this.prisma.orm.public.Certificate.where({
      id: certificateId,
    }).delete();
    return { message: 'Sertifikat berhasil dicabut' };
  }
}
