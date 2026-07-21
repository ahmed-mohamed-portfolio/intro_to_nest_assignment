


import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createClient } from "redis";
import { userModel } from "../model";
import { userRepository } from "../repository";
import { cacheService } from "../modules/services/cache.service";
import { JwtService } from "@nestjs/jwt";
import { TokenService } from "../modules/security/token.service";




@Global()
@Module({
    imports: [userModel],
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

        userRepository,
        cacheService,
        JwtService,
        TokenService
    ],
    exports: ['REDIS_CLIENT',
        userRepository,
        cacheService,
        JwtService,
        TokenService
    ],
})

export class shardAuthModule {

}