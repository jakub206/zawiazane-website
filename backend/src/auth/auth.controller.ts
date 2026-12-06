import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AUTH_COOKIE_NAME, AUTH_TOKEN_TTL_SECONDS } from './auth.constants';
import { AuthGuard } from './auth.guard';
import { AuthService, AuthTokenPayload } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

type AuthenticatedRequest = Request & {
  authUser: AuthTokenPayload;
};

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('admin/login')
  @HttpCode(HttpStatus.OK)
  async adminLogin(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { accessToken, user } = await this.authService.loginAdmin(
      loginDto.email,
      loginDto.password,
    );

    response.cookie(AUTH_COOKIE_NAME, accessToken, {
      ...cookieOptions,
      maxAge: AUTH_TOKEN_TTL_SECONDS * 1000,
    });

    return { user };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { accessToken, user } = await this.authService.login(
      loginDto.email,
      loginDto.password,
    );

    response.cookie(AUTH_COOKIE_NAME, accessToken, {
      ...cookieOptions,
      maxAge: AUTH_TOKEN_TTL_SECONDS * 1000,
    });

    return { user };
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() registerDto: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { accessToken, user } = await this.authService.register(registerDto);

    response.cookie(AUTH_COOKIE_NAME, accessToken, {
      ...cookieOptions,
      maxAge: AUTH_TOKEN_TTL_SECONDS * 1000,
    });

    return { user };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  getCurrentUser(@Req() request: AuthenticatedRequest) {
    return this.authService.getSessionUser(request.authUser.sub);
  }

  @Patch('profile')
  @UseGuards(AuthGuard)
  async updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    const user = await this.authService.updateProfile(
      request.authUser.sub,
      updateProfileDto,
    );

    return { user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie(AUTH_COOKIE_NAME, cookieOptions);
    return { success: true };
  }
}
