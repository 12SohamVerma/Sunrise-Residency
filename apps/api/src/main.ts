import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);

  app.enableCors({ origin: config.get<string>('WEB_ORIGIN') });
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  app.useGlobalFilters(new HttpExceptionFilter());

  const port = config.get<number>('PORT') ?? 4000;
  await app.listen(port);
  Logger.log(`SocietyOS API listening on port ${port}`, 'Bootstrap');
}

bootstrap();
