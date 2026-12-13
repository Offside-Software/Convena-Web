import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller()
export class AppController {
  @Get()
  @ApiOperation({ summary: 'API root status' })
  getRoot() {
    return { name: 'Convena API', status: 'ok', docs: '/docs' };
  }

  @Get('health')
  @ApiOperation({ summary: 'Health check endpoint' })
  getHealth() {
    return {
      status: 'ok',
      service: 'convena-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
