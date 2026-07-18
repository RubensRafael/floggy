import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { LoginDto, RegisterDto } from '@repo/shared';
import { AuthResponseDto } from '@repo/shared';
import { PrismaService } from '../shared/prisma.service';
import { SimpleErr } from '../../errors/err';
import { HttpStatus } from '@nestjs/common';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });
    if (existing) {
      throw SimpleErr('Email already registered', HttpStatus.CONFLICT);
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash },
    });

    return new AuthResponseDto(await this.signToken(user.id, user.email), user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw SimpleErr('Invalid email or password', HttpStatus.UNAUTHORIZED);
    }

    return new AuthResponseDto(await this.signToken(user.id, user.email), user);
  }

  private signToken(id: string, email: string): Promise<string> {
    return this.jwtService.signAsync({ id, email });
  }
}
