import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AddOrgMemberDto,
  CreateOrganizationDto,
  CreateRoleDto,
  UpdateOrganizationDto,
  UpdateOrgMemberDto,
  UpdateRoleDto,
} from './dto/organization.dto.js';

const PERMISSIONS_CATALOG = [
  {
    category: 'Event Management',
    permissions: [
      { key: 'events.read', label: 'Lihat Event' },
      { key: 'events.write', label: 'Buat & Edit Event' },
      { key: 'events.delete', label: 'Hapus Event' },
    ],
  },
  {
    category: 'Finance & SPJ',
    permissions: [
      { key: 'finance.read', label: 'Lihat RAB & SPJ' },
      { key: 'finance.write', label: 'Catat Pengeluaran & Ubah Pagu' },
      { key: 'finance.verify', label: 'Verifikasi / Audit SPJ' },
    ],
  },
  {
    category: 'Organization & RBAC',
    permissions: [
      { key: 'org.members', label: 'Kelola Anggota' },
      { key: 'org.roles', label: 'Kelola Role & Hak Akses' },
    ],
  },
];

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  getPermissionsCatalog() {
    return PERMISSIONS_CATALOG;
  }

  async getOrganizations() {
    return this.prisma.organization.findMany({
      include: { _count: { select: { members: true, events: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOrganizationById(id: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: { roles: true },
    });
    if (!org) throw new NotFoundException(`Organisasi ${id} tidak ditemukan.`);
    return org;
  }

  async createOrganization(ownerId: string, dto: CreateOrganizationDto) {
    const slug = `${dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const org = await this.prisma.organization.create({
      data: {
        name: dto.name,
        slug,
        type: dto.type || 'himpunan',
        university: dto.university,
        description: dto.description ?? '',
        logoUrl: dto.logoUrl ?? null,
        ownerId,
      },
    });

    const ownerRole = await this.prisma.orgRole.create({
      data: {
        organizationId: org.id,
        name: 'Owner',
        description: 'Akses penuh organisasi',
        permissions: [
          'events.read',
          'events.write',
          'events.delete',
          'finance.read',
          'finance.write',
          'finance.verify',
          'org.members',
          'org.roles',
        ],
        isSystem: true,
      },
    });

    await this.prisma.orgMember.create({
      data: {
        organizationId: org.id,
        userId: ownerId,
        roleId: ownerRole.id,
        division: 'Inti',
        customTitle: 'Ketua Umum',
      },
    });

    return org;
  }

  async updateOrganization(id: string, dto: UpdateOrganizationDto) {
    await this.getOrganizationById(id);
    return this.prisma.organization.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.type !== undefined && { type: dto.type }),
        ...(dto.university !== undefined && { university: dto.university }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
    });
  }

  async deleteOrganization(id: string) {
    await this.getOrganizationById(id);
    await this.prisma.organization.delete({ where: { id } });
    return { success: true };
  }

  async getRoles(orgId: string) {
    return this.prisma.orgRole.findMany({ where: { organizationId: orgId } });
  }

  async createRole(orgId: string, dto: CreateRoleDto) {
    return this.prisma.orgRole.create({
      data: {
        organizationId: orgId,
        name: dto.name,
        description: dto.description ?? '',
        permissions: dto.permissions,
      },
    });
  }

  async updateRole(orgId: string, roleId: string, dto: UpdateRoleDto) {
    const role = await this.prisma.orgRole.findFirst({
      where: { id: roleId, organizationId: orgId },
    });
    if (!role) throw new NotFoundException('Role tidak ditemukan.');
    return this.prisma.orgRole.update({
      where: { id: roleId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.permissions !== undefined && { permissions: dto.permissions }),
      },
    });
  }

  async deleteRole(orgId: string, roleId: string) {
    const role = await this.prisma.orgRole.findFirst({
      where: { id: roleId, organizationId: orgId },
    });
    if (!role) throw new NotFoundException('Role tidak ditemukan.');
    await this.prisma.orgRole.delete({ where: { id: roleId } });
    return { success: true };
  }

  async getMembers(orgId: string) {
    const members = await this.prisma.orgMember.findMany({
      where: { organizationId: orgId },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        role: true,
      },
    });
    return members.map((m) => ({
      id: m.id,
      userId: m.userId,
      name: m.user.name,
      email: m.user.email,
      avatarUrl: m.user.avatarUrl,
      roleId: m.roleId,
      roleName: m.role.name,
      division: m.division,
      customTitle: m.customTitle,
      joinedAt: m.joinedAt,
    }));
  }

  async addMember(orgId: string, dto: AddOrgMemberDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new NotFoundException(`User ${dto.email} tidak ditemukan.`);
    await this.prisma.orgMember.upsert({
      where: { organizationId_userId: { organizationId: orgId, userId: user.id } },
      update: {
        roleId: dto.roleId,
        division: dto.division ?? null,
        customTitle: dto.customTitle ?? null,
      },
      create: {
        organizationId: orgId,
        userId: user.id,
        roleId: dto.roleId,
        division: dto.division ?? null,
        customTitle: dto.customTitle ?? null,
      },
    });
    return { success: true, message: 'Anggota berhasil ditambahkan.' };
  }

  async updateMember(orgId: string, memberId: string, dto: UpdateOrgMemberDto) {
    const member = await this.prisma.orgMember.findFirst({
      where: { id: memberId, organizationId: orgId },
    });
    if (!member) throw new NotFoundException('Anggota tidak ditemukan.');
    await this.prisma.orgMember.update({
      where: { id: memberId },
      data: {
        ...(dto.roleId !== undefined && { roleId: dto.roleId }),
        ...(dto.division !== undefined && { division: dto.division }),
        ...(dto.customTitle !== undefined && { customTitle: dto.customTitle }),
      },
    });
    return { success: true, message: 'Data anggota diperbarui.' };
  }

  async removeMember(orgId: string, memberId: string) {
    const member = await this.prisma.orgMember.findFirst({
      where: { id: memberId, organizationId: orgId },
    });
    if (!member) throw new NotFoundException('Anggota tidak ditemukan.');
    await this.prisma.orgMember.delete({ where: { id: memberId } });
    return { success: true, message: 'Anggota berhasil dihapus.' };
  }
}
