import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { CertificatesModule } from './certificates/certificates.module.js';
import { EventsModule } from './events/events.module.js';
import { FinancesModule } from './finances/finances.module.js';
import { OrganizationsModule } from './organizations/organizations.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SponsorshipModule } from './sponsorship/sponsorship.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: resolve(process.cwd(), '../.env'),
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    OrganizationsModule,
    EventsModule,
    FinancesModule,
    CertificatesModule,
    SponsorshipModule,
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'convena-nest-api',
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
