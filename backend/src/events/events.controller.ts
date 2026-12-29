import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard, type JwtPayload } from '../auth/jwt-auth.guard.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: Parameters<EventsService['create']>[1],
  ) {
    return this.eventsService.create(user.sub, dto);
  }

  @Get()
  listPublic(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('company') company?: string,
  ) {
    return this.eventsService.listPublic({ category, search, company });
  }

  @UseGuards(JwtAuthGuard)
  @Get('my-events')
  listMyEvents(@CurrentUser() user: JwtPayload) {
    return this.eventsService.listMyEvents(user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get('my-registrations')
  listMyRegistrations(@CurrentUser() user: JwtPayload) {
    return this.eventsService.listMyRegistrations(user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('attend')
  attendByQr(
    @CurrentUser() user: JwtPayload,
    @Body() dto: { qrCode: string; eventId?: string; registrationId?: string },
  ) {
    return this.eventsService.attendByQr(user.sub, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: Record<string, unknown>,
  ) {
    return this.eventsService.update(id, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/members')
  listMembers(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.eventsService.listMembers(id, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/members')
  addMember(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body()
    dto: {
      identifier?: string;
      email?: string;
      role?: string;
      customTitle?: string;
      division?: string;
    },
  ) {
    return this.eventsService.addMember(id, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/members/:userId')
  updateMember(
    @Param('id') id: string,
    @Param('userId') targetUserId: string,
    @CurrentUser() user: JwtPayload,
    @Body()
    dto: { role?: string; customTitle?: string; division?: string; status?: string },
  ) {
    return this.eventsService.updateMember(id, targetUserId, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/members/:userId')
  removeMember(
    @Param('id') id: string,
    @Param('userId') targetUserId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.eventsService.removeMember(id, targetUserId, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/tasks')
  listTasks(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.eventsService.listTasks(id, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/tasks')
  createTask(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: Parameters<EventsService['createTask']>[2],
  ) {
    return this.eventsService.createTask(id, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/tasks/:taskId')
  updateTask(
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: Parameters<EventsService['updateTask']>[3],
  ) {
    return this.eventsService.updateTask(id, taskId, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/tasks/:taskId')
  deleteTask(
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.eventsService.deleteTask(id, taskId, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/register')
  registerForEvent(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: Parameters<EventsService['registerForEvent']>[2],
  ) {
    return this.eventsService.registerForEvent(id, user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/my-registration')
  getMyRegistration(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.eventsService.getMyRegistration(id, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/registrations')
  listRegistrations(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.eventsService.listRegistrations(id, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/registrations/:regId/check-in')
  checkInRegistration(
    @Param('id') id: string,
    @Param('regId') regId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.eventsService.checkInRegistration(id, regId, user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/attendance-qr')
  generateAttendanceQr(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.eventsService.generateAttendanceQr(id, user.sub);
  }

  @Sse(':id/attendance-stream')
  attendanceStream(@Param('id') id: string) {
    return this.eventsService.getAttendanceStream(id);
  }
}
