import {
  IsDateString,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(3)
  username: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(2)
  name: string;

  @IsDateString()
  dateOfBirth: string; // YYYY-MM-DD

  @IsString()
  @MinLength(6)
  password: string;

  @IsOptional()
  @IsInt()
  @Min(500)
  @Max(10000)
  dailyWaterGoalMl?: number;

  @IsOptional()
  @IsInt()
  @Min(250)
  @Max(5000)
  bottleCapacityMl?: number;
}

export class LoginDto {
  @IsOptional()
  @IsString()
  username?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsString()
  @MinLength(6)
  password: string;
}

export class VerifyDobDto {
  @IsString()
  username: string;

  @IsDateString()
  dateOfBirth: string; // YYYY-MM-DD
}

export class ResetPasswordDto {
  @IsString()
  username: string;

  @IsDateString()
  dateOfBirth: string; // YYYY-MM-DD

  @IsString()
  @MinLength(6)
  newPassword: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(6)
  currentPassword: string;

  @IsString()
  @MinLength(6)
  newPassword: string;
}

export class RefreshTokenDto {
  @IsString()
  refreshToken: string;
}
