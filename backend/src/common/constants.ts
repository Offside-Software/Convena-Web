export const DEFAULT_CAMPUS = 'Telkom University';

export const DEFAULT_SYSTEM_ROLES: Array<{
  name: string;
  displayName: string;
  description: string;
  permissions: string[];
}> = [
  {
    name: 'owner',
    displayName: 'Owner',
    description: 'Pemilik organisasi dengan hak akses penuh tanpa batasan.',
    permissions: [
      'org:view',
      'org:edit',
      'org:delete',
      'org:manage_members',
      'org:manage_roles',
      'event:create',
      'event:edit',
      'event:delete',
      'event:manage_team',
      'finance:view',
      'finance:manage_budget',
      'finance:submit_expense',
      'finance:audit_spj',
      'sponsor:view',
      'sponsor:manage',
      'cert:issue',
      'cert:verify',
    ],
  },
  {
    name: 'admin',
    displayName: 'Admin',
    description:
      'Administrator organisasi untuk mengelola seluruh aspek tim, event, keuangan, dan sponsorship (kecuali menghapus organisasi).',
    permissions: [
      'org:view',
      'org:edit',
      'org:manage_members',
      'org:manage_roles',
      'event:create',
      'event:edit',
      'event:delete',
      'event:manage_team',
      'finance:view',
      'finance:manage_budget',
      'finance:submit_expense',
      'finance:audit_spj',
      'sponsor:view',
      'sponsor:manage',
      'cert:issue',
      'cert:verify',
    ],
  },
  {
    name: 'treasurer',
    displayName: 'Bendahara',
    description:
      'Mengelola anggaran RAB, verifikasi audit kuitansi SPJ, dan pencatatan kas organisasi.',
    permissions: [
      'org:view',
      'event:manage_team',
      'finance:view',
      'finance:manage_budget',
      'finance:submit_expense',
      'finance:audit_spj',
      'sponsor:view',
    ],
  },
  {
    name: 'event_manager',
    displayName: 'Koordinator Acara',
    description:
      'Membuat dan mengelola event, susunan kepanitiaan, tiket, serta memantau pengeluaran acara.',
    permissions: [
      'org:view',
      'event:create',
      'event:edit',
      'event:manage_team',
      'finance:view',
      'finance:submit_expense',
      'sponsor:view',
      'sponsor:manage',
      'cert:issue',
    ],
  },
  {
    name: 'member',
    displayName: 'Anggota',
    description:
      'Anggota organisasi standar dengan akses melihat agenda, mengajukan reimbursement, dan memvalidasi sertifikat.',
    permissions: [
      'org:view',
      'finance:view',
      'finance:submit_expense',
      'sponsor:view',
      'cert:verify',
    ],
  },
];

export const PERMISSIONS_CATALOG: Array<{
  key: string;
  category: string;
  displayName: string;
  description: string;
}> = [
  { key: 'org:view', category: 'organization', displayName: 'Lihat Organisasi', description: 'Melihat profil, analitik, dan ringkasan organisasi' },
  { key: 'org:edit', category: 'organization', displayName: 'Edit Organisasi', description: 'Mengubah profil, identitas, dan pengaturan organisasi' },
  { key: 'org:delete', category: 'organization', displayName: 'Hapus Organisasi', description: 'Menghapus organisasi dan seluruh entitas di dalamnya' },
  { key: 'org:manage_members', category: 'organization', displayName: 'Kelola Anggota', description: 'Menambah, mengubah role, dan mengeluarkan anggota' },
  { key: 'org:manage_roles', category: 'organization', displayName: 'Kelola Role & Matriks', description: 'Membuat role baru dan mengatur matriks hak akses' },
  { key: 'event:create', category: 'events', displayName: 'Buat Event', description: 'Membuat event baru di bawah organisasi' },
  { key: 'event:edit', category: 'events', displayName: 'Edit Event', description: 'Mengubah pengaturan, jadwal, dan alokasi tiket event' },
  { key: 'event:delete', category: 'events', displayName: 'Hapus Event', description: 'Menghapus event dari sistem' },
  { key: 'event:manage_team', category: 'events', displayName: 'Kelola Tim Event', description: 'Mengatur susunan panitia per-event' },
  { key: 'finance:view', category: 'finances', displayName: 'Lihat Anggaran & SPJ', description: 'Melihat ringkasan RAB dan realisasi kas' },
  { key: 'finance:manage_budget', category: 'finances', displayName: 'Ubah Pagu RAB', description: 'Mengubah alokasi nominal kategori RAB' },
  { key: 'finance:submit_expense', category: 'finances', displayName: 'Ajukan SPJ Kuitansi', description: 'Mengajukan klaim pengeluaran dan upload kuitansi' },
  { key: 'finance:audit_spj', category: 'finances', displayName: 'Audit & Verifikasi SPJ', description: 'Memverifikasi atau menolak pengajuan SPJ kuitansi' },
  { key: 'sponsor:view', category: 'sponsorship', displayName: 'Lihat Sponsor', description: 'Melihat proposal dan pipeline sponsorship' },
  { key: 'sponsor:manage', category: 'sponsorship', displayName: 'Kelola Sponsor', description: 'Mengubah status negosiasi dan paket sponsor' },
  { key: 'cert:issue', category: 'certificates', displayName: 'Terbitkan Sertifikat', description: 'Menerbitkan e-sertifikat digital peserta & panitia' },
  { key: 'cert:verify', category: 'certificates', displayName: 'Verifikasi Sertifikat', description: 'Memverifikasi keabsahan kode sertifikat' },
];

export const DEFAULT_BUDGET_CATEGORIES: Array<{
  category: string;
  label: string;
}> = [
  { category: 'venue', label: 'Sewa Gedung & Aula' },
  { category: 'catering', label: 'Konsumsi Peserta & Panitia' },
  { category: 'equipment', label: 'Sound, Lighting & Stage' },
  { category: 'marketing', label: 'Publikasi & Cetak Spanduk' },
  { category: 'speaker_honor', label: 'Honorarium Pembicara & Juri' },
  { category: 'logistics', label: 'Merchandise & Swag Kit' },
  { category: 'other', label: 'Biaya Lain-lain & Tak Terduga' },
];

export function generateSlug(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = crypto.randomUUID().slice(0, 6);
  return clean ? `${clean}-${suffix}` : suffix;
}
