import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SponsorshipService {
  constructor(private readonly prisma: PrismaService) {}

  async listPackages() {
    return this.prisma.orm.public.SponsorPackage.all();
  }

  async listLeads() {
    return this.prisma.orm.public.SponsorLead.all();
  }

  async updateLeadStage(leadId: string, stage: string) {
    const existing = await this.prisma.orm.public.SponsorLead.first({
      id: leadId,
    });
    if (!existing) {
      throw new NotFoundException({
        message: 'Prospek sponsor tidak ditemukan',
        code: 'SPONSOR_LEAD_NOT_FOUND',
      });
    }
    return this.prisma.orm.public.SponsorLead.where({ id: leadId }).update({
      stage,
    });
  }
}
