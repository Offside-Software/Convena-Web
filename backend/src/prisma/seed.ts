import * as argon2 from 'argon2';
import {
  DEFAULT_BUDGET_CATEGORIES,
  DEFAULT_CAMPUS,
  DEFAULT_SYSTEM_ROLES,
} from '../common/constants.js';
import { db } from './db.js';

const CONVENA_LOGO_SVG =
  'data:image/svg+xml;base64,' +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <rect width="120" height="120" rx="28" fill="#0A0A0A"/>
      <rect x="6" y="6" width="108" height="108" rx="22" fill="none" stroke="#CFFE06" stroke-width="6"/>
      <path d="M74 36H50C41.163 36 34 43.163 34 52V68C34 76.837 41.163 84 50 84H74" fill="none" stroke="#CFFE06" stroke-width="12" stroke-linecap="round"/>
      <circle cx="76" cy="60" r="10" fill="#DF00D0"/>
    </svg>`,
  ).toString('base64');

const CAMPUS_CREST_SVG =
  'data:image/svg+xml;base64,' +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <circle cx="60" cy="60" r="56" fill="#1E3A8A" stroke="#F59E0B" stroke-width="6"/>
      <polygon points="60,22 92,40 60,58 28,40" fill="#F59E0B"/>
      <path d="M38 48V74C38 82 60 90 60 90C60 90 82 82 82 74V48" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>
    </svg>`,
  ).toString('base64');

const TROPHY_CREST_SVG =
  'data:image/svg+xml;base64,' +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <rect width="120" height="120" rx="60" fill="#181204"/>
      <circle cx="60" cy="60" r="54" fill="none" stroke="#F59E0B" stroke-width="5"/>
      <path d="M42 34H78V54C78 64 70 72 60 72C50 72 42 64 42 54V34Z" fill="#F59E0B"/>
      <rect x="54" y="72" width="12" height="14" fill="#F59E0B"/>
      <rect x="42" y="86" width="36" height="8" rx="4" fill="#FDE68A"/>
    </svg>`,
  ).toString('base64');

async function ensureUser(params: {
  id: string;
  displayName: string;
  username: string;
  email: string;
  company: string;
  passwordHash: string;
}) {
  const existing = await db.orm.public.User.first({ username: params.username });
  if (existing) return existing;
  return db.orm.public.User.create({
    id: params.id,
    displayName: params.displayName,
    username: params.username,
    email: params.email,
    passwordHash: params.passwordHash,
    role: 'user',
    company: params.company,
  });
}

async function ensureOrganization(params: {
  id: string;
  name: string;
  slug: string;
  company: string;
  description: string;
  createdBy: string;
  customRoles?: Array<{
    name: string;
    displayName: string;
    description: string;
    permissions: string[];
  }>;
}) {
  let org = await db.orm.public.Organization.first({ slug: params.slug });
  if (!org) {
    org = await db.orm.public.Organization.create({
      id: params.id,
      name: params.name,
      slug: params.slug,
      company: params.company,
      description: params.description,
      createdBy: params.createdBy,
    });
  }

  const roleMap: Record<string, string> = {};
  for (const r of DEFAULT_SYSTEM_ROLES) {
    let role = await db.orm.public.OrganizationRole.first({
      organizationId: org.id,
      name: r.name,
    });
    if (!role) {
      role = await db.orm.public.OrganizationRole.create({
        organizationId: org.id,
        name: r.name,
        displayName: r.displayName,
        description: r.description,
        isSystem: true,
        permissions: r.permissions,
      });
    }
    roleMap[r.name] = role.id;
  }

  for (const cr of params.customRoles ?? []) {
    let role = await db.orm.public.OrganizationRole.first({
      organizationId: org.id,
      name: cr.name,
    });
    if (!role) {
      role = await db.orm.public.OrganizationRole.create({
        organizationId: org.id,
        name: cr.name,
        displayName: cr.displayName,
        description: cr.description,
        isSystem: false,
        permissions: cr.permissions,
      });
    }
    roleMap[cr.name] = role.id;
  }

  return { org, roleMap };
}

async function ensureOrgMember(params: {
  organizationId: string;
  userId: string;
  roleId: string;
  customTitle: string;
  status?: string;
}) {
  const existing = await db.orm.public.OrganizationMember.first({
    organizationId: params.organizationId,
    userId: params.userId,
  });
  if (existing) return existing;
  return db.orm.public.OrganizationMember.create({
    organizationId: params.organizationId,
    userId: params.userId,
    roleId: params.roleId,
    customTitle: params.customTitle,
    status: params.status ?? 'active',
  });
}

async function ensureEvent(params: {
  id: string;
  createdBy: string;
  organizationId: string;
  organizationName: string;
  title: string;
  slug: string;
  description: string;
  shortDescription: string;
  bannerUrl?: string;
  category: string;
  status: string;
  visibility?: string;
  startDate: Date;
  endDate: Date;
  locationType: string;
  venueName: string;
  address: string;
  city: string;
  onlineUrl?: string;
  latitude: number;
  longitude: number;
  attendanceQrToken: string;
  company: string;
  ticketTiers: Array<{
    id: string;
    name: string;
    price: number;
    quota: number;
    sold: number;
    benefits: string[];
    isAvailable: boolean;
  }>;
}) {
  const existing = await db.orm.public.Event.first({ slug: params.slug });
  if (existing) {
    if (!existing.bannerUrl && params.bannerUrl) {
      await db.orm.public.Event.where({ id: existing.id }).update({
        bannerUrl: params.bannerUrl,
      });
    }
    return existing;
  }
  return db.orm.public.Event.create({
    id: params.id,
    createdBy: params.createdBy,
    organizationId: params.organizationId,
    title: params.title,
    slug: params.slug,
    description: params.description,
    shortDescription: params.shortDescription,
    bannerUrl: params.bannerUrl ?? null,
    category: params.category,
    status: params.status,
    visibility: params.visibility ?? 'public',
    startDate: params.startDate,
    endDate: params.endDate,
    locationType: params.locationType,
    venueName: params.venueName,
    address: params.address,
    city: params.city,
    onlineUrl: params.onlineUrl ?? null,
    latitude: params.latitude,
    longitude: params.longitude,
    attendanceQrToken: params.attendanceQrToken,
    organizationName: params.organizationName,
    company: params.company,
    ticketTiers: params.ticketTiers,
  });
}

async function ensureEventMember(params: {
  eventId: string;
  userId: string;
  role: string;
  customTitle?: string;
  division: string;
}) {
  const existing = await db.orm.public.EventMember.first({
    eventId: params.eventId,
    userId: params.userId,
  });
  if (existing) return existing;
  return db.orm.public.EventMember.create({
    eventId: params.eventId,
    userId: params.userId,
    role: params.role,
    customTitle: params.customTitle ?? null,
    division: params.division,
    status: 'active',
  });
}

async function ensureRegistration(params: {
  eventId: string;
  userId: string;
  tierId: string;
  tierName: string;
  price: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
  attendeeInstitution: string;
  ticketCode: string;
  checkedInAt?: Date | null;
}) {
  const existing = await db.orm.public.EventRegistration.first({
    eventId: params.eventId,
    userId: params.userId,
  });
  if (existing) return existing;
  return db.orm.public.EventRegistration.create({
    eventId: params.eventId,
    userId: params.userId,
    tierId: params.tierId,
    tierName: params.tierName,
    price: params.price,
    paymentMethod: params.paymentMethod,
    paymentStatus: params.paymentStatus,
    status: params.status,
    attendeeName: params.attendeeName,
    attendeeEmail: params.attendeeEmail,
    attendeePhone: params.attendeePhone,
    attendeeInstitution: params.attendeeInstitution,
    ticketCode: params.ticketCode,
    checkedInAt: params.checkedInAt ?? null,
  });
}

async function ensureBudget(
  eventId: string,
  amounts: Partial<Record<string, number>>,
) {
  for (const cat of DEFAULT_BUDGET_CATEGORIES) {
    const existing = await db.orm.public.EventBudgetCategory.first({
      eventId,
      category: cat.category,
    });
    if (!existing) {
      await db.orm.public.EventBudgetCategory.create({
        eventId,
        category: cat.category,
        label: cat.label,
        plannedAmount: amounts[cat.category] ?? 1500000,
      });
    }
  }
}

async function ensureExpense(params: {
  id: string;
  eventId: string;
  title: string;
  category: string;
  amount: number;
  receiptUrl?: string;
  receiptDate: Date;
  submittedById: string;
  submittedBy: string;
  division: string;
  spjStatus: string;
  approvedById?: string | null;
  approvedBy?: string | null;
  notes?: string;
}) {
  const existing = await db.orm.public.EventExpense.first({ id: params.id });
  if (existing) return existing;
  return db.orm.public.EventExpense.create({
    id: params.id,
    eventId: params.eventId,
    title: params.title,
    category: params.category,
    amount: params.amount,
    receiptUrl: params.receiptUrl ?? null,
    receiptDate: params.receiptDate,
    submittedById: params.submittedById,
    submittedBy: params.submittedBy,
    division: params.division,
    spjStatus: params.spjStatus,
    approvedById: params.approvedById ?? null,
    approvedBy: params.approvedBy ?? null,
    notes: params.notes ?? null,
  });
}

async function ensureTask(params: {
  id: string;
  eventId: string;
  title: string;
  description: string;
  assigneeId: string;
  assigneeName: string;
  division: string;
  dueDate: string;
  status: string;
}) {
  const existing = await db.orm.public.EventTask.first({ id: params.id });
  if (existing) return existing;
  return db.orm.public.EventTask.create({
    id: params.id,
    eventId: params.eventId,
    title: params.title,
    description: params.description,
    assigneeId: params.assigneeId,
    assigneeName: params.assigneeName,
    division: params.division,
    dueDate: params.dueDate,
    status: params.status,
  });
}

async function ensureInvitation(params: {
  id: string;
  eventId: string;
  invitedBy: string;
  email: string;
  role: string;
  customTitle: string;
  division: string;
  token: string;
  status: string;
  expiresAt: Date;
}) {
  const existing = await db.orm.public.EventInvitation.first({
    token: params.token,
  });
  if (existing) return existing;
  return db.orm.public.EventInvitation.create({
    id: params.id,
    eventId: params.eventId,
    invitedBy: params.invitedBy,
    email: params.email,
    role: params.role,
    customTitle: params.customTitle,
    division: params.division,
    token: params.token,
    status: params.status,
    expiresAt: params.expiresAt,
  });
}

async function ensureSponsorPackage(params: {
  id: string;
  name: string;
  price: number;
  slotLimit: number;
  slotsFilled: number;
  deliverables: string[];
  color: string;
}) {
  const existing = await db.orm.public.SponsorPackage.first({ name: params.name });
  if (existing) return existing;
  return db.orm.public.SponsorPackage.create({
    id: params.id,
    name: params.name,
    price: params.price,
    slotLimit: params.slotLimit,
    slotsFilled: params.slotsFilled,
    deliverables: params.deliverables,
    color: params.color,
  });
}

async function ensureSponsorLead(params: {
  id: string;
  eventId: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  stage: string;
  packageInterest: string;
  value: number;
  lastContactDate: string;
  notes: string;
  assignedCommittee: string;
}) {
  const existing = await db.orm.public.SponsorLead.first({ id: params.id });
  if (existing) return existing;
  return db.orm.public.SponsorLead.create({
    id: params.id,
    eventId: params.eventId,
    companyName: params.companyName,
    contactPerson: params.contactPerson,
    email: params.email,
    phone: params.phone,
    stage: params.stage,
    packageInterest: params.packageInterest,
    value: params.value,
    lastContactDate: params.lastContactDate,
    notes: params.notes,
    assignedCommittee: params.assignedCommittee,
  });
}

async function ensureCertificateTemplate(params: {
  id: string;
  eventId: string;
  name: string;
  category: string;
  colors: Record<string, string>;
  borderStyle: string;
  borderWidth: number;
  orientation: string;
  logoUrl: string;
  embedLogoInQr: boolean;
  badgeText: string;
  title: string;
  subtitle: string;
  description: string;
  showStudentId: boolean;
  showGroupMembers: boolean;
  signatories: Array<{
    id: string;
    name: string;
    title: string;
    idNumber?: string;
  }>;
}) {
  const existing = await db.orm.public.CertificateTemplate.first({ id: params.id });
  if (existing) return existing;
  return db.orm.public.CertificateTemplate.create({
    id: params.id,
    eventId: params.eventId,
    name: params.name,
    category: params.category,
    colors: params.colors,
    borderStyle: params.borderStyle,
    borderWidth: params.borderWidth,
    orientation: params.orientation,
    logoUrl: params.logoUrl,
    embedLogoInQr: params.embedLogoInQr,
    badgeText: params.badgeText,
    title: params.title,
    subtitle: params.subtitle,
    description: params.description,
    showStudentId: params.showStudentId,
    showGroupMembers: params.showGroupMembers,
    signatories: params.signatories,
  });
}

async function ensureCertificate(params: {
  id: string;
  eventId: string;
  templateId: string;
  certificateNumber: string;
  recipientName: string;
  recipientEmail: string;
  studentId?: string | null;
  company: string;
  eventTitle: string;
  organizationName: string;
  issueDate: string;
  role: string;
  category: string;
  recipientType: string;
  groupName?: string | null;
  groupMembers?: string[] | null;
  rank?: string | null;
  roleLabel?: string | null;
  signatories: Array<{
    name: string;
    title: string;
    idNumber?: string;
    signatureQrValue?: string;
  }>;
  templateSnapshot: Record<string, unknown>;
}) {
  const existing = await db.orm.public.Certificate.first({
    certificateNumber: params.certificateNumber,
  });
  if (existing) return existing;
  return db.orm.public.Certificate.create({
    id: params.id,
    eventId: params.eventId,
    templateId: params.templateId,
    certificateNumber: params.certificateNumber,
    recipientName: params.recipientName,
    recipientEmail: params.recipientEmail,
    studentId: params.studentId ?? null,
    company: params.company,
    eventTitle: params.eventTitle,
    organizationName: params.organizationName,
    issueDate: params.issueDate,
    role: params.role,
    category: params.category,
    recipientType: params.recipientType,
    groupName: params.groupName ?? null,
    groupMembers: params.groupMembers ?? null,
    rank: params.rank ?? null,
    roleLabel: params.roleLabel ?? null,
    verified: true,
    qrCodeUrl: `/verify/${encodeURIComponent(params.certificateNumber)}`,
    signatories: params.signatories,
    templateSnapshot: params.templateSnapshot as never,
  });
}

async function main() {
  const passwordHash = await argon2.hash('password123');

  // 1. Dummy users (password for all: password123)
  const arya = await ensureUser({
    id: '00000000-0000-0000-0000-000000000001',
    displayName: 'Arya Pratama',
    username: 'arya',
    email: 'arya@student.telkomuniversity.ac.id',
    company: DEFAULT_CAMPUS,
    passwordHash,
  });
  const rina = await ensureUser({
    id: '00000000-0000-0000-0000-000000000002',
    displayName: 'Rina Kartika',
    username: 'rina',
    email: 'rina@student.telkomuniversity.ac.id',
    company: DEFAULT_CAMPUS,
    passwordHash,
  });
  const dimas = await ensureUser({
    id: '00000000-0000-0000-0000-000000000003',
    displayName: 'Dimas Saputra',
    username: 'dimas',
    email: 'dimas@student.telkomuniversity.ac.id',
    company: DEFAULT_CAMPUS,
    passwordHash,
  });
  const nadia = await ensureUser({
    id: '00000000-0000-0000-0000-000000000004',
    displayName: 'Nadia Rahmawati',
    username: 'nadia',
    email: 'nadia@student.telkomuniversity.ac.id',
    company: DEFAULT_CAMPUS,
    passwordHash,
  });
  const budi = await ensureUser({
    id: '00000000-0000-0000-0000-000000000005',
    displayName: 'Budi Santoso',
    username: 'budi',
    email: 'budi@student.telkomuniversity.ac.id',
    company: 'Institut Teknologi Bandung',
    passwordHash,
  });
  const siti = await ensureUser({
    id: '00000000-0000-0000-0000-000000000006',
    displayName: 'Siti Nurhaliza',
    username: 'siti',
    email: 'siti@ui.ac.id',
    company: 'Universitas Indonesia',
    passwordHash,
  });

  // Also connect an existing primary dev user if present (e.g. evangelionxyz)
  const existingDevUser = await db.orm.public.User.first({
    username: 'evangelionxyz',
  });
  const primaryTeam = [
    { user: arya, label: 'Arya Pratama' },
    { user: rina, label: 'Rina Kartika' },
    { user: dimas, label: 'Dimas Saputra' },
    { user: nadia, label: 'Nadia Rahmawati' },
  ];

  // 2. Organizations (3 orgs + system roles + custom roles)
  const hmif = await ensureOrganization({
    id: '33333333-3333-3333-3333-333333333301',
    name: 'Himpunan Mahasiswa Informatika (HMIF)',
    slug: 'hmif-telkom-university',
    company: DEFAULT_CAMPUS,
    description:
      'Organisasi kemahasiswaan Fakultas Informatika Telkom University yang mewadahi inovasi teknologi, kompetisi, dan pengembangan karier mahasiswa.',
    createdBy: arya.id,
    customRoles: [
      {
        name: 'humas_sponsor',
        displayName: 'Humas & Sponsorship',
        description:
          'Mengelola relasi mitra industri, proposal kerja sama, dan pipeline sponsorship.',
        permissions: ['org:view', 'sponsor:view', 'sponsor:manage', 'cert:verify'],
      },
      {
        name: 'divisi_sertifikat',
        displayName: 'Divisi Sertifikasi & Media',
        description:
          'Mendesain template e-sertifikat, menerbitkan sertifikat resmi, dan mengelola publikasi.',
        permissions: ['org:view', 'cert:issue', 'cert:verify'],
      },
    ],
  });

  await ensureOrgMember({
    organizationId: hmif.org.id,
    userId: arya.id,
    roleId: hmif.roleMap['owner']!,
    customTitle: 'Ketua Himpunan',
  });
  await ensureOrgMember({
    organizationId: hmif.org.id,
    userId: rina.id,
    roleId: hmif.roleMap['treasurer']!,
    customTitle: 'Bendahara Umum',
  });
  await ensureOrgMember({
    organizationId: hmif.org.id,
    userId: dimas.id,
    roleId: hmif.roleMap['event_manager']!,
    customTitle: 'Koordinator Acara',
  });
  await ensureOrgMember({
    organizationId: hmif.org.id,
    userId: nadia.id,
    roleId: hmif.roleMap['humas_sponsor']!,
    customTitle: 'Kepala Divisi Sponsorship',
  });
  await ensureOrgMember({
    organizationId: hmif.org.id,
    userId: budi.id,
    roleId: hmif.roleMap['member']!,
    customTitle: 'Kolaborator Eksternal',
  });
  if (existingDevUser) {
    await ensureOrgMember({
      organizationId: hmif.org.id,
      userId: existingDevUser.id,
      roleId: hmif.roleMap['admin']!,
      customTitle: 'Lead Developer & Admin',
    });
  }

  const bem = await ensureOrganization({
    id: '33333333-3333-3333-3333-333333333302',
    name: 'BEM Kema Telkom University',
    slug: 'bem-kema-telkom-university',
    company: DEFAULT_CAMPUS,
    description:
      'Badan Eksekutif Mahasiswa Keluarga Mahasiswa Telkom University yang mengoordinasikan kegiatan lintas fakultas dan festival kampus.',
    createdBy: rina.id,
    customRoles: [
      {
        name: 'sekretaris_umum',
        displayName: 'Sekretaris Umum',
        description:
          'Mengelola administrasi kegiatan, persuratan, dan verifikasi e-sertifikat lintas fakultas.',
        permissions: [
          'org:view',
          'org:manage_members',
          'event:edit',
          'cert:issue',
          'cert:verify',
        ],
      },
    ],
  });

  await ensureOrgMember({
    organizationId: bem.org.id,
    userId: rina.id,
    roleId: bem.roleMap['owner']!,
    customTitle: 'Presiden Mahasiswa',
  });
  await ensureOrgMember({
    organizationId: bem.org.id,
    userId: arya.id,
    roleId: bem.roleMap['admin']!,
    customTitle: 'Menteri Teknologi & Inovasi',
  });
  await ensureOrgMember({
    organizationId: bem.org.id,
    userId: nadia.id,
    roleId: bem.roleMap['sekretaris_umum']!,
    customTitle: 'Sekretaris Umum',
  });
  await ensureOrgMember({
    organizationId: bem.org.id,
    userId: dimas.id,
    roleId: bem.roleMap['event_manager']!,
    customTitle: 'Menteri Event & Budaya',
  });
  if (existingDevUser) {
    await ensureOrgMember({
      organizationId: bem.org.id,
      userId: existingDevUser.id,
      roleId: bem.roleMap['admin']!,
      customTitle: 'Koordinator Digital Platform',
    });
  }

  const cci = await ensureOrganization({
    id: '33333333-3333-3333-3333-333333333303',
    name: 'UKM Central Computer Improvement (CCI)',
    slug: 'cci-telkom-university',
    company: DEFAULT_CAMPUS,
    description:
      'Unit Kegiatan Mahasiswa bidang teknologi informasi dengan divisi Web Development, UI/UX Design, Data Science, dan Cyber Security.',
    createdBy: dimas.id,
  });

  await ensureOrgMember({
    organizationId: cci.org.id,
    userId: dimas.id,
    roleId: cci.roleMap['owner']!,
    customTitle: 'Ketua Umum CCI',
  });
  await ensureOrgMember({
    organizationId: cci.org.id,
    userId: arya.id,
    roleId: cci.roleMap['event_manager']!,
    customTitle: 'Kepala Divisi Web Dev',
  });
  await ensureOrgMember({
    organizationId: cci.org.id,
    userId: siti.id,
    roleId: cci.roleMap['member']!,
    customTitle: 'Mentor Tamu UI/UX',
  });
  if (existingDevUser) {
    await ensureOrgMember({
      organizationId: cci.org.id,
      userId: existingDevUser.id,
      roleId: cci.roleMap['owner']!,
      customTitle: 'Technical Advisor',
    });
  }

  // 3. Events (5 diverse events)
  const techFest = await ensureEvent({
    id: '11111111-1111-1111-1111-111111111101',
    createdBy: arya.id,
    organizationId: hmif.org.id,
    organizationName: hmif.org.name,
    title: 'Telkom Tech Fest 2026',
    slug: 'telkom-tech-fest-2026',
    description:
      'Seminar teknologi nasional, expo inovasi produk digital mahasiswa, dan sesi networking bersama praktisi industri dari Telkom Indonesia, GoTo, dan startup Bandung.',
    shortDescription: 'Seminar & Expo Teknologi Telkom University',
    bannerUrl:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80',
    category: 'technology',
    status: 'published',
    startDate: new Date('2026-12-15T09:00:00.000Z'),
    endDate: new Date('2026-12-15T17:00:00.000Z'),
    locationType: 'offline',
    venueName: 'Auditorium Gedung Damar (Telkom University)',
    address: 'Jl. Telekomunikasi No. 1, Terusan Buahbatu, Bandung',
    city: 'Bandung',
    latitude: -6.973007,
    longitude: 107.630348,
    attendanceQrToken: 'CNV-ATT-TECHFEST-2026',
    company: DEFAULT_CAMPUS,
    ticketTiers: [
      {
        id: 'reguler-telu',
        name: 'Mahasiswa Telkom University',
        price: 0,
        quota: 250,
        sold: 3,
        benefits: ['E-Certificate', 'Snack', 'Seminar Kit'],
        isAvailable: true,
      },
      {
        id: 'umum',
        name: 'Umum / Eksternal',
        price: 50000,
        quota: 100,
        sold: 2,
        benefits: ['E-Certificate', 'Lunch', 'Networking Session'],
        isAvailable: true,
      },
      {
        id: 'vip-pass',
        name: 'VIP Fast Track',
        price: 125000,
        quota: 30,
        sold: 1,
        benefits: [
          'Front Row Seat',
          'Exclusive Merchandise',
          'Speaker Meet & Greet',
          'E-Certificate',
        ],
        isAvailable: true,
      },
    ],
  });

  const hackathon = await ensureEvent({
    id: '11111111-1111-1111-1111-111111111102',
    createdBy: arya.id,
    organizationId: hmif.org.id,
    organizationName: hmif.org.name,
    title: 'Hackathon Nusantara 2026',
    slug: 'hackathon-nusantara-2026',
    description:
      'Kompetisi pengembangan aplikasi 36 jam tingkat nasional dengan tema Smart Campus & Sustainable AI. Terbuka untuk tim mahasiswa dari seluruh Indonesia dengan total hadiah Rp 50.000.000.',
    shortDescription: 'Kompetisi Hackathon 36 Jam Tingkat Nasional',
    bannerUrl:
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1400&q=80',
    category: 'competition',
    status: 'published',
    startDate: new Date('2026-12-20T08:00:00.000Z'),
    endDate: new Date('2026-12-21T20:00:00.000Z'),
    locationType: 'hybrid',
    venueName: 'Telkom University Convention Hall (TUCH)',
    address: 'Jl. Telekomunikasi No. 1, Dayeuhkolot, Bandung',
    city: 'Bandung',
    onlineUrl: 'https://meet.convena.id/hackathon-nusantara-2026',
    latitude: -6.972235,
    longitude: 107.631755,
    attendanceQrToken: 'CNV-ATT-HACKATHON-2026',
    company: DEFAULT_CAMPUS,
    ticketTiers: [
      {
        id: 'early-bird-team',
        name: 'Early Bird (Per Tim)',
        price: 150000,
        quota: 50,
        sold: 2,
        benefits: [
          'Sertifikat Finalis',
          'Konsumsi 36 Jam',
          'Mentoring Industri',
          'Merchandise Tim',
        ],
        isAvailable: true,
      },
      {
        id: 'regular-team',
        name: 'Reguler (Per Tim)',
        price: 250000,
        quota: 80,
        sold: 1,
        benefits: ['Sertifikat Finalis', 'Konsumsi 36 Jam', 'Mentoring Industri'],
        isAvailable: true,
      },
    ],
  });

  const workshop = await ensureEvent({
    id: '11111111-1111-1111-1111-111111111103',
    createdBy: dimas.id,
    organizationId: cci.org.id,
    organizationName: cci.org.name,
    title: 'Workshop UI/UX & Design System 2026',
    slug: 'workshop-uiux-design-system-2026',
    description:
      'Pelatihan praktik langsung membangun design system scalable di Figma dan implementasinya ke komponen React + Tailwind CSS bersama Senior Product Designer.',
    shortDescription: 'Hands-on Figma & React Design System',
    bannerUrl:
      'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=1400&q=80',
    category: 'workshop',
    status: 'published',
    startDate: new Date('2026-12-28T13:00:00.000Z'),
    endDate: new Date('2026-12-28T16:30:00.000Z'),
    locationType: 'offline',
    venueName: 'Gedung TULT Ruang 0904',
    address: 'Telkom University Landmark Tower, Bandung',
    city: 'Bandung',
    latitude: -6.969345,
    longitude: 107.628258,
    attendanceQrToken: 'CNV-ATT-WORKSHOP-UIUX-2026',
    company: DEFAULT_CAMPUS,
    ticketTiers: [
      {
        id: 'member-cci',
        name: 'Anggota CCI / Mahasiswa Tel-U',
        price: 15000,
        quota: 60,
        sold: 2,
        benefits: ['E-Certificate', 'Template Figma', 'Coffee Break'],
        isAvailable: true,
      },
      {
        id: 'external-pass',
        name: 'Peserta Umum',
        price: 35000,
        quota: 40,
        sold: 1,
        benefits: ['E-Certificate', 'Template Figma', 'Rekaman Sesi'],
        isAvailable: true,
      },
    ],
  });

  const aiSeminar = await ensureEvent({
    id: '11111111-1111-1111-1111-111111111104',
    createdBy: rina.id,
    organizationId: bem.org.id,
    organizationName: bem.org.name,
    title: 'Seminar Nasional AI & Cloud Engineering',
    slug: 'seminar-nasional-ai-cloud-2026',
    description:
      'Kupas tuntas arsitektur LLM produksi, cloud native deployment, dan peluang riset kecerdasan buatan bersama akademisi ITB, UI, dan Telkom University.',
    shortDescription: 'Seminar Hybrid AI & Cloud bersama Akademisi',
    bannerUrl:
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=80',
    category: 'seminar',
    status: 'completed',
    startDate: new Date('2026-11-10T09:00:00.000Z'),
    endDate: new Date('2026-11-10T15:00:00.000Z'),
    locationType: 'hybrid',
    venueName: 'Aula Fakultas Informatika (IF)',
    address: 'Jl. Telekomunikasi No. 1, Bandung',
    city: 'Bandung',
    onlineUrl: 'https://meet.convena.id/seminar-ai-cloud-2026',
    latitude: -6.973512,
    longitude: 107.630981,
    attendanceQrToken: 'CNV-ATT-AI-CLOUD-2026',
    company: DEFAULT_CAMPUS,
    ticketTiers: [
      {
        id: 'online-free',
        name: 'Online Stream (Gratis)',
        price: 0,
        quota: 500,
        sold: 2,
        benefits: ['E-Certificate', 'Slide Materi'],
        isAvailable: false,
      },
      {
        id: 'offline-seat',
        name: 'Offline Seat',
        price: 25000,
        quota: 150,
        sold: 2,
        benefits: ['E-Certificate', 'Snack & Lunch', 'Slide Materi'],
        isAvailable: false,
      },
    ],
  });

  const festival = await ensureEvent({
    id: '11111111-1111-1111-1111-111111111105',
    createdBy: rina.id,
    organizationId: bem.org.id,
    organizationName: bem.org.name,
    title: 'Malam Apresiasi & Festival Kreatif Tel-U 2027',
    slug: 'malam-apresiasi-festival-kreatif-2027',
    description:
      'Panggung apresiasi prestasi organisasi mahasiswa, pameran karya seni digital, dan pertunjukan musik kampus tahunan BEM Kema Telkom University.',
    shortDescription: 'Festival Kreatif & Awarding Night BEM Tel-U',
    bannerUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80',
    category: 'festival',
    status: 'draft',
    startDate: new Date('2027-01-24T15:00:00.000Z'),
    endDate: new Date('2027-01-24T22:00:00.000Z'),
    locationType: 'offline',
    venueName: 'Amphitheater Telkom University',
    address: 'Jl. Telekomunikasi No. 1, Bandung',
    city: 'Bandung',
    latitude: -6.973991,
    longitude: 107.629512,
    attendanceQrToken: 'CNV-ATT-FESTIVAL-2027',
    company: DEFAULT_CAMPUS,
    ticketTiers: [
      {
        id: 'presale-1',
        name: 'Presale 1',
        price: 30000,
        quota: 300,
        sold: 0,
        benefits: ['Tiket Masuk', 'E-Certificate', 'Sticker Pack'],
        isAvailable: true,
      },
    ],
  });

  // 4. Event Members (committee rosters across events)
  for (const ev of [techFest, hackathon, workshop, aiSeminar, festival]) {
    await ensureEventMember({
      eventId: ev.id,
      userId: arya.id,
      role: 'owner',
      customTitle: 'Penanggung Jawab',
      division: 'Inti',
    });
    await ensureEventMember({
      eventId: ev.id,
      userId: rina.id,
      role: 'treasurer',
      customTitle: 'Bendahara Event',
      division: 'Keuangan',
    });
    await ensureEventMember({
      eventId: ev.id,
      userId: dimas.id,
      role: 'admin',
      customTitle: 'Ketua Pelaksana',
      division: 'Acara',
    });
    await ensureEventMember({
      eventId: ev.id,
      userId: nadia.id,
      role: 'committee',
      customTitle: 'Koordinator Sponsor',
      division: 'Sponsorship',
    });
    if (existingDevUser) {
      await ensureEventMember({
        eventId: ev.id,
        userId: existingDevUser.id,
        role: 'owner',
        customTitle: 'Project Lead',
        division: 'Inti',
      });
    }
  }

  // 5. Event Invitations
  await ensureInvitation({
    id: '22222222-2222-2222-2222-222222222201',
    eventId: techFest.id,
    invitedBy: arya.id,
    email: 'budi@student.telkomuniversity.ac.id',
    role: 'committee',
    customTitle: 'PIC Dokumentasi',
    division: 'Publikasi & Dokumentasi',
    token: 'inv-techfest-doc-2026',
    status: 'pending',
    expiresAt: new Date('2027-01-31T23:59:59.000Z'),
  });
  await ensureInvitation({
    id: '22222222-2222-2222-2222-222222222202',
    eventId: hackathon.id,
    invitedBy: dimas.id,
    email: 'siti@ui.ac.id',
    role: 'committee',
    customTitle: 'Dewan Juri Eksternal',
    division: 'Penjurian',
    token: 'inv-hackathon-jury-2026',
    status: 'accepted',
    expiresAt: new Date('2027-01-31T23:59:59.000Z'),
  });

  // 6. Event Registrations
  await ensureRegistration({
    eventId: techFest.id,
    userId: arya.id,
    tierId: 'reguler-telu',
    tierName: 'Mahasiswa Telkom University',
    price: 0,
    paymentMethod: 'free',
    paymentStatus: 'paid',
    status: 'checked_in',
    attendeeName: arya.displayName,
    attendeeEmail: arya.email,
    attendeePhone: '081234567801',
    attendeeInstitution: DEFAULT_CAMPUS,
    ticketCode: 'TTF-2026-0001',
    checkedInAt: new Date('2026-12-15T08:42:00.000Z'),
  });
  await ensureRegistration({
    eventId: techFest.id,
    userId: rina.id,
    tierId: 'reguler-telu',
    tierName: 'Mahasiswa Telkom University',
    price: 0,
    paymentMethod: 'free',
    paymentStatus: 'paid',
    status: 'checked_in',
    attendeeName: rina.displayName,
    attendeeEmail: rina.email,
    attendeePhone: '081234567802',
    attendeeInstitution: DEFAULT_CAMPUS,
    ticketCode: 'TTF-2026-0002',
    checkedInAt: new Date('2026-12-15T08:48:00.000Z'),
  });
  await ensureRegistration({
    eventId: techFest.id,
    userId: nadia.id,
    tierId: 'reguler-telu',
    tierName: 'Mahasiswa Telkom University',
    price: 0,
    paymentMethod: 'free',
    paymentStatus: 'paid',
    status: 'confirmed',
    attendeeName: nadia.displayName,
    attendeeEmail: nadia.email,
    attendeePhone: '081234567804',
    attendeeInstitution: DEFAULT_CAMPUS,
    ticketCode: 'TTF-2026-0003',
  });
  await ensureRegistration({
    eventId: techFest.id,
    userId: budi.id,
    tierId: 'umum',
    tierName: 'Umum / Eksternal',
    price: 50000,
    paymentMethod: 'qris',
    paymentStatus: 'paid',
    status: 'checked_in',
    attendeeName: budi.displayName,
    attendeeEmail: budi.email,
    attendeePhone: '081234567805',
    attendeeInstitution: 'Institut Teknologi Bandung',
    ticketCode: 'TTF-2026-0004',
    checkedInAt: new Date('2026-12-15T08:55:00.000Z'),
  });
  await ensureRegistration({
    eventId: techFest.id,
    userId: siti.id,
    tierId: 'vip-pass',
    tierName: 'VIP Fast Track',
    price: 125000,
    paymentMethod: 'bank_transfer',
    paymentStatus: 'paid',
    status: 'checked_in',
    attendeeName: siti.displayName,
    attendeeEmail: siti.email,
    attendeePhone: '081234567806',
    attendeeInstitution: 'Universitas Indonesia',
    ticketCode: 'TTF-2026-0005',
    checkedInAt: new Date('2026-12-15T08:30:00.000Z'),
  });
  if (existingDevUser) {
    await ensureRegistration({
      eventId: techFest.id,
      userId: existingDevUser.id,
      tierId: 'umum',
      tierName: 'Umum / Eksternal',
      price: 50000,
      paymentMethod: 'qris',
      paymentStatus: 'paid',
      status: 'confirmed',
      attendeeName: existingDevUser.displayName,
      attendeeEmail: existingDevUser.email,
      attendeePhone: '081299990001',
      attendeeInstitution: DEFAULT_CAMPUS,
      ticketCode: 'TTF-2026-0006',
    });
  }

  // Hackathon registrations
  await ensureRegistration({
    eventId: hackathon.id,
    userId: budi.id,
    tierId: 'early-bird-team',
    tierName: 'Early Bird (Per Tim)',
    price: 150000,
    paymentMethod: 'qris',
    paymentStatus: 'paid',
    status: 'checked_in',
    attendeeName: budi.displayName,
    attendeeEmail: budi.email,
    attendeePhone: '081234567805',
    attendeeInstitution: 'Institut Teknologi Bandung',
    ticketCode: 'HCK-2026-0001',
    checkedInAt: new Date('2026-12-20T07:50:00.000Z'),
  });
  await ensureRegistration({
    eventId: hackathon.id,
    userId: siti.id,
    tierId: 'early-bird-team',
    tierName: 'Early Bird (Per Tim)',
    price: 150000,
    paymentMethod: 'bank_transfer',
    paymentStatus: 'paid',
    status: 'checked_in',
    attendeeName: siti.displayName,
    attendeeEmail: siti.email,
    attendeePhone: '081234567806',
    attendeeInstitution: 'Universitas Indonesia',
    ticketCode: 'HCK-2026-0002',
    checkedInAt: new Date('2026-12-20T07:55:00.000Z'),
  });
  await ensureRegistration({
    eventId: hackathon.id,
    userId: dimas.id,
    tierId: 'regular-team',
    tierName: 'Reguler (Per Tim)',
    price: 250000,
    paymentMethod: 'qris',
    paymentStatus: 'paid',
    status: 'confirmed',
    attendeeName: dimas.displayName,
    attendeeEmail: dimas.email,
    attendeePhone: '081234567803',
    attendeeInstitution: DEFAULT_CAMPUS,
    ticketCode: 'HCK-2026-0003',
  });

  // Workshop registrations
  await ensureRegistration({
    eventId: workshop.id,
    userId: nadia.id,
    tierId: 'member-cci',
    tierName: 'Anggota CCI / Mahasiswa Tel-U',
    price: 15000,
    paymentMethod: 'qris',
    paymentStatus: 'paid',
    status: 'confirmed',
    attendeeName: nadia.displayName,
    attendeeEmail: nadia.email,
    attendeePhone: '081234567804',
    attendeeInstitution: DEFAULT_CAMPUS,
    ticketCode: 'WKS-2026-0001',
  });
  await ensureRegistration({
    eventId: workshop.id,
    userId: siti.id,
    tierId: 'external-pass',
    tierName: 'Peserta Umum',
    price: 35000,
    paymentMethod: 'bank_transfer',
    paymentStatus: 'paid',
    status: 'confirmed',
    attendeeName: siti.displayName,
    attendeeEmail: siti.email,
    attendeePhone: '081234567806',
    attendeeInstitution: 'Universitas Indonesia',
    ticketCode: 'WKS-2026-0002',
  });

  // AI Seminar (completed) registrations
  await ensureRegistration({
    eventId: aiSeminar.id,
    userId: arya.id,
    tierId: 'offline-seat',
    tierName: 'Offline Seat',
    price: 25000,
    paymentMethod: 'qris',
    paymentStatus: 'paid',
    status: 'checked_in',
    attendeeName: arya.displayName,
    attendeeEmail: arya.email,
    attendeePhone: '081234567801',
    attendeeInstitution: DEFAULT_CAMPUS,
    ticketCode: 'AIC-2026-0001',
    checkedInAt: new Date('2026-11-10T08:40:00.000Z'),
  });
  await ensureRegistration({
    eventId: aiSeminar.id,
    userId: budi.id,
    tierId: 'online-free',
    tierName: 'Online Stream (Gratis)',
    price: 0,
    paymentMethod: 'free',
    paymentStatus: 'paid',
    status: 'checked_in',
    attendeeName: budi.displayName,
    attendeeEmail: budi.email,
    attendeePhone: '081234567805',
    attendeeInstitution: 'Institut Teknologi Bandung',
    ticketCode: 'AIC-2026-0002',
    checkedInAt: new Date('2026-11-10T09:05:00.000Z'),
  });

  // 7. Budget Categories & Expenses (SPJ)
  await ensureBudget(techFest.id, {
    venue: 7500000,
    catering: 4500000,
    equipment: 6000000,
    marketing: 3000000,
    speaker_honor: 8000000,
    logistics: 3500000,
    other: 1500000,
  });
  await ensureBudget(hackathon.id, {
    venue: 9000000,
    catering: 7500000,
    equipment: 5500000,
    marketing: 2500000,
    speaker_honor: 6000000,
    logistics: 4000000,
    other: 2000000,
  });
  await ensureBudget(workshop.id, {
    venue: 1000000,
    catering: 1200000,
    equipment: 800000,
    marketing: 600000,
    speaker_honor: 2000000,
    logistics: 500000,
    other: 400000,
  });
  await ensureBudget(aiSeminar.id, {
    venue: 2500000,
    catering: 2000000,
    equipment: 1500000,
    marketing: 1000000,
    speaker_honor: 4500000,
    logistics: 800000,
    other: 500000,
  });
  await ensureBudget(festival.id, {
    venue: 10000000,
    catering: 5000000,
    equipment: 8500000,
    marketing: 4000000,
    speaker_honor: 7000000,
    logistics: 3000000,
    other: 2000000,
  });

  const expensesSeed = [
    {
      id: '44444444-4444-4444-4444-444444444401',
      eventId: techFest.id,
      title: 'DP Sewa Auditorium Gedung Damar',
      category: 'venue',
      amount: 5000000,
      receiptDate: new Date('2026-11-28T00:00:00.000Z'),
      submittedById: dimas.id,
      submittedBy: dimas.displayName,
      division: 'Acara',
      spjStatus: 'verified',
      approvedById: rina.id,
      approvedBy: rina.displayName,
      notes: 'Kwitansi resmi UPT Logistik Telkom University.',
    },
    {
      id: '44444444-4444-4444-4444-444444444402',
      eventId: techFest.id,
      title: 'Sewa Sound System & LED Videotron',
      category: 'equipment',
      amount: 4250000,
      receiptDate: new Date('2026-12-05T00:00:00.000Z'),
      submittedById: dimas.id,
      submittedBy: dimas.displayName,
      division: 'Logistik',
      spjStatus: 'verified',
      approvedById: rina.id,
      approvedBy: rina.displayName,
      notes: 'Invoice vendor CV Prima Audio Bandung.',
    },
    {
      id: '44444444-4444-4444-4444-444444444403',
      eventId: techFest.id,
      title: 'Cetak Spanduk, X-Banner & ID Card Panitia',
      category: 'marketing',
      amount: 1650000,
      receiptDate: new Date('2026-12-09T00:00:00.000Z'),
      submittedById: nadia.id,
      submittedBy: nadia.displayName,
      division: 'Publikasi',
      spjStatus: 'submitted',
      notes: 'Menunggu verifikasi bendahara.',
    },
    {
      id: '44444444-4444-4444-4444-444444444404',
      eventId: techFest.id,
      title: 'Snack Box 300 Pax & Lunch Pembicara',
      category: 'catering',
      amount: 3800000,
      receiptDate: new Date('2026-12-12T00:00:00.000Z'),
      submittedById: nadia.id,
      submittedBy: nadia.displayName,
      division: 'Konsumsi',
      spjStatus: 'submitted',
      notes: 'Nota dari Catering Dapur Sunda.',
    },
    {
      id: '44444444-4444-4444-4444-444444444405',
      eventId: techFest.id,
      title: 'Honorarium Keynote Speaker',
      category: 'speaker_honor',
      amount: 5500000,
      receiptDate: new Date('2026-12-14T00:00:00.000Z'),
      submittedById: arya.id,
      submittedBy: arya.displayName,
      division: 'Inti',
      spjStatus: 'verified',
      approvedById: rina.id,
      approvedBy: rina.displayName,
      notes: 'Bukti transfer bank & tanda terima materi.',
    },
    {
      id: '44444444-4444-4444-4444-444444444406',
      eventId: techFest.id,
      title: 'Pembelian Merchandise Goodie Bag',
      category: 'logistics',
      amount: 2100000,
      receiptDate: new Date('2026-12-11T00:00:00.000Z'),
      submittedById: dimas.id,
      submittedBy: dimas.displayName,
      division: 'Logistik',
      spjStatus: 'rejected',
      approvedById: rina.id,
      approvedBy: rina.displayName,
      notes: 'Lampiran struk kurang jelas, harap unggah ulang.',
    },
    {
      id: '44444444-4444-4444-4444-444444444407',
      eventId: hackathon.id,
      title: 'Booking Telkom University Convention Hall',
      category: 'venue',
      amount: 6500000,
      receiptDate: new Date('2026-12-01T00:00:00.000Z'),
      submittedById: arya.id,
      submittedBy: arya.displayName,
      division: 'Inti',
      spjStatus: 'verified',
      approvedById: rina.id,
      approvedBy: rina.displayName,
      notes: 'Lunas untuk 2 hari pelaksanaan.',
    },
    {
      id: '44444444-4444-4444-4444-444444444408',
      eventId: hackathon.id,
      title: 'Katering Makan Malam & Sahur Koding Peserta',
      category: 'catering',
      amount: 4200000,
      receiptDate: new Date('2026-12-17T00:00:00.000Z'),
      submittedById: nadia.id,
      submittedBy: nadia.displayName,
      division: 'Konsumsi',
      spjStatus: 'draft',
      notes: 'Estimasi awal untuk 120 finalis.',
    },
  ];
  for (const exp of expensesSeed) {
    await ensureExpense(exp);
  }

  // 8. Committee Tasks
  const tasksSeed = [
    {
      id: '55555555-5555-5555-5555-555555555501',
      eventId: techFest.id,
      title: 'Finalisasi rundown & cue card MC',
      description: 'Koordinasi durasi materi bersama keynote speaker dan moderator.',
      assigneeId: dimas.id,
      assigneeName: dimas.displayName,
      division: 'Acara',
      dueDate: '2026-12-10',
      status: 'completed',
    },
    {
      id: '55555555-5555-5555-5555-555555555502',
      eventId: techFest.id,
      title: 'Follow-up MoU Sponsor Platinum',
      description: 'Konfirmasi logo vector resolusi tinggi dan penempatan booth.',
      assigneeId: nadia.id,
      assigneeName: nadia.displayName,
      division: 'Sponsorship',
      dueDate: '2026-12-12',
      status: 'completed',
    },
    {
      id: '55555555-5555-5555-5555-555555555503',
      eventId: techFest.id,
      title: 'Verifikasi berkas SPJ vendor publikasi',
      description: 'Cek ulang nominal kwitansi banner dan sticker pack.',
      assigneeId: rina.id,
      assigneeName: rina.displayName,
      division: 'Keuangan',
      dueDate: '2026-12-14',
      status: 'in_progress',
    },
    {
      id: '55555555-5555-5555-5555-555555555504',
      eventId: techFest.id,
      title: 'Gladi bersih & uji coba QR check-in',
      description: 'Pastikan scanner aplikasi mobile Convena terhubung ke server.',
      assigneeId: arya.id,
      assigneeName: arya.displayName,
      division: 'Inti',
      dueDate: '2026-12-14',
      status: 'in_progress',
    },
    {
      id: '55555555-5555-5555-5555-555555555505',
      eventId: techFest.id,
      title: 'Penerbitan e-sertifikat peserta & pembicara',
      description: 'Terbitkan sertifikat digital otomatis bagi peserta berstatus checked_in.',
      assigneeId: arya.id,
      assigneeName: arya.displayName,
      division: 'Sertifikasi',
      dueDate: '2026-12-16',
      status: 'todo',
    },
    {
      id: '55555555-5555-5555-5555-555555555506',
      eventId: hackathon.id,
      title: 'Siapkan rubrik penilaian juri',
      description: 'Finalisasi bobot inovasi, implementasi teknis, UI/UX, dan dampak bisnis.',
      assigneeId: dimas.id,
      assigneeName: dimas.displayName,
      division: 'Penjurian',
      dueDate: '2026-12-18',
      status: 'in_progress',
    },
    {
      id: '55555555-5555-5555-5555-555555555507',
      eventId: hackathon.id,
      title: 'Cek kapasitas Wi-Fi & colokan listrik TUCH',
      description: 'Koordinasi dengan tim IT kampus untuk bandwidth khusus 1 Gbps.',
      assigneeId: arya.id,
      assigneeName: arya.displayName,
      division: 'Logistik',
      dueDate: '2026-12-19',
      status: 'todo',
    },
    {
      id: '55555555-5555-5555-5555-555555555508',
      eventId: workshop.id,
      title: 'Bagikan starter file Figma kepada peserta',
      description: 'Kirim tautan duplikasi komponen design system H-1 workshop.',
      assigneeId: dimas.id,
      assigneeName: dimas.displayName,
      division: 'Acara',
      dueDate: '2026-12-27',
      status: 'todo',
    },
  ];
  for (const t of tasksSeed) {
    await ensureTask(t);
  }

  // 9. Sponsor Packages & Sponsor Leads
  await ensureSponsorPackage({
    id: '66666666-6666-6666-6666-666666666601',
    name: 'Platinum Sponsor',
    price: 25000000,
    slotLimit: 2,
    slotsFilled: 1,
    deliverables: [
      'Logo utama pada panggung, backdrop, dan sertifikat',
      'Booth eksklusif 3x3m di area utama',
      'Keynote speech 15 menit',
      'Akses database CV peserta terpilih',
    ],
    color: '#CFFE06',
  });
  await ensureSponsorPackage({
    id: '66666666-6666-6666-6666-666666666602',
    name: 'Gold Sponsor',
    price: 15000000,
    slotLimit: 4,
    slotsFilled: 2,
    deliverables: [
      'Logo ukuran besar pada media publikasi',
      'Booth 2x2m di lobby Auditorium',
      'Ad-libs MC di setiap sesi',
      'Publikasi 2 konten kolaborasi Instagram',
    ],
    color: '#F59E0B',
  });
  await ensureSponsorPackage({
    id: '66666666-6666-6666-6666-666666666603',
    name: 'Silver Sponsor',
    price: 7500000,
    slotLimit: 6,
    slotsFilled: 2,
    deliverables: [
      'Logo pada poster digital dan X-banner',
      'Ad-libs pembukaan & penutupan',
      'Pembagian brosur/voucher di seminar kit',
    ],
    color: '#94A3B8',
  });
  await ensureSponsorPackage({
    id: '66666666-6666-6666-6666-666666666604',
    name: 'Media Partner',
    price: 0,
    slotLimit: 10,
    slotsFilled: 3,
    deliverables: [
      'Logo partner pada materi promosi',
      'Cross-post Instagram Story & Feeds',
      'Press release pasca acara',
    ],
    color: '#38BDF8',
  });

  const leadsSeed = [
    {
      id: '77777777-7777-7777-7777-777777777701',
      eventId: techFest.id,
      companyName: 'PT Telkom Indonesia (Persero) Tbk',
      contactPerson: 'Hendra Wijaya',
      email: 'hendra.wijaya@telkom.co.id',
      phone: '081122334455',
      stage: 'paid',
      packageInterest: 'Platinum Sponsor',
      value: 25000000,
      lastContactDate: '2026-12-08',
      notes: 'Dana sudah masuk ke rekening himpunan. Menunggu materi booth.',
      assignedCommittee: nadia.displayName,
    },
    {
      id: '77777777-7777-7777-7777-777777777702',
      eventId: techFest.id,
      companyName: 'GoTo Financial',
      contactPerson: 'Clarissa Tan',
      email: 'clarissa.tan@gotofinancial.com',
      phone: '081298765432',
      stage: 'committed',
      packageInterest: 'Gold Sponsor',
      value: 15000000,
      lastContactDate: '2026-12-10',
      notes: 'MoU sudah ditandatangani, pencairan invoice H-3 acara.',
      assignedCommittee: nadia.displayName,
    },
    {
      id: '77777777-7777-7777-7777-777777777703',
      eventId: hackathon.id,
      companyName: 'Bank Mandiri Regional VI',
      contactPerson: 'Fajar Nugroho',
      email: 'fajar.nugroho@bankmandiri.co.id',
      phone: '081345678910',
      stage: 'negotiating',
      packageInterest: 'Gold Sponsor',
      value: 15000000,
      lastContactDate: '2026-12-11',
      notes: 'Diskusi tambahan benefit challenge khusus kategori Fintech.',
      assignedCommittee: arya.displayName,
    },
    {
      id: '77777777-7777-7777-7777-777777777704',
      eventId: techFest.id,
      companyName: 'Biznet Networks',
      contactPerson: 'Raka Mahendra',
      email: 'raka@biznetnetworks.com',
      phone: '081566778899',
      stage: 'proposal_sent',
      packageInterest: 'Silver Sponsor',
      value: 7500000,
      lastContactDate: '2026-12-09',
      notes: 'Proposal terkirim via email. Follow-up pekan ini.',
      assignedCommittee: nadia.displayName,
    },
    {
      id: '77777777-7777-7777-7777-777777777705',
      eventId: hackathon.id,
      companyName: 'Dicoding Indonesia',
      contactPerson: 'Narendra Putra',
      email: 'partnership@dicoding.com',
      phone: '081788990011',
      stage: 'contacted',
      packageInterest: 'Silver Sponsor',
      value: 7500000,
      lastContactDate: '2026-12-06',
      notes: 'Tertarik menyediakan token belajar sebagai hadiah tambahan.',
      assignedCommittee: dimas.displayName,
    },
    {
      id: '77777777-7777-7777-7777-777777777706',
      eventId: festival.id,
      companyName: 'Shopee Indonesia',
      contactPerson: 'Amelia Putri',
      email: 'campus@shopee.co.id',
      phone: '081900112233',
      stage: 'prospect',
      packageInterest: 'Platinum Sponsor',
      value: 25000000,
      lastContactDate: '2026-12-03',
      notes: 'Akan dihubungi setelah proposal Festival Kreatif 2027 final.',
      assignedCommittee: rina.displayName,
    },
    {
      id: '77777777-7777-7777-7777-777777777707',
      eventId: techFest.id,
      companyName: 'PT Nusantara Cloud',
      contactPerson: 'Deni Kurniawan',
      email: 'deni@nusantaracloud.id',
      phone: '081233445566',
      stage: 'rejected',
      packageInterest: 'Gold Sponsor',
      value: 15000000,
      lastContactDate: '2026-11-29',
      notes: 'Budget kuartal 4 sudah tertutup, diarahkan ke event Q1 2027.',
      assignedCommittee: nadia.displayName,
    },
  ];
  for (const lead of leadsSeed) {
    await ensureSponsorLead(lead);
  }

  // 10. Certificate Templates
  const techFestAttendanceTpl = await ensureCertificateTemplate({
    id: '88888888-8888-8888-8888-888888888801',
    eventId: techFest.id,
    name: 'Template Peserta Telkom Tech Fest 2026',
    category: 'attendance',
    colors: {
      background: '#0D0D0D',
      surface: '#161616',
      primary: '#CFFE06',
      accent: '#DF00D0',
      text: '#FFFFFF',
      mutedText: '#A3A3A3',
    },
    borderStyle: 'rounded',
    borderWidth: 4,
    orientation: 'landscape',
    logoUrl: CONVENA_LOGO_SVG,
    embedLogoInQr: true,
    badgeText: 'SERTIFIKAT KEHADIRAN RESMI',
    title: 'SERTIFIKAT PARTISIPASI',
    subtitle: 'Diberikan dengan bangga kepada:',
    description:
      'Atas partisipasi aktif sebagai {{peran}} dalam acara {{event}} yang diselenggarakan oleh Himpunan Mahasiswa Informatika (HMIF) Telkom University pada tanggal {{tanggal}}.',
    showStudentId: true,
    showGroupMembers: false,
    signatories: [
      {
        id: 'sig-1',
        name: 'Arya Pratama',
        title: 'Ketua Himpunan HMIF',
        idNumber: '1301220001',
      },
      {
        id: 'sig-2',
        name: 'Dr. Andi Wijaya, S.T., M.T.',
        title: 'Dekan Fakultas Informatika',
        idNumber: '197804122005011002',
      },
    ],
  });

  const techFestSpeakerTpl = await ensureCertificateTemplate({
    id: '88888888-8888-8888-8888-888888888802',
    eventId: techFest.id,
    name: 'Template Pembicara Telkom Tech Fest 2026',
    category: 'speaker',
    colors: {
      background: '#081021',
      surface: '#101D38',
      primary: '#38BDF8',
      accent: '#818CF8',
      text: '#F8FAFC',
      mutedText: '#94A3B8',
    },
    borderStyle: 'double',
    borderWidth: 5,
    orientation: 'landscape',
    logoUrl: CAMPUS_CREST_SVG,
    embedLogoInQr: true,
    badgeText: 'PENGHARGAAN NARASUMBER',
    title: 'SERTIFIKAT APRESIASI',
    subtitle: 'Dengan hormat diberikan kepada:',
    description:
      'Sebagai {{peran}} yang telah berbagi wawasan dan inspirasi dalam {{event}} di Auditorium Gedung Damar, Telkom University pada {{tanggal}}.',
    showStudentId: false,
    showGroupMembers: false,
    signatories: [
      {
        id: 'sig-spk-1',
        name: 'Dimas Saputra',
        title: 'Ketua Pelaksana',
        idNumber: '1301220003',
      },
      {
        id: 'sig-spk-2',
        name: 'Dr. Andi Wijaya, S.T., M.T.',
        title: 'Dekan Fakultas Informatika',
        idNumber: '197804122005011002',
      },
    ],
  });

  const hackathonWinnerTpl = await ensureCertificateTemplate({
    id: '88888888-8888-8888-8888-888888888803',
    eventId: hackathon.id,
    name: 'Template Juara Hackathon Nusantara 2026',
    category: 'winner',
    colors: {
      background: '#110F0A',
      surface: '#1C1810',
      primary: '#F59E0B',
      accent: '#FDE68A',
      text: '#FFFBEB',
      mutedText: '#D6C79C',
    },
    borderStyle: 'ornate',
    borderWidth: 6,
    orientation: 'landscape',
    logoUrl: TROPHY_CREST_SVG,
    embedLogoInQr: true,
    badgeText: 'SERTIFIKAT KOMPETISI NASIONAL',
    title: 'SERTIFIKAT JUARA',
    subtitle: 'Dengan bangga diberikan kepada:',
    description:
      'Telah berhasil meraih predikat {{peringkat}} pada kompetisi {{event}} kategori Smart Campus & Sustainable AI pada tanggal {{tanggal}}.',
    showStudentId: true,
    showGroupMembers: true,
    signatories: [
      {
        id: 'sig-win-1',
        name: 'Prof. Ir. Bambang Setiawan',
        title: 'Ketua Dewan Juri',
        idNumber: '197201151999031001',
      },
      {
        id: 'sig-win-2',
        name: 'Arya Pratama',
        title: 'Ketua Himpunan HMIF',
        idNumber: '1301220001',
      },
    ],
  });

  const aiSeminarTpl = await ensureCertificateTemplate({
    id: '88888888-8888-8888-8888-888888888804',
    eventId: aiSeminar.id,
    name: 'Template Seminar Nasional AI & Cloud',
    category: 'attendance',
    colors: {
      background: '#FAF7F0',
      surface: '#F0ECE1',
      primary: '#1E3A8A',
      accent: '#B45309',
      text: '#111827',
      mutedText: '#4B5563',
    },
    borderStyle: 'double',
    borderWidth: 4,
    orientation: 'landscape',
    logoUrl: CAMPUS_CREST_SVG,
    embedLogoInQr: true,
    badgeText: 'SERTIFIKAT SEMINAR NASIONAL',
    title: 'SERTIFIKAT PESERTA',
    subtitle: 'Diberikan kepada:',
    description:
      'Atas kehadirannya sebagai {{peran}} dalam {{event}} yang diselenggarakan oleh BEM Kema Telkom University pada tanggal {{tanggal}}.',
    showStudentId: true,
    showGroupMembers: false,
    signatories: [
      {
        id: 'sig-ai-1',
        name: 'Rina Kartika',
        title: 'Presiden Mahasiswa BEM',
        idNumber: '1301220002',
      },
    ],
  });

  const buildSnapshot = (tpl: {
    colors: unknown;
    borderStyle: string;
    borderWidth: number;
    orientation: string;
    logoUrl: string | null;
    embedLogoInQr: boolean;
    badgeText: string | null;
    title: string;
    subtitle: string;
    description: string;
    showStudentId: boolean;
    showGroupMembers: boolean;
    signatories: unknown;
  }) => ({
    colors: tpl.colors,
    borderStyle: tpl.borderStyle,
    borderWidth: tpl.borderWidth,
    orientation: tpl.orientation,
    logoUrl: tpl.logoUrl,
    embedLogoInQr: tpl.embedLogoInQr,
    badgeText: tpl.badgeText,
    title: tpl.title,
    subtitle: tpl.subtitle,
    description: tpl.description,
    showStudentId: tpl.showStudentId,
    showGroupMembers: tpl.showGroupMembers,
    signatories: tpl.signatories,
  });

  const makeSigs = (
    certNumber: string,
    slots: Array<{ name: string; title: string; idNumber?: string }>,
  ) =>
    slots.map((s, idx) => ({
      ...s,
      signatureQrValue: `/verify/${encodeURIComponent(certNumber)}?sig=${idx + 1}&signer=${encodeURIComponent(s.name)}&role=${encodeURIComponent(s.title)}`,
    }));

  // 11. Issued Certificates (including VerifyPage quick-fill sample codes!)
  const certificatesSeed = [
    {
      id: '99999999-9999-9999-9999-999999999901',
      eventId: techFest.id,
      templateId: techFestAttendanceTpl.id,
      certificateNumber: 'CNV-2026-ITB-8821',
      recipientName: budi.displayName,
      recipientEmail: budi.email,
      studentId: '13522045',
      company: 'Institut Teknologi Bandung',
      eventTitle: techFest.title,
      organizationName: hmif.org.name,
      issueDate: '15 Desember 2026',
      role: 'attendee',
      category: 'attendance',
      recipientType: 'participant',
      roleLabel: 'Peserta Umum',
      signatories: makeSigs('CNV-2026-ITB-8821', [
        { name: 'Arya Pratama', title: 'Ketua Himpunan HMIF', idNumber: '1301220001' },
        {
          name: 'Dr. Andi Wijaya, S.T., M.T.',
          title: 'Dekan Fakultas Informatika',
          idNumber: '197804122005011002',
        },
      ]),
      templateSnapshot: buildSnapshot(techFestAttendanceTpl),
    },
    {
      id: '99999999-9999-9999-9999-999999999902',
      eventId: aiSeminar.id,
      templateId: aiSeminarTpl.id,
      certificateNumber: 'CNV-2026-UI-1042',
      recipientName: siti.displayName,
      recipientEmail: siti.email,
      studentId: '2206081234',
      company: 'Universitas Indonesia',
      eventTitle: aiSeminar.title,
      organizationName: bem.org.name,
      issueDate: '10 November 2026',
      role: 'speaker',
      category: 'speaker',
      recipientType: 'participant',
      roleLabel: 'Pembicara Tamu',
      signatories: makeSigs('CNV-2026-UI-1042', [
        { name: 'Rina Kartika', title: 'Presiden Mahasiswa BEM', idNumber: '1301220002' },
      ]),
      templateSnapshot: buildSnapshot(aiSeminarTpl),
    },
    {
      id: '99999999-9999-9999-9999-999999999903',
      eventId: techFest.id,
      templateId: techFestAttendanceTpl.id,
      certificateNumber: 'CNV-2026-TELK-ATT-0001',
      recipientName: arya.displayName,
      recipientEmail: arya.email,
      studentId: '1301220001',
      company: DEFAULT_CAMPUS,
      eventTitle: techFest.title,
      organizationName: hmif.org.name,
      issueDate: '15 Desember 2026',
      role: 'committee',
      category: 'committee',
      recipientType: 'participant',
      roleLabel: 'Penanggung Jawab Acara',
      signatories: makeSigs('CNV-2026-TELK-ATT-0001', [
        { name: 'Arya Pratama', title: 'Ketua Himpunan HMIF', idNumber: '1301220001' },
        {
          name: 'Dr. Andi Wijaya, S.T., M.T.',
          title: 'Dekan Fakultas Informatika',
          idNumber: '197804122005011002',
        },
      ]),
      templateSnapshot: buildSnapshot(techFestAttendanceTpl),
    },
    {
      id: '99999999-9999-9999-9999-999999999904',
      eventId: techFest.id,
      templateId: techFestAttendanceTpl.id,
      certificateNumber: 'CNV-2026-TELK-ATT-0002',
      recipientName: rina.displayName,
      recipientEmail: rina.email,
      studentId: '1301220002',
      company: DEFAULT_CAMPUS,
      eventTitle: techFest.title,
      organizationName: hmif.org.name,
      issueDate: '15 Desember 2026',
      role: 'committee',
      category: 'committee',
      recipientType: 'participant',
      roleLabel: 'Bendahara Umum',
      signatories: makeSigs('CNV-2026-TELK-ATT-0002', [
        { name: 'Arya Pratama', title: 'Ketua Himpunan HMIF', idNumber: '1301220001' },
        {
          name: 'Dr. Andi Wijaya, S.T., M.T.',
          title: 'Dekan Fakultas Informatika',
          idNumber: '197804122005011002',
        },
      ]),
      templateSnapshot: buildSnapshot(techFestAttendanceTpl),
    },
    {
      id: '99999999-9999-9999-9999-999999999905',
      eventId: techFest.id,
      templateId: techFestSpeakerTpl.id,
      certificateNumber: 'CNV-2026-TELK-SPK-0003',
      recipientName: 'Hendra Wijaya',
      recipientEmail: 'hendra.wijaya@telkom.co.id',
      studentId: null,
      company: 'PT Telkom Indonesia (Persero) Tbk',
      eventTitle: techFest.title,
      organizationName: hmif.org.name,
      issueDate: '15 Desember 2026',
      role: 'speaker',
      category: 'speaker',
      recipientType: 'custom',
      roleLabel: 'Keynote Speaker',
      signatories: makeSigs('CNV-2026-TELK-SPK-0003', [
        { name: 'Dimas Saputra', title: 'Ketua Pelaksana', idNumber: '1301220003' },
        {
          name: 'Dr. Andi Wijaya, S.T., M.T.',
          title: 'Dekan Fakultas Informatika',
          idNumber: '197804122005011002',
        },
      ]),
      templateSnapshot: buildSnapshot(techFestSpeakerTpl),
    },
    {
      id: '99999999-9999-9999-9999-999999999906',
      eventId: hackathon.id,
      templateId: hackathonWinnerTpl.id,
      certificateNumber: 'CNV-2026-HACK-WIN-0001',
      recipientName: 'Tim Garuda AI',
      recipientEmail: nadia.email,
      studentId: '1301220004',
      company: DEFAULT_CAMPUS,
      eventTitle: hackathon.title,
      organizationName: hmif.org.name,
      issueDate: '21 Desember 2026',
      role: 'winner',
      category: 'winner',
      recipientType: 'group',
      groupName: 'Tim Garuda AI',
      groupMembers: ['Arya Pratama', 'Rina Kartika', 'Nadia Rahmawati'],
      rank: 'Juara 1',
      roleLabel: 'Pemenang Kategori Smart Campus',
      signatories: makeSigs('CNV-2026-HACK-WIN-0001', [
        {
          name: 'Prof. Ir. Bambang Setiawan',
          title: 'Ketua Dewan Juri',
          idNumber: '197201151999031001',
        },
        { name: 'Arya Pratama', title: 'Ketua Himpunan HMIF', idNumber: '1301220001' },
      ]),
      templateSnapshot: buildSnapshot(hackathonWinnerTpl),
    },
    {
      id: '99999999-9999-9999-9999-999999999907',
      eventId: hackathon.id,
      templateId: hackathonWinnerTpl.id,
      certificateNumber: 'CNV-2026-HACK-WIN-0002',
      recipientName: 'Tim Bandung Byte',
      recipientEmail: budi.email,
      studentId: '13522045',
      company: 'Institut Teknologi Bandung',
      eventTitle: hackathon.title,
      organizationName: hmif.org.name,
      issueDate: '21 Desember 2026',
      role: 'winner',
      category: 'winner',
      recipientType: 'group',
      groupName: 'Tim Bandung Byte',
      groupMembers: ['Budi Santoso', 'Reza Mahendra', 'Tari Lestari'],
      rank: 'Juara 2',
      roleLabel: 'Best Technical Implementation',
      signatories: makeSigs('CNV-2026-HACK-WIN-0002', [
        {
          name: 'Prof. Ir. Bambang Setiawan',
          title: 'Ketua Dewan Juri',
          idNumber: '197201151999031001',
        },
        { name: 'Arya Pratama', title: 'Ketua Himpunan HMIF', idNumber: '1301220001' },
      ]),
      templateSnapshot: buildSnapshot(hackathonWinnerTpl),
    },
    {
      id: '99999999-9999-9999-9999-999999999908',
      eventId: aiSeminar.id,
      templateId: aiSeminarTpl.id,
      certificateNumber: 'CNV-2026-SEMI-ATT-0001',
      recipientName: nadia.displayName,
      recipientEmail: nadia.email,
      studentId: '1301220004',
      company: DEFAULT_CAMPUS,
      eventTitle: aiSeminar.title,
      organizationName: bem.org.name,
      issueDate: '10 November 2026',
      role: 'attendee',
      category: 'attendance',
      recipientType: 'participant',
      roleLabel: 'Peserta Offline',
      signatories: makeSigs('CNV-2026-SEMI-ATT-0001', [
        { name: 'Rina Kartika', title: 'Presiden Mahasiswa BEM', idNumber: '1301220002' },
      ]),
      templateSnapshot: buildSnapshot(aiSeminarTpl),
    },
  ];

  for (const cert of certificatesSeed) {
    await ensureCertificate(cert);
  }

  if (existingDevUser) {
    await ensureCertificate({
      id: '99999999-9999-9999-9999-999999999909',
      eventId: techFest.id,
      templateId: techFestAttendanceTpl.id,
      certificateNumber: 'CNV-2026-TELK-COM-0009',
      recipientName: existingDevUser.displayName,
      recipientEmail: existingDevUser.email,
      studentId: '1301220099',
      company: DEFAULT_CAMPUS,
      eventTitle: techFest.title,
      organizationName: hmif.org.name,
      issueDate: '15 Desember 2026',
      role: 'committee',
      category: 'committee',
      recipientType: 'participant',
      roleLabel: 'Project Lead & Lead Developer',
      signatories: makeSigs('CNV-2026-TELK-COM-0009', [
        { name: 'Arya Pratama', title: 'Ketua Himpunan HMIF', idNumber: '1301220001' },
        {
          name: 'Dr. Andi Wijaya, S.T., M.T.',
          title: 'Dekan Fakultas Informatika',
          idNumber: '197804122005011002',
        },
      ]),
      templateSnapshot: buildSnapshot(techFestAttendanceTpl),
    });
  }

  console.log('Full seed completed!');
  console.log(`- Dummy accounts (password: password123): ${primaryTeam.map((x) => x.user.username).join(', ')}, budi, siti`);
  if (existingDevUser) {
    console.log(`- Connected existing dev user: ${existingDevUser.username}`);
  }
  console.log('- Organizations: 3 (HMIF, BEM Kema Tel-U, UKM CCI)');
  console.log('- Events: 5 (published, hybrid, workshop, completed, draft)');
  console.log('- Sponsor Packages: 4 | Sponsor Leads: 7');
  console.log('- Certificate Templates: 4 | Certificates: 8+ (incl. CNV-2026-ITB-8821 & CNV-2026-UI-1042)');

  await db.close();
}

main().catch(async (err) => {
  console.error('Seed failed:', err);
  await db.close();
  process.exit(1);
});
