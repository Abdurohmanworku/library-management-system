import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Behind Render's proxy: trust X-Forwarded-For so rate limiting sees the real client IP
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // In production set CLIENT_URL to the deployed frontend (comma-separate several).
  // Without it (local development) any origin is allowed.
  const allowedOrigins = (process.env.CLIENT_URL ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({ origin: allowedOrigins.length > 0 ? allowedOrigins : true });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();