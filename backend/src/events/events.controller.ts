import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator.js';
import { EventsService } from './events.service.js';
import {
  AttendEventDto,
  CreateEventDto,
  InviteEventMemberDto,
  RegisterTicketDto,
  UpdateEventDto,
  UpdateEventMemberDto,
} from './dto/event.dto.js';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @ApiOperation({ summary: 'List public events with optional filters' })
  findAll(
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('company') company?: string,
    @Query('city') city?: string,
  ) {
    return this.eventsService.findAll({ category, status, search, company, city });
  }

  @Get('my-events')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List events managed by or assigned to the current user' })
  findMyEvents(@CurrentUser() user: AuthUser) {
    return this.eventsService.findMyEvents(user.id);
  }

  @Get('my-registrations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List ticket registrations for the current user' })
  getMyRegistrations(@CurrentUser() user: AuthUser) {
    return this.eventsService.getMyRegistrations(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get event details by ID or slug' })
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new event' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateEventDto) {
    return this.eventsService.create(user.id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an event' })
  update(@Param('id') id: string, @Body() dto: UpdateEventDto) {
    return this.eventsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete an event' })
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }

  @Get(':eventId/members')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List committee members of an event' })
  getMembers(@Param('eventId') eventId: string) {
    return this.eventsService.getMembers(eventId);
  }

  @Post(':eventId/members')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Invite a member to an event' })
  addMember(@Param('eventId') eventId: string, @Body() dto: InviteEventMemberDto) {
    return this.eventsService.addMember(eventId, dto);
  }

  @Patch(':eventId/members/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update event member role' })
  updateMember(
    @Param('eventId') eventId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateEventMemberDto,
  ) {
    return this.eventsService.updateMember(eventId, userId, dto);
  }

  @Delete(':eventId/members/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a member from an event' })
  removeMember(@Param('eventId') eventId: string, @Param('userId') userId: string) {
    return this.eventsService.removeMember(eventId, userId);
  }

  @Post(':eventId/register')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register for an event ticket' })
  registerTicket(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: RegisterTicketDto,
  ) {
    return this.eventsService.registerTicket(eventId, user.id, dto);
  }

  @Get(':eventId/my-registration')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user registration for an event' })
  getMyRegistration(@Param('eventId') eventId: string, @CurrentUser() user: AuthUser) {
    return this.eventsService.getMyRegistration(eventId, user.id);
  }

  @Get(':eventId/registrations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all attendee registrations for an event' })
  getEventRegistrations(@Param('eventId') eventId: string) {
    return this.eventsService.getEventRegistrations(eventId);
  }

  @Post(':eventId/attendance-qr')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate or retrieve attendance QR payload for an event' })
  generateAttendanceQr(@Param('eventId') eventId: string) {
    return this.eventsService.generateAttendanceQr(eventId);
  }

  @Post('attend')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check in attendee via QR payload or ticket code' })
  attendEvent(@CurrentUser() user: AuthUser, @Body() dto: AttendEventDto) {
    return this.eventsService.attendEvent(user.id, dto);
  }
}
