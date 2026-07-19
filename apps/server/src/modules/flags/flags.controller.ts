import {
  Body,
  Controller,
  Get,
  Headers,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SetFlagSchema, type FlagRule } from '@repo/shared';
import { SimpleErr } from '../../errors/err';
import { DashboardAuthGuard } from '../auth/dashboard-auth.guard';
import { SdkAuthGuard } from '../applications/sdk-auth.guard';
import { FlagsService } from './flags.service';

@Controller('api/v1/flags')
export class FlagsController {
  constructor(private readonly flagsService: FlagsService) {}

  @Get('sync')
  @UseGuards(SdkAuthGuard)
  sync(
    @Headers('x-application-id') applicationId?: string,
  ): Promise<Record<string, FlagRule>> {
    if (!applicationId) {
      throw SimpleErr('Missing application id', HttpStatus.UNAUTHORIZED);
    }
    return this.flagsService.getFlags(applicationId);
  }

  @Get()
  @UseGuards(DashboardAuthGuard)
  list(
    @Query('applicationId') applicationId?: string,
  ): Promise<Record<string, FlagRule>> {
    if (!applicationId) {
      throw SimpleErr('Missing application id', HttpStatus.BAD_REQUEST);
    }
    return this.flagsService.getFlags(applicationId);
  }

  @Post()
  @UseGuards(DashboardAuthGuard)
  async set(@Body() body: unknown): Promise<{ ok: true }> {
    const { applicationId, flagName, rule } = SetFlagSchema.parse(body);
    await this.flagsService.setFlag(applicationId, flagName, rule);
    return { ok: true };
  }
}
