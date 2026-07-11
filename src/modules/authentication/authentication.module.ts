import { ConfigService } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { AuthenticationController } from './authentication.controller';
import { AuthenticationService } from './authentication.service';
import { userModel } from 'src/common/model';
import { userRepository } from 'src/common/repository';
import { createClient } from 'redis';
import { cacheService } from 'src/common/modules/services/cache.service';

@Module({
  imports: [userModel],
  controllers: [AuthenticationController],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: async (configService: ConfigService) => {
        const client = createClient({
          url: configService.get<string>('REDIS_URL'), // or your VPS URL
        });

        client.on('error', (err) => console.error('Redis Client Error', err));

        await client.connect();
        console.log('✅ Redis connected');

        return client;
      },
      inject: [ConfigService],
    },
    AuthenticationService,
    userRepository,
    cacheService,
  ],
  exports: ['REDIS_CLIENT'],
})
export class AuthenticationModule {}
