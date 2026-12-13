import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  const user = await prisma.user.findFirst();
  if (!user) {
    console.log('No user found in DB yet. Register a user first, then re-run seed.');
    return;
  }

  // 1. Seed 3 realistic campus events
  const eventsData = [
    {
      id: 'evt-arkavidia-2026',
      createdBy: user.id,
      title: 'Arkavidia 9.0: National Tech Festival & Hackathon',
      slug: 'arkavidia-9-2026',
      description:
        'Festival teknologi tahunan berskala nasional yang menghadirkan kompetisi Competitive Programming, Datavidia, Arkavidia Hackathon, serta IT Showcase.',
      shortDescription: 'Kompetisi IT & Hackathon nasional terbesar oleh HMIF ITB.',
      bannerUrl:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80',
      category: 'festival',
      status: 'published',
      startDate: '2026-10-24T08:00:00Z',
      endDate: '2026-10-25T17:00:00Z',
      locationType: 'offline',
      venueName: 'Sabuga Convention Hall ITB',
      address: 'Jl. Tamansari No. 73',
      city: 'Bandung',
      organizationName: 'HMIF ITB',
      company: 'Institut Teknologi Bandung',
      attendeeCount: 340,
      totalCapacity: 500,
      tags: ['Hackathon', 'ITB', 'TechFestival'],
      ticketTiers: [
        {
          id: 'tkt-ark-reg',
          name: 'General Pass',
          price: 35000,
          quota: 400,
          sold: 280,
          benefits: ['Akses Expo & Seminar', 'E-Sertifikat Resmi', 'Coffee Break'],
          isAvailable: true,
        },
        {
          id: 'tkt-ark-vip',
          name: 'VIP Summit Pass',
          price: 100000,
          quota: 100,
          sold: 60,
          benefits: ['Front Row Seat', 'Networking Lunch', 'Exclusive Merch'],
          isAvailable: true,
        },
      ],
    },
    {
      id: 'evt-telkom-hack-2026',
      createdBy: user.id,
      title: 'Telkom University Software Engineering Hackathon 2026',
      slug: 'telu-se-hackathon-2026',
      description:
        'Ajang pengembangan produk digital 24 jam bagi mahasiswa Rekayasa Perangkat Lunak dan Informatika se-Indonesia.',
      shortDescription: 'Hackathon 24 jam inovasi perangkat lunak di Telkom University.',
      bannerUrl:
        'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=1200&q=80',
      category: 'competition',
      status: 'ongoing',
      startDate: '2026-12-18T08:00:00Z',
      endDate: '2026-12-19T18:00:00Z',
      locationType: 'hybrid',
      venueName: 'Telkom University Landmark Tower (TULT)',
      address: 'Jl. Telekomunikasi No. 1, Terusan Buahbatu',
      city: 'Bandung',
      organizationName: 'HMRPL',
      company: 'Telkom University',
      attendeeCount: 185,
      totalCapacity: 250,
      tags: ['Hackathon', 'RPL', 'TelkomUniversity'],
      ticketTiers: [
        {
          id: 'tkt-telu-team',
          name: 'Tim Peserta (3 Orang)',
          price: 75000,
          quota: 250,
          sold: 185,
          benefits: ['Mentoring Industri', 'Konsumsi 2 Hari', 'E-Sertifikat'],
          isAvailable: true,
        },
      ],
    },
    {
      id: 'evt-compfest-2026',
      createdBy: user.id,
      title: 'COMPFEST 18: AI & Cloud Engineering Summit',
      slug: 'compfest-18-ai-summit',
      description:
        'Konferensi dan hands-on workshop bersama praktisi industri Cloud, AI, dan Software Architecture.',
      shortDescription: 'Seminar & workshop AI dan Cloud bersama praktisi industri.',
      bannerUrl:
        'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200&q=80',
      category: 'seminar',
      status: 'published',
      startDate: '2026-11-12T09:00:00Z',
      endDate: '2026-11-12T16:30:00Z',
      locationType: 'online',
      venueName: 'Zoom Webinar & YouTube Live',
      city: 'Depok',
      organizationName: 'BEM Fasilkom UI',
      company: 'Universitas Indonesia',
      attendeeCount: 420,
      totalCapacity: 600,
      tags: ['AI', 'Cloud', 'Seminar'],
      ticketTiers: [
        {
          id: 'tkt-cf-free',
          name: 'Free Webinar Pass',
          price: 0,
          quota: 600,
          sold: 420,
          benefits: ['Akses Live Session', 'E-Sertifikat Terverifikasi'],
          isAvailable: true,
        },
      ],
    },
  ];

  for (const evt of eventsData) {
    await prisma.event.upsert({
      where: { id: evt.id },
      update: {},
      create: evt as any,
    });
    await prisma.eventMember.upsert({
      where: { eventId_userId: { eventId: evt.id, userId: user.id } },
      update: {},
      create: {
        eventId: evt.id,
        userId: user.id,
        role: 'owner',
        customTitle: 'Ketua Pelaksana',
        division: 'Inti',
      },
    });
  }

  // 2. Seed Budget Categories & Expenses for evt-arkavidia-2026
  const categories = [
    { category: 'venue', label: 'Sewa Gedung & Aula', plannedAmount: 25000000 },
    { category: 'catering', label: 'Konsumsi Peserta & Panitia', plannedAmount: 15000000 },
    { category: 'equipment', label: 'Sound, Lighting & Stage', plannedAmount: 20000000 },
    { category: 'marketing', label: 'Publikasi & Cetak Spanduk', plannedAmount: 10000000 },
    { category: 'speaker_honor', label: 'Honorarium Pembicara & Juri', plannedAmount: 10000000 },
    { category: 'logistics', label: 'Merchandise & Swag Kit', plannedAmount: 8000000 },
    { category: 'other', label: 'Biaya Lain-lain & Tak Terduga', plannedAmount: 5000000 },
  ];

  for (const cat of categories) {
    await prisma.budgetCategoryPlan.upsert({
      where: {
        eventId_category: { eventId: 'evt-arkavidia-2026', category: cat.category },
      },
      update: {},
      create: { eventId: 'evt-arkavidia-2026', ...cat },
    });
  }

  const existingExpenses = await prisma.expenseRecord.count({
    where: { eventId: 'evt-arkavidia-2026' },
  });
  if (existingExpenses === 0) {
    await prisma.expenseRecord.createMany({
      data: [
        {
          eventId: 'evt-arkavidia-2026',
          title: 'DP Sewa Gedung Sabuga (50%)',
          category: 'venue',
          amount: 12500000,
          receiptDate: '2026-10-10',
          submittedBy: user.name,
          division: 'Divisi Logistik',
          spjStatus: 'verified',
          approvedBy: user.name,
          notes: 'Kuitansi resmi pengelola gedung.',
        },
        {
          eventId: 'evt-arkavidia-2026',
          title: 'Sewa Sound System & LED Screen',
          category: 'equipment',
          amount: 8500000,
          receiptDate: '2026-10-15',
          submittedBy: user.name,
          division: 'Divisi Produksi',
          spjStatus: 'verified',
          approvedBy: user.name,
          notes: 'Invoice vendor produksi tahap 1.',
        },
        {
          eventId: 'evt-arkavidia-2026',
          title: 'Konsumsi Rapat Pleno & Snack Peserta',
          category: 'catering',
          amount: 3200000,
          receiptDate: '2026-10-18',
          submittedBy: user.name,
          division: 'Divisi Konsumsi',
          spjStatus: 'submitted',
          notes: 'Menunggu verifikasi bendahara.',
        },
        {
          eventId: 'evt-arkavidia-2026',
          title: 'Cetak ID Card, Lanyard & Spanduk',
          category: 'marketing',
          amount: 1850000,
          receiptDate: '2026-10-20',
          submittedBy: user.name,
          division: 'Divisi PDD',
          spjStatus: 'verified',
          approvedBy: user.name,
          notes: 'Nota percetakan terlampir.',
        },
      ],
    });
  }

  // 3. Seed Sponsor Packages & Leads
  const pkgCount = await prisma.sponsorPackage.count();
  if (pkgCount === 0) {
    await prisma.sponsorPackage.createMany({
      data: [
        {
          name: 'Platinum Sponsor',
          tier: 'platinum',
          price: 50000000,
          benefits: ['Main Stage Backdrop', 'Keynote Speaking Slot', 'VIP Booth 4x4m'],
          slotsTotal: 2,
          slotsTaken: 1,
        },
        {
          name: 'Gold Partner',
          tier: 'gold',
          price: 25000000,
          benefits: ['Logo on All Media', 'Standard Booth 3x3m', '10 Free Passes'],
          slotsTotal: 4,
          slotsTaken: 2,
        },
        {
          name: 'Silver Supporter',
          tier: 'silver',
          price: 10000000,
          benefits: ['Logo on Digital Banner', 'Social Media Shoutout'],
          slotsTotal: 6,
          slotsTaken: 1,
        },
      ],
    });
  }

  const leadCount = await prisma.sponsorLead.count();
  if (leadCount === 0) {
    await prisma.sponsorLead.createMany({
      data: [
        {
          eventId: 'evt-arkavidia-2026',
          companyName: 'PT Telkom Indonesia',
          contactPerson: 'Bapak Budi Santoso',
          contactEmail: 'budi@telkom.co.id',
          packageName: 'Platinum Sponsor',
          dealValue: 50000000,
          stage: 'committed',
          notes: 'MOU sudah disetujui dan proses pencairan dana.',
        },
        {
          eventId: 'evt-arkavidia-2026',
          companyName: 'GoTo Financial',
          contactPerson: 'Ibu Sinta Wijaya',
          contactEmail: 'sinta@gotocompany.com',
          packageName: 'Gold Partner',
          dealValue: 25000000,
          stage: 'negotiating',
          notes: 'Finalisasi detail booth dan sesi rekrutmen.',
        },
        {
          eventId: 'evt-arkavidia-2026',
          companyName: 'Bank Mandiri',
          contactPerson: 'Rizky Pratama',
          contactEmail: 'rizky@bankmandiri.co.id',
          packageName: 'Silver Supporter',
          dealValue: 10000000,
          stage: 'proposal_sent',
          notes: 'Proposal resmi sudah dikirim via email.',
        },
        {
          eventId: 'evt-telkom-hack-2026',
          companyName: 'Dicoding Indonesia',
          contactPerson: 'Nadia Putri',
          contactEmail: 'nadia@dicoding.com',
          packageName: 'Gold Partner',
          dealValue: 25000000,
          stage: 'prospect',
          notes: 'Target mitra edukasi dan juri hackathon.',
        },
      ],
    });
  }

  // 4. Seed Certificates
  const certs = [
    {
      code: 'CNV-2026-ITB-8821',
      eventId: 'evt-arkavidia-2026',
      eventTitle: 'Arkavidia 9.0: National Tech Festival & Hackathon',
      recipientName: user.name,
      recipientEmail: user.email,
      role: 'Juara 1 Hackathon',
      issuedAt: '2026-10-25',
      organizerName: 'HMIF ITB',
    },
    {
      code: 'CNV-2026-UI-1042',
      eventId: 'evt-compfest-2026',
      eventTitle: 'COMPFEST 18: AI & Cloud Engineering Summit',
      recipientName: 'Arya Pratama',
      recipientEmail: 'arya@student.ui.ac.id',
      role: 'Peserta Terbaik',
      issuedAt: '2026-11-12',
      organizerName: 'BEM Fasilkom UI',
    },
  ];

  for (const cert of certs) {
    await prisma.certificate.upsert({
      where: { code: cert.code },
      update: {},
      create: cert,
    });
  }

  console.log('Seed completed successfully into Neon PostgreSQL!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
