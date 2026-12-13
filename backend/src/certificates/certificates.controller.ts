import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CertificatesService } from './certificates.service.js';

@ApiTags('Certificates')
@Controller('certificates')
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Issue a new digital certificate stored in PostgreSQL' })
  createCertificate(
    @Body()
    body: {
      code: string;
      eventId: string;
      eventTitle: string;
      recipientName: string;
      recipientEmail?: string;
      role?: string;
      organizerName: string;
    },
  ) {
    return this.certificatesService.createCertificate(body);
  }

  @Get('verify/:code')
  @ApiOperation({ summary: 'Verify a digital certificate by its unique code' })
  verifyCertificate(@Param('code') code: string) {
    return this.certificatesService.verifyCertificate(code);
  }
}
