import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { HttpModule } from '@nestjs/axios';

import { ExperimentsController } from './experiments.controller.js';
import { ExperimentsService } from './experiments.service.js';
import { TrainingProcessor } from './training.processor.js';

@Module({
  imports: [
    HttpModule,

    BullModule.registerQueue({
      name: 'ml-training',
    }),
  ],
  controllers: [ExperimentsController],
  providers: [
    ExperimentsService,
    TrainingProcessor,
  ],
})
export class ExperimentsModule {}