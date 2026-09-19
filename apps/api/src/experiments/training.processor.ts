import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { readFile } from 'fs/promises';
import { NotFoundException } from '@nestjs/common';

import { db } from '../prisma/db.js';
import { Temporal } from 'temporal-polyfill/full';

@Processor('ml-training')
export class TrainingProcessor extends WorkerHost {
  constructor(
    private readonly httpService: HttpService,
  ) {
    super();
  }

  async process(
    job: Job<{
      projectId: number;
      datasetId: number;
    }>,
  ) {
    const { projectId, datasetId } = job.data;

    console.log(
      `[TrainingProcessor] Starting job ${job.id} for dataset ${datasetId}`,
    );

    const dataset = await db.orm.public.Dataset
      .where({ id: datasetId })
      .first();

    if (!dataset) {
      throw new NotFoundException('Dataset not found');
    }

    if (dataset.projectId !== projectId) {
      throw new NotFoundException(
        'Dataset does not belong to this project',
      );
    }

    if (!dataset.fileUrl) {
      throw new NotFoundException('Dataset file not found');
    }

    if (!dataset.targetColumn) {
      throw new NotFoundException(
        'Target column has not been selected',
      );
    }

    if (dataset.problemType !== 'classification') {
      throw new NotFoundException(
        'Only classification is supported currently',
      );
    }

    const buffer = await readFile(dataset.fileUrl);

    const formData = new FormData();

    formData.append(
      'file',
      new Blob([buffer], { type: 'text/csv' }),
      dataset.name,
    );

    formData.append(
      'targetColumn',
      dataset.targetColumn,
    );

    const workerUrl =
      process.env.ML_WORKER_URL ?? 'http://localhost:8000';

    const response = await firstValueFrom(
      this.httpService.post(
        `${workerUrl}/train`,
        formData,
      ),
    );

    const result = response.data;

    const createdExperiments = [];

    for (const [
      modelName,
      modelResult,
    ] of Object.entries(result.models) as [
      string,
      {
        metrics: Record<string, number | null>;
        testSamples: number;
      },
    ][]) {
      const experiment =
        await db.orm.public.Experiment.create({
          name: `${modelName} - ${dataset.name}`,
          model: modelName,
          status: 'COMPLETED',

          configJson: {
            problemType: result.problemType,
            targetColumn: dataset.targetColumn,
            trainSamples: result.trainSamples,
            testSamples: result.testSamples,
            featureCount: result.featureCount,
          },

          metricsJson: modelResult.metrics,

          resultJson: {
            testSamples: modelResult.testSamples,
          },

          projectId,
          datasetId,

          completedAt: Temporal.Now.instant(),
        });

      createdExperiments.push(experiment);
    }

    console.log(
      `[TrainingProcessor] Completed job ${job.id}`,
    );

    return {
      datasetId,
      projectId,
      experiments: createdExperiments.map(
        (experiment) => experiment.id,
      ),
    };
  }
}