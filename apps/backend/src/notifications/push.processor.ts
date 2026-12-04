import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { PushService, type PushJob } from './push.service.js';

export const PUSH_QUEUE = 'push';

@Processor(PUSH_QUEUE)
export class PushProcessor extends WorkerHost {
  constructor(private readonly push: PushService) {
    super();
  }

  async process(job: Job<PushJob>) {
    await this.push.send(job.data);
  }
}
