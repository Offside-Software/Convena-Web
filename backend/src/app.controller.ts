import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  root() {
    return { Message: 'Convena NestJS API is running!' };
  }
}
