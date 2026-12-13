import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator.js';
import { OrganizationsService } from './organizations.service.js';
import {
  AddOrgMemberDto,
  CreateOrganizationDto,
  CreateRoleDto,
  UpdateOrganizationDto,
  UpdateOrgMemberDto,
  UpdateRoleDto,
} from './dto/organization.dto.js';

@ApiTags('Organizations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly orgService: OrganizationsService) {}

  @Get()
  @ApiOperation({ summary: 'List organizations' })
  getOrganizations() {
    return this.orgService.getOrganizations();
  }

  @Get('permissions/catalog')
  @ApiOperation({ summary: 'Get RBAC permissions catalog' })
  getPermissionsCatalog() {
    return this.orgService.getPermissionsCatalog();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get organization by ID' })
  getOrganizationById(@Param('id') id: string) {
    return this.orgService.getOrganizationById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new organization' })
  createOrganization(@CurrentUser() user: AuthUser, @Body() dto: CreateOrganizationDto) {
    return this.orgService.createOrganization(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an organization' })
  updateOrganization(@Param('id') id: string, @Body() dto: UpdateOrganizationDto) {
    return this.orgService.updateOrganization(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an organization' })
  deleteOrganization(@Param('id') id: string) {
    return this.orgService.deleteOrganization(id);
  }

  @Get(':orgId/roles')
  @ApiOperation({ summary: 'List roles in an organization' })
  getRoles(@Param('orgId') orgId: string) {
    return this.orgService.getRoles(orgId);
  }

  @Post(':orgId/roles')
  @ApiOperation({ summary: 'Create an RBAC role' })
  createRole(@Param('orgId') orgId: string, @Body() dto: CreateRoleDto) {
    return this.orgService.createRole(orgId, dto);
  }

  @Patch(':orgId/roles/:roleId')
  @ApiOperation({ summary: 'Update an RBAC role' })
  updateRole(
    @Param('orgId') orgId: string,
    @Param('roleId') roleId: string,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.orgService.updateRole(orgId, roleId, dto);
  }

  @Delete(':orgId/roles/:roleId')
  @ApiOperation({ summary: 'Delete an RBAC role' })
  deleteRole(@Param('orgId') orgId: string, @Param('roleId') roleId: string) {
    return this.orgService.deleteRole(orgId, roleId);
  }

  @Get(':orgId/members')
  @ApiOperation({ summary: 'List members in an organization' })
  getMembers(@Param('orgId') orgId: string) {
    return this.orgService.getMembers(orgId);
  }

  @Post(':orgId/members')
  @ApiOperation({ summary: 'Add member to an organization' })
  addMember(@Param('orgId') orgId: string, @Body() dto: AddOrgMemberDto) {
    return this.orgService.addMember(orgId, dto);
  }

  @Patch(':orgId/members/:memberId')
  @ApiOperation({ summary: 'Update organization member' })
  updateMember(
    @Param('orgId') orgId: string,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateOrgMemberDto,
  ) {
    return this.orgService.updateMember(orgId, memberId, dto);
  }

  @Delete(':orgId/members/:memberId')
  @ApiOperation({ summary: 'Remove member from an organization' })
  removeMember(@Param('orgId') orgId: string, @Param('memberId') memberId: string) {
    return this.orgService.removeMember(orgId, memberId);
  }
}
