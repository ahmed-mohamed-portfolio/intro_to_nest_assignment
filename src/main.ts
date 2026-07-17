import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      stopAtFirstError: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.use(cookieParser())

  app.enableCors({
    origin: ["http://localhost:4200"],
    credentials: true
  })

  const configService = app.get(ConfigService);
  const port = configService.get<number>('SERVER_PORT', 8000);

  await app.listen(port, () => {
    console.log(`server run on port ${port}`);
  });
}
bootstrap().catch((error) => {
  console.log(error);
});
