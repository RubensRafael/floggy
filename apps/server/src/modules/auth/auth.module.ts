import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { DashboardAuthGuard } from './dashboard-auth.guard';

@Module({
  controllers: [AuthController],
  providers: [AuthService, DashboardAuthGuard],
  exports: [AuthService, DashboardAuthGuard],
})
export class AuthModule {}
