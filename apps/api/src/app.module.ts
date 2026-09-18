import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { DatasetsModule } from './datasets/datasets.module.js';

@Module({
  imports: [PrismaModule, ProjectsModule, DatasetsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}