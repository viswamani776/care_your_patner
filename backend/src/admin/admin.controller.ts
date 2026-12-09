import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminService } from './admin.service';

class UpdateUserTargetsDto {
  @IsInt()
  @Min(500)
  @Max(10000)
  dailyWaterGoalMl: number;

  @IsInt()
  @Min(250)
  @Max(5000)
  bottleCapacityMl: number;
}

class AssignRoutineDto {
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
}

class UpdateRoutineDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsIn(['water', 'meal', 'juice', 'activity'])
  category?: 'water' | 'meal' | 'juice' | 'activity';

  @IsOptional()
  @IsInt()
  amountMl?: number | null;

  @IsOptional()
  @IsString()
  scheduledTime?: string;

  @IsOptional()
  @IsString()
  subtitle?: string | null;

  @IsOptional()
  @IsBoolean()
  notifyEnabled?: boolean;
}

class CopyWeekdaysDto {
  @IsString()
  sourceDate: string;

  @IsArray()
  @IsString({ each: true })
  targetDates: string[];
}

class GenerateWeeklyBaseDto {
  @IsArray()
  @IsString({ each: true })
  weekDates: string[];
}

interface AdminReq {
  user: {
    userId: string;
    role: 'user' | 'admin';
  };
}

function assertAdmin(req: AdminReq) {
  if (req.user?.role !== 'admin') {
    throw new ForbiddenException('Admin access required');
  }
}

@UseGuards(JwtAuthGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) { }

  @Get('overview')
  overview(@Req() req: AdminReq, @Query('date') date?: string) {
    assertAdmin(req);
    return this.adminService.getOverview(
      date || new Date().toISOString().slice(0, 10),
    );
  }

  @Get('users')
  listUsers(@Req() req: AdminReq, @Query('date') date?: string) {
    assertAdmin(req);
    return this.adminService.listUsers(
      date || new Date().toISOString().slice(0, 10),
    );
  }

  @Patch('users/:id/targets')
  updateTargets(
    @Req() req: AdminReq,
    @Param('id') userId: string,
    @Body() dto: UpdateUserTargetsDto,
  ) {
    assertAdmin(req);
    return this.adminService.updateUserTargets(
      userId,
      dto.dailyWaterGoalMl,
      dto.bottleCapacityMl,
    );
  }

  @Get('users/:id/routines')
  getUserRoutines(
    @Req() req: AdminReq,
    @Param('id') userId: string,
    @Query('date') date?: string,
  ) {
    assertAdmin(req);
    return this.adminService.getUserRoutines(
      userId,
      date || new Date().toISOString().slice(0, 10),
    );
  }

  @Post('users/:id/routines')
  assignRoutine(
    @Req() req: AdminReq,
    @Param('id') userId: string,
    @Body() dto: AssignRoutineDto,
  ) {
    assertAdmin(req);
    return this.adminService.assignRoutineToUser(userId, dto);
  }

  @Patch('routines/:id')
  updateRoutine(
    @Req() req: AdminReq,
    @Param('id') routineId: string,
    @Body() dto: UpdateRoutineDto,
  ) {
    assertAdmin(req);
    return this.adminService.updateRoutine(routineId, dto);
  }

  @Post('users/:id/routines/copy-weekdays')
  copyWeekdays(
    @Req() req: AdminReq,
    @Param('id') userId: string,
    @Body() dto: CopyWeekdaysDto,
  ) {
    assertAdmin(req);
    return this.adminService.copyDayToDates(
      userId,
      dto.sourceDate,
      dto.targetDates,
    );
  }

  @Post('users/:id/routines/generate-weekly-base')
  generateWeeklyBase(
    @Req() req: AdminReq,
    @Param('id') userId: string,
    @Body() dto: GenerateWeeklyBaseDto,
  ) {
    assertAdmin(req);
    return this.adminService.generateWeeklyWaterAndMeals(userId, dto.weekDates);
  }

  @Get('users/:id/history')
  getUserHistory(
    @Req() req: AdminReq,
    @Param('id') userId: string,
    @Query('date') date?: string,
  ) {
    assertAdmin(req);
    return this.adminService.getUserHistory(
      userId,
      date || new Date().toISOString().slice(0, 10),
    );
  }

  @Patch('routines/:id/revert')
  revertRoutine(@Req() req: AdminReq, @Param('id') routineId: string) {
    assertAdmin(req);
    return this.adminService.revertRoutineToUpcoming(routineId);
  }

  @Delete('routines/:id')
  deleteRoutine(@Req() req: AdminReq, @Param('id') routineId: string) {
    assertAdmin(req);
    return this.adminService.deleteRoutine(routineId);
  }
}

