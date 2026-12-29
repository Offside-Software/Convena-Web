import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { SponsorshipService } from './sponsorship.service.js';

@UseGuards(JwtAuthGuard)
@Controller('sponsorship')
export class SponsorshipController {
  constructor(private readonly sponsorshipService: SponsorshipService) {}

  @Get('packages')
  listPackages() {
    return this.sponsorshipService.listPackages();
  }

  @Get('leads')
  listLeads() {
    return this.sponsorshipService.listLeads();
  }

  @Patch('leads/:id')
  updateStage(@Param('id') id: string, @Body() dto: { stage: string }) {
    return this.sponsorshipService.updateLeadStage(id, dto.stage);
  }
}
