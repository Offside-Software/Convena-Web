import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CertificatesService {
  constructor(private readonly prisma: PrismaService) {}

  async createCertificate(data: {
    code: string;
    eventId: string;
    eventTitle: string;
    recipientName: string;
    recipientEmail?: string;
    role?: string;
    organizerName: string;
  }) {
    const cleanCode = data.code.trim().toUpperCase();
    const existing = await this.prisma.certificate.findUnique({ where: { code: cleanCode } });
    if (existing) {
      throw new ConflictException(`Kode sertifikat ${cleanCode} sudah terdaftar.`);
    }
    return this.prisma.certificate.create({
      data: {
        code: cleanCode,
        eventId: data.eventId,
        eventTitle: data.eventTitle,
        recipientName: data.recipientName,
        recipientEmail: data.recipientEmail ?? null,
        role: data.role || 'Peserta',
        issuedAt: new Date().toISOString().split('T')[0],
        organizerName: data.organizerName,
      },
    });
  }

  async verifyCertificate(code: string) {
    const cleanCode = code.trim().toUpperCase();
    const cert = await this.prisma.certificate.findUnique({
      where: { code: cleanCode },
    });

    if (!cert) {
      throw new NotFoundException(`Sertifikat dengan kode ${cleanCode} tidak ditemukan.`);
    }

    return {
      id: cert.id,
      certificateNumber: cert.code,
      recipientName: cert.recipientName,
      recipientEmail: cert.recipientEmail || '',
      studentId: '',
      university: 'Telkom University',
      eventId: cert.eventId,
      eventTitle: cert.eventTitle,
      organizationName: cert.organizerName,
      issueDate: cert.issuedAt,
      role: cert.role,
      verified: true,
      signatories: [
        { name: 'Ketua Program Studi', title: 'Pembina Akademik' },
        { name: 'Ketua Pelaksana', title: cert.organizerName },
      ],
    };
  }
}
