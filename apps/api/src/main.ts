import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe, RequestMethod } from '@nestjs/common';
import { json } from 'express';
import { appConfig } from './config/app.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const version = appConfig.apiVersion;

  const swaggerConfig = new DocumentBuilder()
    .setTitle(appConfig.apiTitle)
    .setDescription(appConfig.swaggerDescription)
    .setVersion(version)
    .addApiKey({ type: 'apiKey', name: 'Authorization', in: 'header' }, 'key')
    .setBasePath(`/api/${version}`)
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  document.paths = Object.keys(document.paths).reduce(
    (acc, path) => {
      acc[`/api/${version}${path}`] = document.paths[path];
      return acc;
    },
    {} as typeof document.paths,
  );

  SwaggerModule.setup(`api/${version}`, app, document, {
    jsonDocumentUrl: `api/${version}/openapi.json`,
    useGlobalPrefix: true,
  });

  app.setGlobalPrefix(`api/${version}`, {
    exclude: [
      { path: 'p/:id', method: RequestMethod.GET },
      { path: 'sitemap.xml', method: RequestMethod.GET },
    ],
  });

  // Atrás do Cloudflare Tunnel o socket vem de 127.0.0.1; confiar no primeiro
  // proxy faz o rate limit por IP usar o IP real do cliente.
  const httpAdapter = app.getHttpAdapter().getInstance() as {
    set: (setting: string, value: unknown) => void;
  };
  httpAdapter.set('trust proxy', 1);

  app.enableCors({
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Origin',
      'X-Requested-With',
    ],
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.use(
    json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    }),
  );

  await app.listen(appConfig.port, '0.0.0.0');
}
void bootstrap();
