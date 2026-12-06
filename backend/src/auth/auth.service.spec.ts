import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));
jest.mock('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

describe('AuthService', () => {
  let service: AuthService;
  let module: TestingModule;
  const prisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  const jwtService = {
    signAsync: jest.fn(),
  };
  const comparePassword = jest.mocked(bcrypt.compare);
  const hashPassword = jest.mocked(bcrypt.hash);
  const user = {
    id: 1,
    name: 'Jakub',
    surname: 'Nowak',
    email: 'jakub@example.com',
    phone: '123456789',
    role: 'CUSTOMER',
    password: 'hashed-password',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue(user);
    prisma.user.create.mockResolvedValue({
      id: user.id,
      name: user.name,
      surname: user.surname,
      email: user.email,
      phone: user.phone,
      role: user.role,
    });
    prisma.user.update.mockResolvedValue({
      id: user.id,
      name: user.name,
      surname: user.surname,
      email: user.email,
      phone: user.phone,
      role: user.role,
    });
    jwtService.signAsync.mockResolvedValue('signed-token');
    comparePassword.mockResolvedValue(true);
    hashPassword.mockResolvedValue('hashed-password' as never);

    module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  afterEach(async () => {
    await module.close();
  });

  it('authenticates with a normalized email and does not return the password', async () => {
    const result = await service.login('JAKUB@Example.com', 'password');

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'jakub@example.com' },
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: user.id });
    expect(result).toEqual({
      accessToken: 'signed-token',
      user: {
        id: user.id,
        name: user.name,
        surname: user.surname,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  });

  it('only allows admin-role users to sign in through the admin endpoint', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...user, role: 'CUSTOMER' });

    await expect(
      service.loginAdmin('jakub@example.com', 'password'),
    ).rejects.toBeInstanceOf(ForbiddenException);

    prisma.user.findUnique.mockResolvedValue({ ...user, role: 'ADMIN' });
    await expect(
      service.loginAdmin('jakub@example.com', 'password'),
    ).resolves.toMatchObject({ user: { role: 'ADMIN' } });
  });

  it('rejects invalid credentials with the same unauthorized response', async () => {
    comparePassword.mockResolvedValue(false);

    await expect(
      service.login('jakub@example.com', 'wrong'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a missing account without comparing a password', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login('missing@example.com', 'password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(comparePassword).not.toHaveBeenCalled();
  });

  it('creates an account with a normalized email and signs the user in', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: user.id,
      name: user.name,
      surname: user.surname,
      email: user.email,
      phone: '+48123456789',
      role: 'CUSTOMER',
    });

    const result = await service.register({
      email: '  JAKUB@Example.com ',
      password: 'StrongPass1!',
      name: ' Jakub ',
      surname: ' Nowak ',
      phone: '+48123456789',
    });

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'jakub@example.com' },
      select: { id: true },
    });
    expect(hashPassword).toHaveBeenCalledWith('StrongPass1!', 10);
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        email: 'jakub@example.com',
        password: 'hashed-password',
        name: 'Jakub',
        surname: 'Nowak',
        phone: '+48123456789',
      },
      select: {
        id: true,
        name: true,
        surname: true,
        email: true,
        phone: true,
        role: true,
      },
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: user.id });
    expect(result).toEqual({
      accessToken: 'signed-token',
      user: {
        id: user.id,
        name: user.name,
        surname: user.surname,
        email: user.email,
        phone: '+48123456789',
        role: 'CUSTOMER',
      },
    });
  });

  it('rejects registration when the email is already in use', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 2 });

    await expect(
      service.register({
        email: 'jakub@example.com',
        password: 'StrongPass1!',
        name: 'Jakub',
        surname: 'Nowak',
        phone: '123456789',
      }),
    ).rejects.toThrow('Konto z tym adresem e-mail już istnieje.');
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('updates profile fields and changes password only after verifying the current one', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(user)
      .mockResolvedValueOnce(null);
    prisma.user.update.mockResolvedValue({
      id: user.id,
      name: 'Jakub',
      surname: 'Kowalski',
      email: 'new@example.com',
      phone: '+48123456789',
      role: 'CUSTOMER',
    });

    const result = await service.updateProfile(1, {
      email: 'NEW@example.com',
      name: ' Jakub ',
      surname: ' Kowalski ',
      phone: '+48123456789',
      currentPassword: 'OldPassword1!',
      newPassword: 'NewPassword1!',
    });

    expect(comparePassword).toHaveBeenCalledWith(
      'OldPassword1!',
      user.password,
    );
    expect(hashPassword).toHaveBeenCalledWith('NewPassword1!', 10);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        email: 'new@example.com',
        name: 'Jakub',
        surname: 'Kowalski',
        phone: '+48123456789',
        password: 'hashed-password',
      },
      select: {
        id: true,
        name: true,
        surname: true,
        email: true,
        phone: true,
        role: true,
      },
    });
    expect(result).toEqual({
      id: user.id,
      name: 'Jakub',
      surname: 'Kowalski',
      email: 'new@example.com',
      phone: '+48123456789',
      role: 'CUSTOMER',
    });
  });

  it('rejects a password change when the current password is incorrect', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(user)
      .mockResolvedValueOnce(null);
    comparePassword.mockResolvedValue(false);

    await expect(
      service.updateProfile(1, {
        email: user.email,
        name: user.name,
        surname: user.surname,
        phone: user.phone,
        currentPassword: 'wrong-password',
        newPassword: 'NewPassword1!',
      }),
    ).rejects.toThrow('Aktualne hasło jest nieprawidłowe.');
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('updates only selected profile fields without requiring a password', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(user);
    prisma.user.update.mockResolvedValue({
      id: user.id,
      name: 'Jakub Nowy',
      surname: user.surname,
      email: user.email,
      phone: user.phone,
      role: 'CUSTOMER',
    });

    await service.updateProfile(1, { name: ' Jakub Nowy ' });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { name: 'Jakub Nowy' },
      select: {
        id: true,
        name: true,
        surname: true,
        email: true,
        phone: true,
        role: true,
      },
    });
    expect(comparePassword).not.toHaveBeenCalled();
    expect(hashPassword).not.toHaveBeenCalled();
  });

  it('rejects profile updates without any selected fields', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(user);

    await expect(service.updateProfile(1, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
