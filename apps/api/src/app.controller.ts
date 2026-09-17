import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service.js';

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  getHello() {
    return 'MLForge API is running';
  }

  @Get('health/db')
  async checkDatabase() {
    const users = await this.prisma.client.orm.public.User.all();

    return {
      status: 'ok',
      database: 'connected',
      userCount: users.length,
    };
  }
}