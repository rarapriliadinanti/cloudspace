
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from '../src/app.module.js';

const appPromise = (async () => {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: config.get<string>(
      'FRONTEND_URL',
      'http://localhost:3000',
    ),
  });

  await app.init();

  return app.getHttpAdapter().getInstance();
})();

export default async function handler(req: any, res: any) {
  const server = await appPromise;
  return server(req, res);
}
