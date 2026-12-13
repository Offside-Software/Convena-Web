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
import { TasksService } from './tasks.service.js';
import { CreateTaskDto, UpdateTaskDto } from './dto/task.dto.js';

@ApiTags('Committee Tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('events/:eventId/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @ApiOperation({ summary: 'List committee tasks for an event' })
  getTasks(@Param('eventId') eventId: string) {
    return this.tasksService.getTasks(eventId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a committee task for an event' })
  createTask(@Param('eventId') eventId: string, @Body() dto: CreateTaskDto) {
    return this.tasksService.createTask(eventId, dto);
  }

  @Patch(':taskId')
  @ApiOperation({ summary: 'Update a committee task status or details' })
  updateTask(
    @Param('eventId') eventId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.updateTask(eventId, taskId, dto);
  }

  @Delete(':taskId')
  @ApiOperation({ summary: 'Delete a committee task' })
  deleteTask(@Param('eventId') eventId: string, @Param('taskId') taskId: string) {
    return this.tasksService.deleteTask(eventId, taskId);
  }
}
