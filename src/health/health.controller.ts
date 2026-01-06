import { Controller, Get } from '@nestjs/common';

import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('db')
  async checkDatabase(): Promise<{ database: string; name: string; timestamp: string }> {
    await this.healthService.ping();
    return {
      database: 'ok',
      name: this.healthService.getDatabaseName(),
      timestamp: new Date().toISOString(),
    };
  }
}
