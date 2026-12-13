import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { SponsorshipService } from './sponsorship.service.js';
import {
  CreateSponsorLeadDto,
  CreateSponsorPackageDto,
  UpdateSponsorStageDto,
} from './dto/sponsorship.dto.js';

@ApiTags('Sponsorship')
@Controller('sponsorship')
export class SponsorshipController {
  constructor(private readonly sponsorshipService: SponsorshipService) {}

  @Get('packages')
  @ApiOperation({ summary: 'List sponsorship packages' })
  getPackages() {
    return this.sponsorshipService.getPackages();
  }

  @Post('packages')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new sponsorship package' })
  createPackage(@Body() dto: CreateSponsorPackageDto) {
    return this.sponsorshipService.createPackage(dto);
  }

  @Get('leads')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List sponsorship pipeline leads' })
  getLeads() {
    return this.sponsorshipService.getLeads();
  }

  @Post('leads')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new sponsor lead' })
  createLead(@Body() dto: CreateSponsorLeadDto) {
    return this.sponsorshipService.createLead(dto);
  }

  @Patch('leads/:leadId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update sponsor lead pipeline stage' })
  updateStage(@Param('leadId') leadId: string, @Body() dto: UpdateSponsorStageDto) {
    return this.sponsorshipService.updateStage(leadId, dto);
  }
}
