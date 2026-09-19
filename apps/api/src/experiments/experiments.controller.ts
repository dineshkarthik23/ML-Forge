import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { ExperimentsService } from './experiments.service.js';

@Controller('projects/:projectId/datasets/:datasetId')
export class ExperimentsController {
  constructor(private readonly experimentsService: ExperimentsService) {}

  @Post('train')
  train(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('datasetId', ParseIntPipe) datasetId: number,
  ) {
    return this.experimentsService.train(projectId, datasetId);
  }

  @Get('experiments')
  findByDataset(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('datasetId', ParseIntPipe) datasetId: number,
  ) {
    return this.experimentsService.findByDataset(projectId, datasetId);
  }

  @Get('experiments/compare')
  compare(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('datasetId', ParseIntPipe) datasetId: number,
  ) {
    return this.experimentsService.compare(projectId, datasetId);
  }
  
  @Get('train/jobs/:jobId')
  getTrainingJobStatus(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('datasetId', ParseIntPipe) datasetId: number,
    @Param('jobId') jobId: string,
  ) {
    return this.experimentsService.getTrainingJobStatus(
      projectId,
      datasetId,
      jobId,
    );
  }
}
  