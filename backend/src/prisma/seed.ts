import * as argon2 from 'argon2';
import {
  DEFAULT_BUDGET_CATEGORIES,
  DEFAULT_CAMPUS,
  DEFAULT_SYSTEM_ROLES,
} from '../common/constants.js';
import { db } from './db.js';

async function main() {
  const passwordHash = await argon2.hash('password123');

  const seedUsers = [
    {
      id: '00000000-0000-0000-0000-000000000001',
      displayName: 'Arya Pratama',
      username: 'arya',
      email: 'arya@student.telkomuniversity.ac.id',
      company: DEFAULT_CAMPUS,
    },
    {
      id: '00000000-0000-0000-0000-000000000002',
      displayName: 'Rina Kartika',
      username: 'rina',
      email: 'rina@student.telkomuniversity.ac.id',
      company: DEFAULT_CAMPUS,
    },
    {
      id: '00000000-0000-0000-0000-000000000003',
      displayName: 'Dimas Saputra',
      username: 'dimas',
      email: 'dimas@student.telkomuniversity.ac.id',
      company: DEFAULT_CAMPUS,
    },
  ];

  const userIds: Record<string, string> = {};
  for (const u of seedUsers) {
    let existing = await db.orm.public.User.first({ username: u.username });
    if (!existing) {
      existing = await db.orm.public.User.create({
        id: u.id,
        displayName: u.displayName,
        username: u.username,
        email: u.email,
        passwordHash,
        role: 'user',
        company: u.company,
      });
    }
    userIds[u.username] = existing.id;
  }

  const aryaId = userIds['arya']!;
  const rinaId = userIds['rina']!;
  const dimasId = userIds['dimas']!;

  const orgSlug = 'hmif-telkom-university';
  let org = await db.orm.public.Organization.first({ slug: orgSlug });
  if (!org) {
    org = await db.orm.public.Organization.create({
      id: '33333333-3333-3333-3333-333333333301',
      name: 'Himpunan Mahasiswa Informatika (HMIF)',
      slug: orgSlug,
      company: DEFAULT_CAMPUS,
      description:
        'Organisasi kemahasiswaan Fakultas Informatika, Telkom University.',
      createdBy: aryaId,
    });

    const roleMap: Record<string, string> = {};
    for (const r of DEFAULT_SYSTEM_ROLES) {
      const role = await db.orm.public.OrganizationRole.create({
        organizationId: org.id,
        name: r.name,
        displayName: r.displayName,
        description: r.description,
        isSystem: true,
        permissions: r.permissions,
      });
      roleMap[r.name] = role.id;
    }

    await db.orm.public.OrganizationMember.create({
      organizationId: org.id,
      userId: aryaId,
      roleId: roleMap['owner']!,
      customTitle: 'Ketua Himpunan',
      status: 'active',
    });
    await db.orm.public.OrganizationMember.create({
      organizationId: org.id,
      userId: rinaId,
      roleId: roleMap['treasurer']!,
      customTitle: 'Bendahara Umum',
      status: 'active',
    });
    await db.orm.public.OrganizationMember.create({
      organizationId: org.id,
      userId: dimasId,
      roleId: roleMap['event_manager']!,
      customTitle: 'Koordinator Acara',
      status: 'active',
    });
  }

  const eventSlug = 'telkom-tech-fest-2026';
  let event = await db.orm.public.Event.first({ slug: eventSlug });
  if (!event) {
    const start = new Date('2026-12-15T09:00:00.000Z');
    const end = new Date('2026-12-15T17:00:00.000Z');
    event = await db.orm.public.Event.create({
      id: '11111111-1111-1111-1111-111111111101',
      createdBy: aryaId,
      organizationId: org.id,
      title: 'Telkom Tech Fest 2026',
      slug: eventSlug,
      description:
        'Seminar teknologi dan pameran karya mahasiswa Fakultas Informatika Telkom University.',
      shortDescription: 'Seminar & Expo Teknologi Telkom University',
      category: 'technology',
      status: 'published',
      visibility: 'public',
      startDate: start,
      endDate: end,
      locationType: 'offline',
      venueName: 'Auditorium Gedung Damar (Telkom University)',
      address: 'Jl. Telekomunikasi No. 1, Terusan Buahbatu, Bandung',
      city: 'Bandung',
      organizationName: org.name,
      company: DEFAULT_CAMPUS,
      ticketTiers: [
        {
          id: 'reguler-telu',
          name: 'Mahasiswa Telkom University',
          price: 0,
          quota: 250,
          sold: 0,
          benefits: ['E-Certificate', 'Snack', 'Seminar Kit'],
          isAvailable: true,
        },
        {
          id: 'umum',
          name: 'Umum / Eksternal',
          price: 50000,
          quota: 100,
          sold: 0,
          benefits: ['E-Certificate', 'Lunch', 'Networking Session'],
          isAvailable: true,
        },
      ],
    });

    await db.orm.public.EventMember.create({
      eventId: event.id,
      userId: aryaId,
      role: 'owner',
      division: 'Inti',
      status: 'active',
    });
    await db.orm.public.EventMember.create({
      eventId: event.id,
      userId: rinaId,
      role: 'treasurer',
      division: 'Keuangan',
      status: 'active',
    });

    for (const cat of DEFAULT_BUDGET_CATEGORIES) {
      await db.orm.public.EventBudgetCategory.create({
        eventId: event.id,
        category: cat.category,
        label: cat.label,
        plannedAmount: cat.category === 'venue' ? 5000000 : 1500000,
      });
    }
  }

  console.log('Seed completed with default campus:', DEFAULT_CAMPUS);
  await db.close();
}

main().catch(async (err) => {
  console.error('Seed failed:', err);
  await db.close();
  process.exit(1);
});
