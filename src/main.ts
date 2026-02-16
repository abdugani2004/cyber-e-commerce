import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  app.use(
    helmet({
      crossOriginResourcePolicy: false, 
    }),
  );

  app.use(
    rateLimit({
      windowMs: 60 * 1000, 
      max: 120, 
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  
  app.enableCors({
    origin: true,
    credentials: true,
  });

  
  app.useGlobalFilters(new HttpExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Cyber E-commerce API')
    .setDescription('Backend APIs for cyber e-commerce app')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(` API running: http://localhost:${port}/api`);
  console.log(` Swagger:    http://localhost:${port}/api/docs`);
}

bootstrap();
