import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const prefix =
    process.env.API_PREFIX ||
    (process.env.NODE_ENV === 'production' ? 'care-api/api' : 'api');
  app.setGlobalPrefix(prefix);
  app.enableCors({
    origin: true,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Care App NestJS API running on http://localhost:${port}/api`);
}

bootstrap();

