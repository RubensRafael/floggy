import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './app.decorators';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get('health')
  health() {
    return this.appService.health();
  }
}
