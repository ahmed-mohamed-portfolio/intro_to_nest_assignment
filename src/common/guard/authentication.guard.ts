import { Reflector } from '@nestjs/core';
import { BadRequestException, CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Observable } from 'rxjs';
import { TokenService } from '../modules/security/token.service';
import { userRepository } from '../repository';
import { cacheService } from '../modules/services/cache.service';
import { JwtPayload } from 'jsonwebtoken';


declare global {
  namespace Express {
    interface Request {
      userId: string,
      jti: string
    }
  }
}

@Injectable()
export class AuthenticationGuard implements CanActivate {

  constructor(private readonly tokenService: TokenService
    , private readonly userRepository: userRepository
    , private readonly cacheService: cacheService
    , private readonly reflector: Reflector
  ) { }
  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {



    console.log(context.getType(), context.getHandler(), context.getClass());
    console.log('reflector', this.reflector.getAllAndOverride<string>('tokenType', [context.getHandler(), context.getClass()]));

    if (context.getType() == 'http') {

      let req = context.switchToHttp().getRequest()
      console.log("req.cookies.accessToken", req.cookies.accessToken);

      if (!req.cookies.accessToken) {
        throw new UnauthorizedException("un authorized")
      }

      let decodedData = this.tokenService.decodeToken(req.cookies.accessToken) as JwtPayload
      if (!decodedData.iat || !decodedData.id || !decodedData.jti) {
        throw new BadRequestException('bad decodedData')
      }

      let user = await this.userRepository.findById(decodedData.id)

      if (Math.floor(new Date(user.credentialsUpdatedAt).getTime() / 1000) > decodedData.iat) {
        throw new BadRequestException('invalid token22')
      }


      req.userId = decodedData.id
      req.jti = decodedData.jti

      let blocked_Token = await this.cacheService.get(`RevokeToken::${req.userId}::${req.jti}`)
      if (blocked_Token) {
        throw new BadRequestException('invalid token (blocked 1)')
      }


    }


    return true;
  }
}
