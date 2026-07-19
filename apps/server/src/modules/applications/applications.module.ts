import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ApplicationsService } from './applications.service';
import { ApplicationsController } from './applications.controller';
import { SdkAuthGuard } from './sdk-auth.guard';

@Module({
  imports: [AuthModule],
  controllers: [ApplicationsController],
  providers: [ApplicationsService, SdkAuthGuard],
  exports: [ApplicationsService, SdkAuthGuard],
})
export class ApplicationsModule {}
