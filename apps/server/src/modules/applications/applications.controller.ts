import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { ApplicationResponseDto } from '@repo/shared';
import { DashboardAuthGuard } from '../auth/dashboard-auth.guard';
import { ApplicationsService } from './applications.service';

const CreateApplicationSchema = z.object({
  applicationId: z.string().min(1),
});

@Controller('api/v1/applications')
@UseGuards(DashboardAuthGuard)
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  create(@Body() body: unknown): Promise<ApplicationResponseDto> {
    const { applicationId } = CreateApplicationSchema.parse(body);
    return this.applicationsService.createApplication(applicationId);
  }
}
