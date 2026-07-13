import { ConfigService } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { AuthenticationController } from './authentication.controller';
import { AuthenticationService } from './authentication.service';
import { userModel } from 'src/common/model';
import { userRepository } from 'src/common/repository';
import { createClient } from 'redis';
import { cacheService } from 'src/common/modules/services/cache.service';
import { EmailService } from 'src/common/modules/services/email.service';
import { securityService } from 'src/common/modules/security/security.service';
import { JwtService } from '@nestjs/jwt';
import { TokenService } from 'src/common/modules/security/token.service';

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
    EmailService,
    securityService,
    JwtService,
    TokenService,
  ],
  exports: ['REDIS_CLIENT'],
})
export class AuthenticationModule {}
