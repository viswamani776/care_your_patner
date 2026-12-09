import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CareService } from './care.service';
import {
  CreateRoutineDto,
  LogWaterDto,
  RefillBottleDto,
  SyncBatchDto,
  UpdateGoalsDto,
  UpdateRoutineStatusDto,
} from './dto/care.dto';

interface AuthenticatedRequest {
  user: {
    userId: string;
    email: string;
  };
}

@UseGuards(JwtAuthGuard)
@Controller('care')
export class CareController {
  constructor(private readonly careService: CareService) { }

  @Get('dashboard')
  getDashboard(
    @Req() req: AuthenticatedRequest,
    @Query('date') date?: string,
  ) {
    const targetDate = date || new Date().toISOString().slice(0, 10);
    return this.careService.getDashboard(req.user.userId, targetDate);
  }

  @Post('water')
  logWater(@Req() req: AuthenticatedRequest, @Body() dto: LogWaterDto) {
    return this.careService.logWater(req.user.userId, dto);
  }

  @Post('bottle/refill')
  refillBottle(@Req() req: AuthenticatedRequest, @Body() dto: RefillBottleDto) {
    return this.careService.refillBottle(req.user.userId, dto);
  }

  @Post('routines')
  createRoutine(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateRoutineDto,
  ) {
    return this.careService.createRoutine(req.user.userId, dto);
  }

  @Patch('routines/:id/status')
  updateRoutineStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateRoutineStatusDto,
  ) {
    return this.careService.updateRoutineStatus(req.user.userId, id, dto);
  }

  @Get('weekly')
  getWeekly(
    @Req() req: AuthenticatedRequest,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.careService.getWeeklyHydration(
      req.user.userId,
      startDate,
      endDate,
    );
  }

  @Post('sync')
  syncBatch(@Req() req: AuthenticatedRequest, @Body() dto: SyncBatchDto) {
    return this.careService.syncBatch(req.user.userId, dto);
  }

  @Patch('goals')
  updateGoals(@Req() req: AuthenticatedRequest, @Body() dto: UpdateGoalsDto) {
    return this.careService.updateGoals(req.user.userId, dto);
  }
}

