import './instrument.js';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { env } from './config/env.js';
import { configureApp } from './setup.js';

async function bootstrap() {
  // bodyParser: false — Better Auth lit lui-même le corps de ses requêtes ; le module le remet pour le reste.
  const app = await NestFactory.create(AppModule, { bodyParser: false, bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app);
  await app.listen(env.PORT, '0.0.0.0');
  app.get(Logger).log(`API Tomodachi prête sur le port ${env.PORT} (${env.NODE_ENV}, ${env.GIT_SHA})`);
}

await bootstrap();
