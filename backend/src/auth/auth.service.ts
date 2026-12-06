import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

const publicUserFields = {
  id: true,
  name: true,
  surname: true,
  email: true,
  phone: true,
  role: true,
} as const;

export type AuthTokenPayload = {
  sub: number;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Nieprawidłowy e-mail lub hasło.');
    }

    const accessToken = await this.jwtService.signAsync({ sub: user.id });

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        surname: user.surname,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    };
  }

  async loginAdmin(email: string, password: string) {
    const result = await this.login(email, password);
    if (result.user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Brak uprawnień administratora.');
    }

    return result;
  }

  async register(data: RegisterDto): Promise<{
    accessToken: string;
    user: Prisma.UserGetPayload<{ select: typeof publicUserFields }>;
  }> {
    const email = data.email.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('Konto z tym adresem e-mail już istnieje.');
    }

    const password = await bcrypt.hash(data.password, 10);
    let user: Prisma.UserGetPayload<{ select: typeof publicUserFields }>;

    try {
      user = await this.prisma.user.create({
        data: {
          email,
          password,
          name: data.name.trim(),
          surname: data.surname.trim(),
          phone: data.phone.trim(),
        },
        select: publicUserFields,
      });
    } catch (error: unknown) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException('Konto z tym adresem e-mail już istnieje.');
      }

      throw error;
    }

    const accessToken = await this.jwtService.signAsync({ sub: user.id });
    return { accessToken, user };
  }

  async updateProfile(
    userId: number,
    data: UpdateProfileDto,
  ): Promise<Prisma.UserGetPayload<{ select: typeof publicUserFields }>> {
    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!currentUser) {
      throw new UnauthorizedException('Sesja jest nieprawidłowa lub wygasła.');
    }

    const hasCurrentPassword = data.currentPassword !== undefined;
    const hasNewPassword = data.newPassword !== undefined;
    if (hasCurrentPassword !== hasNewPassword) {
      throw new BadRequestException(
        'Podaj aktualne i nowe hasło, aby zmienić hasło.',
      );
    }

    const updateData: Prisma.UserUpdateInput = {};
    if (data.email !== undefined) {
      const email = data.email.trim().toLowerCase();
      const existingEmail = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (existingEmail && existingEmail.id !== userId) {
        throw new ConflictException('Konto z tym adresem e-mail już istnieje.');
      }

      updateData.email = email;
    }

    if (data.name !== undefined) {
      updateData.name = data.name.trim();
    }
    if (data.surname !== undefined) {
      updateData.surname = data.surname.trim();
    }
    if (data.phone !== undefined) {
      updateData.phone = data.phone.trim();
    }

    if (data.currentPassword && data.newPassword) {
      if (!(await bcrypt.compare(data.currentPassword, currentUser.password))) {
        throw new UnauthorizedException('Aktualne hasło jest nieprawidłowe.');
      }

      updateData.password = await bcrypt.hash(data.newPassword, 10);
    }

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException(
        'Wybierz przynajmniej jedno pole do zmiany.',
      );
    }

    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: updateData,
        select: publicUserFields,
      });
    } catch (error: unknown) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException('Konto z tym adresem e-mail już istnieje.');
      }

      throw error;
    }
  }

  async getSessionUser(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: publicUserFields,
    });

    if (!user) {
      throw new UnauthorizedException('Sesja jest nieprawidłowa lub wygasła.');
    }

    return user;
  }
}
