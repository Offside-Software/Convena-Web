import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: any;
  let jwtMock: any;

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
      },
    };
    jwtMock = {
      signAsync: vi.fn().mockResolvedValue('mock-jwt-token'),
    };
    service = new AuthService(prismaMock, jwtMock);
  });

  it('should hash and AES-256-GCM encrypt password on register and verify on login', async () => {
    let savedPasswordHash = '';

    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    prismaMock.user.create.mockImplementationOnce(async ({ data }: any) => {
      savedPasswordHash = data.passwordHash;
      return {
        id: 'usr-1',
        name: data.name,
        email: data.email,
        role: data.role,
        university: data.university,
        avatarUrl: null,
        createdAt: new Date(),
      };
    });

    const regResult = await service.register({
      name: 'Raissa',
      email: 'raissa@telkomuniversity.ac.id',
      password: 'Password123!',
    });

    expect(regResult.token).toBe('mock-jwt-token');
    expect(regResult.user.email).toBe('raissa@telkomuniversity.ac.id');
    // Stored value must be encrypted (iv:authTag:cipherText), not plain text or raw bcrypt
    expect(savedPasswordHash.startsWith('$2')).toBe(false);
    expect(savedPasswordHash.split(':').length).toBe(3);

    // Now test login against the encrypted hash
    prismaMock.user.findFirst.mockResolvedValueOnce({
      id: 'usr-1',
      name: 'Raissa',
      username: 'raissa',
      email: 'raissa@telkomuniversity.ac.id',
      passwordHash: savedPasswordHash,
      role: 'student',
      university: 'Telkom University',
      avatarUrl: null,
      createdAt: new Date(),
    });

    const loginResult = await service.login({
      identifier: 'raissa@telkomuniversity.ac.id',
      password: 'Password123!',
    });
    expect(loginResult.token).toBe('mock-jwt-token');
  });

  it('should throw ConflictException if email already exists', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({ id: 'usr-1' });

    await expect(
      service.register({
        name: 'Raissa',
        email: 'raissa@telkomuniversity.ac.id',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should throw UnauthorizedException for wrong password', async () => {
    const hash = await bcrypt.hash('CorrectPass123', 10);
    prismaMock.user.findFirst.mockResolvedValueOnce({
      id: 'usr-1',
      email: 'raissa@telkomuniversity.ac.id',
      passwordHash: hash,
      role: 'student',
    });

    await expect(
      service.login({
        email: 'raissa@telkomuniversity.ac.id',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
