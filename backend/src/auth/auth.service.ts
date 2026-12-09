import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { User } from '../entities/user.entity';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyDobDto,
} from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto, role: 'user' | 'admin' = 'user') {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim().toLowerCase();

    const existingEmail = await this.usersRepo.findOne({ where: { email } });
    if (existingEmail) {
      if (role === 'admin' && existingEmail.role === 'user') {
        existingEmail.role = 'admin';
        existingEmail.name = dto.name.trim();
        existingEmail.dateOfBirth = dto.dateOfBirth.slice(0, 10);
        existingEmail.passwordHash = await bcrypt.hash(dto.password, 12);
        await this.usersRepo.save(existingEmail);
        return this.buildAuthResponse(existingEmail);
      }
      throw new ConflictException('An account with this email already exists');
    }

    const existingUsername = await this.usersRepo.findOne({ where: { username } });
    if (existingUsername) {
      throw new ConflictException('This username is already taken');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = this.usersRepo.create({
      id: randomUUID(),
      username,
      email,
      name: dto.name.trim(),
      dateOfBirth: dto.dateOfBirth.slice(0, 10),
      role,
      passwordHash,
      dailyWaterGoalMl: dto.dailyWaterGoalMl ?? 3700,
      bottleCapacityMl: dto.bottleCapacityMl ?? 1000,
    });

    await this.usersRepo.save(user);
    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto) {
    const identifier = (dto.username || dto.email || '').trim().toLowerCase();
    if (!identifier) {
      throw new BadRequestException('Username or email is required');
    }

    const user = await this.usersRepo.findOne({
      where: [{ username: identifier }, { email: identifier }],
    });
    if (!user) {
      throw new UnauthorizedException('Invalid username/email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid username/email or password');
    }

    return this.buildAuthResponse(user);
  }

  async verifyUsernameAndDob(dto: VerifyDobDto) {
    const identifier = dto.username.trim().toLowerCase();
    const dob = dto.dateOfBirth.slice(0, 10);

    const user = await this.usersRepo.findOne({
      where: [{ username: identifier }, { email: identifier }],
    });

    if (!user || String(user.dateOfBirth).slice(0, 10) !== dob) {
      throw new UnauthorizedException(
        'Username or date of birth does not match our records',
      );
    }

    return { verified: true, username: user.username };
  }

  async resetPasswordWithDob(dto: ResetPasswordDto) {
    const identifier = dto.username.trim().toLowerCase();
    const dob = dto.dateOfBirth.slice(0, 10);

    const user = await this.usersRepo.findOne({
      where: [{ username: identifier }, { email: identifier }],
    });

    if (!user || String(user.dateOfBirth).slice(0, 10) !== dob) {
      throw new UnauthorizedException(
        'Username or date of birth does not match our records',
      );
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.usersRepo.save(user);

    return { reset: true, message: 'Password updated successfully' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.usersRepo.save(user);

    return { changed: true, message: 'Password changed successfully' };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify<{ sub: string; email: string }>(
        refreshToken,
        {
          secret: this.configService.get<string>(
            'JWT_REFRESH_SECRET',
            'care-app-dev-refresh-secret-change-me',
          ),
        },
      );
      const user = await this.usersRepo.findOne({ where: { id: payload.sub } });
      if (!user) {
        throw new UnauthorizedException('User not found');
      }
      return this.buildAuthResponse(user);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  private buildAuthResponse(user: User) {
    const payload = { sub: user.id, email: user.email };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>(
        'JWT_SECRET',
        'care-app-dev-secret-change-me',
      ),
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN', '7d'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>(
        'JWT_REFRESH_SECRET',
        'care-app-dev-refresh-secret-change-me',
      ),
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '30d'),
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
        role: user.role,
        dateOfBirth: String(user.dateOfBirth).slice(0, 10),
        dailyWaterGoalMl: user.dailyWaterGoalMl,
        bottleCapacityMl: user.bottleCapacityMl,
      },
    };
  }
}
