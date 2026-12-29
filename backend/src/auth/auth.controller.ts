import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthService, type LoginDto, type RegisterDto } from './auth.service.js';
import { CurrentUser } from './current-user.decorator.js';
import { JwtAuthGuard, type JwtPayload } from './jwt-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return this.authService.me(user.sub);
  }
}
