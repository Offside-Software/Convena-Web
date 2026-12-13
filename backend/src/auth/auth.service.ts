import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto, RegisterDto } from './dto/auth.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private getEncryptionKey(): Buffer {
    const secret =
      process.env.PASSWORD_ENCRYPTION_KEY ||
      process.env.JWT_SECRET ||
      'convena-dev-jwt-secret-key-2026';
    return createHash('sha256').update(secret).digest();
  }

  private encryptHash(hash: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.getEncryptionKey(), iv);
    const encrypted = Buffer.concat([cipher.update(hash, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  private decryptHash(storedValue: string): string {
    // Backward compatibility if an existing record only has a plain bcrypt hash
    if (storedValue.startsWith('$2')) {
      return storedValue;
    }

    const parts = storedValue.split(':');
    if (parts.length !== 3) {
      return storedValue;
    }

    const [ivHex, authTagHex, encryptedHex] = parts;
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.getEncryptionKey(),
      Buffer.from(ivHex, 'hex'),
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email sudah terdaftar.');
    }

    const bcryptHash = await bcrypt.hash(dto.password, 10);
    const encryptedPasswordHash = this.encryptHash(bcryptHash);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        username: dto.username ? dto.username.toLowerCase() : null,
        email: dto.email,
        passwordHash: encryptedPasswordHash,
        university: dto.university || dto.company || 'Telkom University',
        role: dto.role || 'student',
      },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        avatarUrl: true,
        university: true,
        role: true,
        createdAt: true,
      },
    });

    const token = await this.signToken(user.id, user.email, user.role);
    return { user, token };
  }

  async login(dto: LoginDto) {
    const identifier = (dto.email || dto.identifier || '').trim().toLowerCase();
    if (!identifier) {
      throw new UnauthorizedException('Email atau username wajib diisi.');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });
    if (!user) {
      throw new UnauthorizedException('Email atau password salah.');
    }

    const decryptedHash = this.decryptHash(user.passwordHash);
    const valid = await bcrypt.compare(dto.password, decryptedHash);
    if (!valid) {
      throw new UnauthorizedException('Email atau password salah.');
    }

    const token = await this.signToken(user.id, user.email, user.role);
    return {
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        avatarUrl: user.avatarUrl,
        university: user.university,
        role: user.role,
        createdAt: user.createdAt,
      },
      token,
    };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        avatarUrl: true,
        university: true,
        role: true,
        createdAt: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('Pengguna tidak ditemukan.');
    }
    return user;
  }

  private signToken(sub: string, email: string, role: string): Promise<string> {
    return this.jwtService.signAsync({ sub, email, role });
  }
}
