import { Global, Module } from '@nestjs/common';
import { realtimeProvider } from '../config/env.js';
import { RealtimeAccess } from './realtime.access.js';
import { RealtimeController } from './realtime.controller.js';
import { RealtimeGateway } from './realtime.gateway.js';
import { RealtimeService } from './realtime.service.js';

// La passerelle socket.io n'existe que sur un serveur permanent ; en serverless, Ably la remplace.
const gateway = realtimeProvider() === 'socketio' ? [RealtimeGateway] : [];

@Global()
@Module({
  controllers: [RealtimeController],
  providers: [RealtimeService, RealtimeAccess, ...gateway],
  exports: [RealtimeService],
})
export class RealtimeModule {}
