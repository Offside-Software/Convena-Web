import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateSponsorLeadDto,
  CreateSponsorPackageDto,
  UpdateSponsorStageDto,
} from './dto/sponsorship.dto.js';

@Injectable()
export class SponsorshipService {
  constructor(private readonly prisma: PrismaService) {}

  async createPackage(dto: CreateSponsorPackageDto) {
    const pkg = await this.prisma.sponsorPackage.create({
      data: {
        name: dto.name,
        tier: dto.tier,
        price: dto.price,
        benefits: dto.benefits ?? [],
        slotsTotal: dto.slotsTotal ?? 5,
        slotsTaken: 0,
      },
    });
    return {
      ...pkg,
      deliverables: pkg.benefits ?? [],
      color: pkg.tier === 'platinum' ? '#FF4B91' : pkg.tier === 'silver' ? '#01CDFE' : '#FFE600',
      slotLimit: pkg.slotsTotal,
      slotsFilled: pkg.slotsTaken,
    };
  }

  async getPackages() {
    const pkgs = await this.prisma.sponsorPackage.findMany({
      orderBy: { price: 'desc' },
    });
    const tierColors: Record<string, string> = {
      platinum: '#FF4B91',
      gold: '#FFE600',
      silver: '#01CDFE',
    };
    return pkgs.map((p) => ({
      ...p,
      deliverables: p.benefits ?? [],
      color: tierColors[p.tier] || '#FFE600',
      slotLimit: p.slotsTotal,
      slotsFilled: p.slotsTaken,
    }));
  }

  async getLeads() {
    const leads = await this.prisma.sponsorLead.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return leads.map((l) => ({
      ...l,
      email: l.contactEmail || '',
      packageInterest: l.packageName,
      value: l.dealValue,
    }));
  }

  async createLead(dto: CreateSponsorLeadDto) {
    const lead = await this.prisma.sponsorLead.create({
      data: {
        eventId: dto.eventId ?? null,
        companyName: dto.companyName,
        contactPerson: dto.contactPerson,
        contactEmail: dto.contactEmail ?? null,
        packageName: dto.packageName,
        dealValue: dto.dealValue ?? 0,
        stage: 'prospect',
      },
    });
    return {
      ...lead,
      email: lead.contactEmail || '',
      packageInterest: lead.packageName,
      value: lead.dealValue,
    };
  }

  async updateStage(leadId: string, dto: UpdateSponsorStageDto) {
    const existing = await this.prisma.sponsorLead.findUnique({ where: { id: leadId } });
    if (!existing) {
      throw new NotFoundException(`Sponsor lead ${leadId} tidak ditemukan.`);
    }

    const updated = await this.prisma.sponsorLead.update({
      where: { id: leadId },
      data: { stage: dto.stage },
    });
    return {
      ...updated,
      email: updated.contactEmail || '',
      packageInterest: updated.packageName,
      value: updated.dealValue,
    };
  }
}
