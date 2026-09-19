import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';

import { ExperimentsController } from './experiments.controller.js';
import { ExperimentsService } from './experiments.service.js';

@Module({
  imports: [HttpModule],
  controllers: [
    ExperimentsController,
  ],
  providers: [
    ExperimentsService,
  ],
})
export class ExperimentsModule {}