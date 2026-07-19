import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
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
  async create(
    @Body() body: unknown,
  ): Promise<{ applicationId: string; secretKey: string }> {
    const { applicationId } = CreateApplicationSchema.parse(body);
    const secretKey =
      await this.applicationsService.createApplication(applicationId);
    return { applicationId, secretKey };
  }
}
