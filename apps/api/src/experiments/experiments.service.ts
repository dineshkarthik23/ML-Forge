import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { db } from '../prisma/db.js';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
@Injectable()
export class ExperimentsService {
  constructor(
    @InjectQueue('ml-training')
    private readonly trainingQueue: Queue,
  ) { }

  async train(projectId: number, datasetId: number) {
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

    const jobId = `train-project-${projectId}-dataset-${datasetId}`;

    const existingJob = await this.trainingQueue.getJob(jobId);

    if (existingJob) {
      const state = await existingJob.getState();

      if (
        state === 'waiting' ||
        state === 'active' ||
        state === 'delayed'
      ) {
        throw new ConflictException(
          'Training is already in progress for this dataset',
        );
      }
      await existingJob.remove();
    }

    const modelNames = [
      'logistic_regression',
      'random_forest',
      'xgboost',
    ];

    const experiments = [];

    for (const model of modelNames) {
      const experiment = await db.orm.public.Experiment.create({
        name: `${model} - ${dataset.name}`,
        model,
        status: 'PENDING',

        configJson: {
          problemType: dataset.problemType,
          targetColumn: dataset.targetColumn,

          model: {
            name: model,
          },
        },

        projectId,
        datasetId,
      });

      experiments.push(experiment);
    }

    const job = await this.trainingQueue.add(
      'train-dataset',
      {
        projectId,
        datasetId,
        experimentIds: experiments.map(
          (experiment) => experiment.id,
        ),
      },
      {
        jobId,

        removeOnComplete: false,
        removeOnFail: false,
      },
    );

    return {
      message: 'Training job queued',
      jobId: job.id,
      datasetId,
      projectId,

      experimentIds: experiments.map(
        (experiment) => experiment.id,
      ),

      status: 'QUEUED',
    };
  }

  async getTrainingJobStatus(
    projectId: number,
    datasetId: number,
    jobId: string,
  ) {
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

    const job = await this.trainingQueue.getJob(jobId);

    if (!job) {
      throw new NotFoundException('Training job not found');
    }

    const state = await job.getState();

    let status:
      | 'QUEUED'
      | 'ACTIVE'
      | 'COMPLETED'
      | 'FAILED';

    switch (state) {
      case 'waiting':
      case 'delayed':
        status = 'QUEUED';
        break;

      case 'active':
        status = 'ACTIVE';
        break;

      case 'completed':
        status = 'COMPLETED';
        break;

      case 'failed':
        status = 'FAILED';
        break;

      default:
        status = 'QUEUED';
    }

    return {
      jobId: job.id,
      datasetId,
      projectId,
      status,
      progress: job.progress,
      failedReason: job.failedReason ?? null,
      finishedOn: job.finishedOn
        ? new Date(job.finishedOn)
        : null,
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