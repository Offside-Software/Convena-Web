import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CertificatesService } from './certificates.service.js';

@Controller()
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Get('certificates/verify/:code')
  verify(@Param('code') code: string) {
    return this.certificatesService.verifyCertificate(code);
  }

  @UseGuards(JwtAuthGuard)
  @Get('events/:eventId/certificate-templates')
  listTemplates(@Param('eventId') eventId: string) {
    return this.certificatesService.listTemplates(eventId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('events/:eventId/certificate-templates')
  createTemplate(
    @Param('eventId') eventId: string,
    @Body() dto: Record<string, unknown>,
  ) {
    return this.certificatesService.createTemplate(eventId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Put('events/:eventId/certificate-templates/:templateId')
  updateTemplate(
    @Param('eventId') eventId: string,
    @Param('templateId') templateId: string,
    @Body() dto: Record<string, unknown>,
  ) {
    return this.certificatesService.updateTemplate(eventId, templateId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('events/:eventId/certificate-templates/:templateId')
  deleteTemplate(
    @Param('eventId') eventId: string,
    @Param('templateId') templateId: string,
  ) {
    return this.certificatesService.deleteTemplate(eventId, templateId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('events/:eventId/certificates')
  listEventCertificates(@Param('eventId') eventId: string) {
    return this.certificatesService.listEventCertificates(eventId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('events/:eventId/certificates')
  issueCertificates(
    @Param('eventId') eventId: string,
    @Body() dto: Parameters<CertificatesService['issueCertificates']>[1],
  ) {
    return this.certificatesService.issueCertificates(eventId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('events/:eventId/certificates/:certificateId')
  revokeCertificate(
    @Param('eventId') eventId: string,
    @Param('certificateId') certificateId: string,
  ) {
    return this.certificatesService.revokeCertificate(eventId, certificateId);
  }
}
