import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class LogWaterDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsInt()
  @Min(10)
  @Max(5000)
  amountMl: number;

  @IsString()
  logDate: string;

  @IsOptional()
  @IsString()
  source?: string;
}

export class RefillBottleDto {
  @IsString()
  logDate: string;

  @IsOptional()
  @IsInt()
  @Min(250)
  @Max(5000)
  capacityMl?: number;
}

export class CreateRoutineDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  title: string;

  @IsIn(['water', 'meal', 'juice', 'activity'])
  category: 'water' | 'meal' | 'juice' | 'activity';

  @IsOptional()
  @IsInt()
  amountMl?: number | null;

  @IsString()
  scheduledTime: string;

  @IsOptional()
  @IsString()
  subtitle?: string | null;

  @IsString()
  routineDate: string;

  @IsOptional()
  @IsBoolean()
  notifyEnabled?: boolean;
}

export class UpdateRoutineStatusDto {
  @IsIn(['upcoming', 'done', 'snoozed'])
  status: 'upcoming' | 'done' | 'snoozed';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  snoozeMinutes?: number;
}

export class SyncHydrationPayloadDto {
  @IsString()
  id: string;

  @IsInt()
  amountMl: number;

  @IsString()
  logDate: string;

  @IsString()
  source: string;

  @IsString()
  loggedAt: string;
}

export class SyncRoutinePayloadDto {
  @IsString()
  id: string;

  @IsString()
  title: string;

  @IsIn(['water', 'meal', 'juice', 'activity'])
  category: 'water' | 'meal' | 'juice' | 'activity';

  @IsOptional()
  @IsInt()
  amountMl?: number | null;

  @IsString()
  scheduledTime: string;

  @IsOptional()
  @IsString()
  subtitle?: string | null;

  @IsString()
  routineDate: string;

  @IsIn(['upcoming', 'done', 'snoozed'])
  status: 'upcoming' | 'done' | 'snoozed';

  @IsOptional()
  @IsBoolean()
  notifyEnabled?: boolean;
}

export class SyncBottlePayloadDto {
  @IsString()
  logDate: string;

  @IsInt()
  capacityMl: number;

  @IsInt()
  remainingMl: number;

  @IsInt()
  refillsToday: number;
}

export class SyncBatchDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncHydrationPayloadDto)
  hydrationLogs: SyncHydrationPayloadDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncRoutinePayloadDto)
  routines: SyncRoutinePayloadDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => SyncBottlePayloadDto)
  bottleState?: SyncBottlePayloadDto;
}

export class UpdateGoalsDto {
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

