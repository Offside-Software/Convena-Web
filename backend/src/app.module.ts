import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { EventsModule } from './events/events.module.js';
import { FinancesModule } from './finances/finances.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { SponsorshipModule } from './sponsorship/sponsorship.module.js';
import { OrganizationsModule } from './organizations/organizations.module.js';
import { CertificatesModule } from './certificates/certificates.module.js';
import { AiModule } from './ai/ai.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    EventsModule,
    FinancesModule,
    TasksModule,
    SponsorshipModule,
    OrganizationsModule,
    CertificatesModule,
    AiModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
