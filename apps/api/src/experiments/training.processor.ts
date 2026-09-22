import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { readFile } from 'fs/promises';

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

    try {
      console.log(
        `[TrainingProcessor] Starting job ${job.id} for dataset ${datasetId}`,
      );

      await job.updateProgress(10);

      const dataset = await db.orm.public.Dataset
        .where({ id: datasetId })
        .first();

      if (!dataset) {
        throw new Error('Dataset not found');
      }

      if (dataset.projectId !== projectId) {
        throw new Error(
          'Dataset does not belong to this project',
        );
      }

      if (!dataset.fileUrl) {
        throw new Error('Dataset file not found');
      }

      if (!dataset.targetColumn) {
        throw new Error(
          'Target column has not been selected',
        );
      }

      if (dataset.problemType !== 'classification') {
        throw new Error(
          'Only classification is supported currently',
        );
      }

      await job.updateProgress(25);

      const buffer = await readFile(dataset.fileUrl);

      const formData = new FormData();

      formData.append(
        'file',
        new Blob([buffer], {
          type: 'text/csv',
        }),
        dataset.name,
      );

      formData.append(
        'targetColumn',
        dataset.targetColumn,
      );

      await job.updateProgress(30);

      const workerUrl =
        process.env.ML_WORKER_URL ??
        'http://localhost:8000';

      let result;

      try {
        const response = await firstValueFrom(
          this.httpService.post(`${workerUrl}/train`, formData),
        );

        result = response.data;
      } catch (error: any) {
        const workerMessage =
          error?.response?.data?.detail ??
          error?.response?.data?.message ??
          error?.message ??
          'ML worker training request failed';

        throw new Error(`ML worker: ${workerMessage}`);
      }

      await job.updateProgress(80);

      const createdExperiments = [];

      for (const [
        modelName,
        modelResult,
      ] of Object.entries(result.models) as [
        string,
        {
          metrics: Record<string, number | null>;
          testSamples: number;
          hyperparameters: Record<string, string | number | boolean | null>;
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

              split: {
                testSize: 0.2,
                randomState: 42,
                stratified: true,
              },

              preprocessing: {
                numeric: {
                  imputation: 'median',
                  scaling: 'standard',
                },
                categorical: {
                  imputation: 'most_frequent',
                  encoding: 'one_hot',
                },
              },

              model: {
                name: modelName,
                hyperparameters: modelResult.hyperparameters,
              },

              dataset: {
                trainSamples: result.trainSamples,
                testSamples: result.testSamples,
                featureCount: result.featureCount,
              },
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

      await job.updateProgress(95);

      await job.updateProgress(100);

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
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unknown training error';

      console.error(
        `[TrainingProcessor] Job ${job.id} failed: ${message}`,
      );

      throw error;
    }
  }
}