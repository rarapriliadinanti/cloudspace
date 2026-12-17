
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';

import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: config.get<string>(
      'FRONTEND_URL',
      'http://localhost:3000',
    ),
  });

  const port = config.get<number>('PORT', 3001);

  await app.listen(port, '0.0.0.0');

  console.log(
    `Backend berjalan di http://localhost:${port}`,
  );
}

bootstrap();
