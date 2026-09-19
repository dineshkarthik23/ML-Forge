import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { db } from '../prisma/db.js';
import { firstValueFrom } from 'rxjs';
import { readFile } from 'fs/promises';
import { Temporal } from 'temporal-polyfill/full';

@Injectable()
export class ExperimentsService {
  constructor(
    private readonly httpService: HttpService,
  ) {}

  async train(
    projectId: number,
    datasetId: number,
  ) {
    const dataset = await db.orm.public.Dataset
      .where({ id: datasetId })
      .first();

    if (!dataset) {
      throw new NotFoundException(
        'Dataset not found',
      );
    }

    if (dataset.projectId !== projectId) {
      throw new NotFoundException(
        'Dataset does not belong to this project',
      );
    }

    if (!dataset.fileUrl) {
      throw new NotFoundException(
        'Dataset file not found',
      );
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

    const buffer = await readFile(
      dataset.fileUrl,
    );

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

    const workerUrl =
      process.env.ML_WORKER_URL ??
      'http://localhost:8000';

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
            problemType:
              result.problemType,
            targetColumn:
              dataset.targetColumn,
            trainSamples:
              result.trainSamples,
            testSamples:
              result.testSamples,
            featureCount:
              result.featureCount,
          },

          metricsJson:
            modelResult.metrics,

          resultJson: {
            testSamples:
              modelResult.testSamples,
          },

          projectId,
          datasetId,
          completedAt: Temporal.Now.instant(),
        });

      createdExperiments.push(
        experiment,
      );
    }

    return {
      datasetId,
      projectId,
      problemType:
        result.problemType,
      trainSamples:
        result.trainSamples,
      testSamples:
        result.testSamples,
      featureCount:
        result.featureCount,
      experiments:
        createdExperiments,
    };
  }

  async findByDataset(
    projectId: number,
    datasetId: number,
  ) {
    return db.orm.public.Experiment
      .where({
        projectId,
        datasetId,
      })
      .all();
  }

  async compare(projectId: number, datasetId: number) {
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

    const experiments = await db.orm.public.Experiment
      .where({ projectId, datasetId })
      .all();

    return {
      datasetId,
      projectId,
      datasetName: dataset.name,
      targetColumn: dataset.targetColumn,
      problemType: dataset.problemType,
      experimentCount: experiments.length,

      experiments: experiments.map((experiment) => {
        const metrics = experiment.metricsJson as Record<
          string,
          number | null
        >;

        return {
          id: experiment.id,
          model: experiment.model,
          status: experiment.status,
          metrics: {
            accuracy: metrics.accuracy ?? null,
            precision: metrics.precision ?? null,
            recall: metrics.recall ?? null,
            f1: metrics.f1 ?? null,
            roc_auc: metrics.roc_auc ?? null,
          },
          testSamples: experiment.resultJson
            ? (experiment.resultJson as { testSamples?: number }).testSamples ?? null
            : null,
          createdAt: experiment.createdAt,
          completedAt: experiment.completedAt,
        };
      }),
    };
  }
}