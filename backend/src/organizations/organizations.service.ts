import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';
import {
  DEFAULT_CAMPUS,
  DEFAULT_SYSTEM_ROLES,
  PERMISSIONS_CATALOG,
  generateSlug,
} from '../common/constants.js';
import { PrismaService } from '../prisma/prisma.service.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  getPermissionsCatalog() {
    const labels: Record<string, string> = {
      organization: 'Pengaturan Organisasi',
      events: 'Manajemen Event & Kepanitiaan',
      finances: 'Keuangan, RAB & Audit SPJ',
      sponsorship: 'Sponsorship & Mitra',
      certificates: 'Sertifikat Digital',
    };

    const grouped = new Map<
      string,
      Array<{
        key: string;
        category: string;
        displayName: string;
        description: string;
      }>
    >();

    for (const item of PERMISSIONS_CATALOG) {
      const list = grouped.get(item.category) ?? [];
      list.push(item);
      grouped.set(item.category, list);
    }

    return Array.from(grouped.entries()).map(([category, permissions]) => ({
      category,
      label: labels[category] ?? category,
      permissions,
    }));
  }

  private async resolveOrganization(idOrSlug: string) {
    const org = UUID_REGEX.test(idOrSlug)
      ? await this.prisma.orm.public.Organization.first({ id: idOrSlug })
      : await this.prisma.orm.public.Organization.first({ slug: idOrSlug });

    if (!org) {
      throw new NotFoundException({
        message: 'Organisasi tidak ditemukan',
        code: 'ORG_NOT_FOUND',
      });
    }
    return org;
  }

  private async getUserOrgContext(orgId: string, userId: string) {
    const membership = await this.prisma.orm.public.OrganizationMember.where({
      organizationId: orgId,
      userId,
    })
      .include('role')
      .first();

    if (!membership || membership.status !== 'active') {
      return null;
    }

    const permissions = Array.isArray(membership.role.permissions)
      ? (membership.role.permissions as string[])
      : [];

    return {
      membership,
      role: membership.role,
      permissions,
    };
  }

  private async requireOrgPermission(
    orgId: string,
    userId: string,
    permission: string,
  ) {
    const ctx = await this.getUserOrgContext(orgId, userId);
    if (!ctx || !ctx.permissions.includes(permission)) {
      throw new ForbiddenException({
        message: `Anda tidak memiliki izin (${permission}) di organisasi ini`,
        code: 'FORBIDDEN',
      });
    }
    return ctx;
  }

  async create(
    userId: string,
    dto: {
      name: string;
      slug?: string;
      company?: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
    },
  ) {
    const name = dto.name?.trim();
    if (!name) {
      throw new BadRequestException({
        message: 'Nama organisasi wajib diisi',
        code: 'MISSING_REQUIRED_FIELDS',
      });
    }

    const slug = dto.slug?.trim() || generateSlug(name);
    const company = dto.company?.trim() || DEFAULT_CAMPUS;

    return this.prisma.transaction(async (tx) => {
      const org = await tx.orm.public.Organization.create({
        name,
        slug,
        company,
        description: dto.description ?? null,
        logoUrl: dto.logoUrl ?? null,
        bannerUrl: dto.bannerUrl ?? null,
        createdBy: userId,
      });

      let ownerRoleId: string | null = null;
      for (const sysRole of DEFAULT_SYSTEM_ROLES) {
        const createdRole = await tx.orm.public.OrganizationRole.create({
          organizationId: org.id,
          name: sysRole.name,
          displayName: sysRole.displayName,
          description: sysRole.description,
          isSystem: true,
          permissions: sysRole.permissions,
        });
        if (sysRole.name === 'owner') {
          ownerRoleId = createdRole.id;
        }
      }

      if (ownerRoleId) {
        await tx.orm.public.OrganizationMember.create({
          organizationId: org.id,
          userId,
          roleId: ownerRoleId,
          status: 'active',
        });
      }

      return {
        ...org,
        memberCount: 1,
        eventCount: 0,
        myRole: 'owner',
        myRoleDisplay: 'Owner',
        myPermissions:
          DEFAULT_SYSTEM_ROLES.find((r) => r.name === 'owner')?.permissions ??
          [],
      };
    });
  }

  async listMine(userId: string) {
    const memberships = await this.prisma.orm.public.OrganizationMember.where({
      userId,
      status: 'active',
    })
      .include('organization', (org) =>
        org
          .include('members', (m) => m.count())
          .include('events', (e) => e.count()),
      )
      .include('role')
      .all();

    return memberships.map((m) => ({
      ...m.organization,
      memberCount: m.organization?.members ?? 0,
      eventCount: m.organization?.events ?? 0,
      myRole: m.role.name,
      myRoleDisplay: m.role.displayName,
      myPermissions: Array.isArray(m.role.permissions)
        ? (m.role.permissions as string[])
        : [],
    }));
  }

  async findOne(idOrSlug: string, userId: string) {
    const org = await this.resolveOrganization(idOrSlug);
    const enriched = await this.prisma.orm.public.Organization.where({
      id: org.id,
    })
      .include('members', (m) => m.count())
      .include('events', (e) => e.count())
      .first();

    const ctx = await this.getUserOrgContext(org.id, userId);

    return {
      ...enriched,
      memberCount: enriched?.members ?? 0,
      eventCount: enriched?.events ?? 0,
      myRole: ctx?.role.name ?? null,
      myRoleDisplay: ctx?.role.displayName ?? null,
      myPermissions: ctx?.permissions ?? [],
    };
  }

  async update(
    idOrSlug: string,
    userId: string,
    dto: {
      name?: string;
      company?: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
    },
  ) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:edit');

    const updated = await this.prisma.orm.public.Organization.where({
      id: org.id,
    }).update({
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.company !== undefined
        ? { company: dto.company.trim() || DEFAULT_CAMPUS }
        : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.logoUrl !== undefined ? { logoUrl: dto.logoUrl } : {}),
      ...(dto.bannerUrl !== undefined ? { bannerUrl: dto.bannerUrl } : {}),
    });

    return updated;
  }

  async remove(idOrSlug: string, userId: string) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:delete');

    await this.prisma.orm.public.Organization.where({ id: org.id }).delete();
    return { message: 'Organisasi berhasil dihapus' };
  }

  async listRoles(idOrSlug: string, userId: string) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:view');

    const roles = await this.prisma.orm.public.OrganizationRole.where({
      organizationId: org.id,
    })
      .include('members', (m) => m.count())
      .orderBy((r) => r.createdAt.asc())
      .all();

    return roles.map((r) => ({
      ...r,
      memberCount: r.members,
    }));
  }

  async createRole(
    idOrSlug: string,
    userId: string,
    dto: {
      name: string;
      displayName: string;
      description?: string;
      permissions: string[];
    },
  ) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:manage_roles');

    const name = dto.name?.trim().toLowerCase().replace(/\s+/g, '_');
    if (!name || !dto.displayName?.trim()) {
      throw new BadRequestException({
        message: 'Nama role dan display name wajib diisi',
        code: 'MISSING_REQUIRED_FIELDS',
      });
    }

    const existing = await this.prisma.orm.public.OrganizationRole.first({
      organizationId: org.id,
      name,
    });
    if (existing) {
      throw new ConflictException({
        message: 'Role dengan nama tersebut sudah ada',
        code: 'ROLE_ALREADY_EXISTS',
      });
    }

    const role = await this.prisma.orm.public.OrganizationRole.create({
      organizationId: org.id,
      name,
      displayName: dto.displayName.trim(),
      description: dto.description ?? null,
      isSystem: false,
      permissions: dto.permissions ?? [],
    });

    return { ...role, memberCount: 0 };
  }

  async updateRole(
    idOrSlug: string,
    roleId: string,
    userId: string,
    dto: {
      displayName?: string;
      description?: string;
      permissions?: string[];
    },
  ) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:manage_roles');

    const role = await this.prisma.orm.public.OrganizationRole.first({
      id: roleId,
      organizationId: org.id,
    });
    if (!role) {
      throw new NotFoundException({
        message: 'Role tidak ditemukan',
        code: 'ROLE_NOT_FOUND',
      });
    }

    return this.prisma.orm.public.OrganizationRole.where({
      id: roleId,
    }).update({
      ...(dto.displayName !== undefined
        ? { displayName: dto.displayName.trim() }
        : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.permissions !== undefined ? { permissions: dto.permissions } : {}),
    });
  }

  async deleteRole(idOrSlug: string, roleId: string, userId: string) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:manage_roles');

    const role = await this.prisma.orm.public.OrganizationRole.where({
      id: roleId,
      organizationId: org.id,
    })
      .include('members', (m) => m.count())
      .first();

    if (!role) {
      throw new NotFoundException({
        message: 'Role tidak ditemukan',
        code: 'ROLE_NOT_FOUND',
      });
    }

    if (role.isSystem) {
      throw new BadRequestException({
        message: 'Role sistem bawaan tidak dapat dihapus',
        code: 'CANNOT_DELETE_SYSTEM_ROLE',
      });
    }

    if (role.members > 0) {
      throw new ConflictException({
        message: 'Role masih digunakan oleh anggota organisasi',
        code: 'ROLE_IN_USE',
      });
    }

    await this.prisma.orm.public.OrganizationRole.where({
      id: roleId,
    }).delete();

    return { message: 'Role berhasil dihapus' };
  }

  async listMembers(idOrSlug: string, userId: string) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:view');

    const members = await this.prisma.orm.public.OrganizationMember.where({
      organizationId: org.id,
    })
      .include('user')
      .include('role')
      .orderBy((m) => m.joinedAt.asc())
      .all();

    return members.map((m) => ({
      id: m.id,
      organizationId: m.organizationId,
      userId: m.userId,
      displayName: m.user.displayName,
      username: m.user.username,
      email: m.user.email,
      company: m.user.company ?? DEFAULT_CAMPUS,
      roleId: m.roleId,
      roleName: m.role.name,
      roleDisplayName: m.role.displayName,
      customTitle: m.customTitle,
      status: m.status,
      joinedAt: m.joinedAt,
      updatedAt: m.updatedAt,
    }));
  }

  async addMember(
    idOrSlug: string,
    userId: string,
    dto: { identifier: string; roleId: string; customTitle?: string },
  ) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:manage_members');

    const identifier = dto.identifier?.trim().toLowerCase();
    if (!identifier || !dto.roleId) {
      throw new BadRequestException({
        message: 'Email/username dan role wajib diisi',
        code: 'MISSING_REQUIRED_FIELDS',
      });
    }

    const targetUser = await this.prisma.orm.public.User.where((u) =>
      or(u.email.eq(identifier), u.username.eq(identifier)),
    ).first();

    if (!targetUser) {
      throw new NotFoundException({
        message: 'Pengguna tidak ditemukan',
        code: 'USER_NOT_FOUND',
      });
    }

    const role = await this.prisma.orm.public.OrganizationRole.first({
      id: dto.roleId,
      organizationId: org.id,
    });
    if (!role) {
      throw new NotFoundException({
        message: 'Role tidak ditemukan di organisasi ini',
        code: 'ROLE_NOT_FOUND',
      });
    }

    const existing = await this.prisma.orm.public.OrganizationMember.first({
      organizationId: org.id,
      userId: targetUser.id,
    });
    if (existing) {
      throw new ConflictException({
        message: 'Pengguna sudah menjadi anggota organisasi',
        code: 'MEMBER_ALREADY_EXISTS',
      });
    }

    const created = await this.prisma.orm.public.OrganizationMember.create({
      organizationId: org.id,
      userId: targetUser.id,
      roleId: role.id,
      customTitle: dto.customTitle ?? null,
      status: 'active',
    });

    return {
      id: created.id,
      organizationId: created.organizationId,
      userId: created.userId,
      displayName: targetUser.displayName,
      username: targetUser.username,
      email: targetUser.email,
      company: targetUser.company ?? DEFAULT_CAMPUS,
      roleId: role.id,
      roleName: role.name,
      roleDisplayName: role.displayName,
      customTitle: created.customTitle,
      status: created.status,
      joinedAt: created.joinedAt,
      updatedAt: created.updatedAt,
    };
  }

  async updateMember(
    idOrSlug: string,
    memberId: string,
    userId: string,
    dto: { roleId: string; customTitle?: string },
  ) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:manage_members');

    const member = await this.prisma.orm.public.OrganizationMember.where((m) =>
      or(m.id.eq(memberId), m.userId.eq(memberId)),
    )
      .where({ organizationId: org.id })
      .first();

    if (!member) {
      throw new NotFoundException({
        message: 'Anggota tidak ditemukan',
        code: 'MEMBER_NOT_FOUND',
      });
    }

    const role = await this.prisma.orm.public.OrganizationRole.first({
      id: dto.roleId,
      organizationId: org.id,
    });
    if (!role) {
      throw new NotFoundException({
        message: 'Role tidak ditemukan',
        code: 'ROLE_NOT_FOUND',
      });
    }

    return this.prisma.orm.public.OrganizationMember.where({
      id: member.id,
    }).update({
      roleId: role.id,
      ...(dto.customTitle !== undefined ? { customTitle: dto.customTitle } : {}),
    });
  }

  async removeMember(idOrSlug: string, memberId: string, userId: string) {
    const org = await this.resolveOrganization(idOrSlug);
    await this.requireOrgPermission(org.id, userId, 'org:manage_members');

    const member = await this.prisma.orm.public.OrganizationMember.where((m) =>
      or(m.id.eq(memberId), m.userId.eq(memberId)),
    )
      .where({ organizationId: org.id })
      .first();

    if (!member) {
      throw new NotFoundException({
        message: 'Anggota tidak ditemukan',
        code: 'MEMBER_NOT_FOUND',
      });
    }

    await this.prisma.orm.public.OrganizationMember.where({
      id: member.id,
    }).delete();

    return { message: 'Anggota berhasil dihapus dari organisasi' };
  }
}
