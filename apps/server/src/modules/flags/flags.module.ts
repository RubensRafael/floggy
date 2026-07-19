import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ApplicationsModule } from '../applications/applications.module';
import { FlagsService } from './flags.service';
import { FlagsController } from './flags.controller';

@Module({
  imports: [AuthModule, ApplicationsModule],
  controllers: [FlagsController],
  providers: [FlagsService],
  exports: [FlagsService],
})
export class FlagsModule {}
