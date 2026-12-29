import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { or } from '@prisma/orm-postgres/orm-client';
import * as argon2 from 'argon2';
import { DEFAULT_CAMPUS } from '../common/constants.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface RegisterDto {
  name?: string;
  displayName?: string;
  display_name?: string;
  username: string;
  email: string;
  password: string;
  role?: string;
  company?: string;
}

export interface LoginDto {
  identifier: string;
  password: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private sanitizeUser(user: {
    id: string;
    displayName: string;
    username: string;
    email: string;
    role: string;
    company: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: user.id,
      displayName: user.displayName,
      name: user.displayName,
      username: user.username,
      email: user.email,
      role: user.role,
      company: user.company ?? DEFAULT_CAMPUS,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async register(dto: RegisterDto) {
    const username = dto.username?.trim().toLowerCase() ?? '';
    const email = dto.email?.trim().toLowerCase() ?? '';
    const password = dto.password ?? '';

    if (!username || !email || !password.trim()) {
      throw new BadRequestException({
        message: 'Username, email, dan kata sandi wajib diisi',
        code: 'MISSING_REQUIRED_FIELDS',
      });
    }

    if (password.length < 6) {
      throw new BadRequestException({
        message: 'Kata sandi minimal 6 karakter',
        code: 'PASSWORD_TOO_SHORT',
      });
    }

    const existing = await this.prisma.orm.public.User.where((u) =>
      or(u.username.eq(username), u.email.eq(email)),
    ).first();

    if (existing) {
      throw new ConflictException({
        message:
          existing.username === username
            ? 'Username sudah digunakan oleh akun lain'
            : 'Email sudah terdaftar. Silakan login',
        code: 'USER_ALREADY_EXISTS',
      });
    }

    const displayName =
      dto.displayName?.trim() || dto.display_name?.trim() || dto.name?.trim() || username;
    const role = dto.role?.trim() || 'user';
    const company = dto.company?.trim() || DEFAULT_CAMPUS;
    const passwordHash = await argon2.hash(password);

    const created = await this.prisma.orm.public.User.create({
      displayName,
      username,
      email,
      passwordHash,
      role,
      company,
    });

    const token = await this.jwtService.signAsync({
      sub: created.id,
      role: created.role,
    });

    return {
      token,
      user: this.sanitizeUser(created),
    };
  }

  async login(dto: LoginDto) {
    const identifier = dto.identifier?.trim().toLowerCase() ?? '';
    const password = dto.password ?? '';

    if (!identifier || !password) {
      throw new BadRequestException({
        message: 'Username/email dan kata sandi wajib diisi',
        code: 'MISSING_REQUIRED_FIELDS',
      });
    }

    const user = await this.prisma.orm.public.User.where((u) =>
      or(u.username.eq(identifier), u.email.eq(identifier)),
    ).first();

    if (!user) {
      throw new UnauthorizedException({
        message: 'Username/email atau kata sandi salah',
        code: 'INVALID_CREDENTIALS',
      });
    }

    const valid = await argon2.verify(user.passwordHash, password).catch(() => false);
    if (!valid) {
      throw new UnauthorizedException({
        message: 'Username/email atau kata sandi salah',
        code: 'INVALID_CREDENTIALS',
      });
    }

    const token = await this.jwtService.signAsync({
      sub: user.id,
      role: user.role,
    });

    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  async me(userId: string) {
    const user = await this.prisma.orm.public.User.first({ id: userId });
    if (!user) {
      throw new NotFoundException({
        message: 'Pengguna tidak ditemukan',
        code: 'USER_NOT_FOUND',
      });
    }
    return this.sanitizeUser(user);
  }
}
