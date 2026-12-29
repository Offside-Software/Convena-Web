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
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard, type JwtPayload } from '../auth/jwt-auth.guard.js';
import { OrganizationsService } from './organizations.service.js';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Get('permissions/catalog')
  getPermissionsCatalog() {
    return this.organizationsService.getPermissionsCatalog();
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(
    @CurrentUser() user: JwtPayload,
    @Body()
    dto: {
      name: string;
      slug?: string;
      company?: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
    },
  ) {
    return this.organizationsService.create(user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  listMine(@CurrentUser() user: JwtPayload) {
    return this.organizationsService.listMine(user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.organizationsService.findOne(id, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body()
    dto: {
      name?: string;
      company?: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
    },
  ) {
    return this.organizationsService.update(id, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.organizationsService.remove(id, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/roles')
  listRoles(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.organizationsService.listRoles(id, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/roles')
  createRole(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body()
    dto: {
      name: string;
      displayName: string;
      description?: string;
      permissions: string[];
    },
  ) {
    return this.organizationsService.createRole(id, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/roles/:roleId')
  updateRole(
    @Param('id') id: string,
    @Param('roleId') roleId: string,
    @CurrentUser() user: JwtPayload,
    @Body()
    dto: {
      displayName?: string;
      description?: string;
      permissions?: string[];
    },
  ) {
    return this.organizationsService.updateRole(id, roleId, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/roles/:roleId')
  deleteRole(
    @Param('id') id: string,
    @Param('roleId') roleId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.organizationsService.deleteRole(id, roleId, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/members')
  listMembers(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.organizationsService.listMembers(id, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/members')
  addMember(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: { identifier: string; roleId: string; customTitle?: string },
  ) {
    return this.organizationsService.addMember(id, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/members/:memberId')
  updateMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: { roleId: string; customTitle?: string },
  ) {
    return this.organizationsService.updateMember(id, memberId, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/members/:memberId')
  removeMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.organizationsService.removeMember(id, memberId, user.sub);
  }
}
