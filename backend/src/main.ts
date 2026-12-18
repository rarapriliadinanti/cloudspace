
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

let serverPromise: Promise<any> | undefined;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  await app.init();

  return app.getHttpAdapter().getInstance();
}

export default async function handler(req: any, res: any) {
  serverPromise ??= bootstrap();

  const server = await serverPromise;

  return server(req, res);
}
