import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller()
export class HealthController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'cyber-ecommerce',
      timestamp: new Date().toISOString(),
    };
  }

  
  @Get()
  root() {
    return {
      message: 'Cyber E-commerce API',
      docs: '/api/docs',
      health: '/api/health',
    };
  }
}
