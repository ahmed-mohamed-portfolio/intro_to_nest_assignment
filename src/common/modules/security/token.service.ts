import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { userRepository } from 'src/common/repository';
import { JwtPayload } from './../../../../node_modules/@types/jsonwebtoken/index.d';
import { BadRequestException, Injectable } from '@nestjs/common';
import { cacheService } from '../services/cache.service';
import { HydratedDocument, ObjectId } from 'mongoose';
import { GenderEnum, ProviderEnum, RoleEnum } from 'src/common/enums';
import crypto from 'node:crypto';
import { IUser } from 'src/common/interfaces';

export interface existuser {
  _id: ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  profileCoverPic?: string[];
  password: string;
  gender?: GenderEnum;
  role?: RoleEnum;
  provider?: ProviderEnum;
  confirmEmail: boolean;
  __v: 0;
}
@Injectable()
export class TokenService {
  private JWT_ADMIN_SIGNATURE: string | undefined;
  private JWT_ADMIN_REFRESH_SIGNATURE: string;
  private JWT_USER_SIGNATURE: string;
  private JWT_USER_REFRESH_SIGNATURE: string;
  constructor(
    private readonly redisService: cacheService,
    private readonly userRepository: userRepository,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {
    this.JWT_ADMIN_SIGNATURE = this.configService.get<string>('JWT_ADMIN_SIGNATURE') as string;
    this.JWT_ADMIN_REFRESH_SIGNATURE = this.configService.get<string>('JWT_ADMIN_REFRESH_SIGNATURE') as string;
    this.JWT_USER_SIGNATURE = this.configService.get<string>('JWT_USER_SIGNATURE') as string;
    this.JWT_USER_REFRESH_SIGNATURE = this.configService.get<string>('JWT_USER_REFRESH_SIGNATURE') as string;
  }

  async generateToken(existUser: HydratedDocument<IUser>, issuer: string): Promise<{ accessToken: string; refreshToken: string }> {
    let audience: string | undefined = undefined;
    let signature: string | undefined = undefined;
    let refreshSignature: string | undefined = undefined;

    switch (existUser.role) {
      case RoleEnum.admin:
        signature = this.JWT_ADMIN_SIGNATURE;
        refreshSignature = this.JWT_ADMIN_REFRESH_SIGNATURE;
        audience = 'Admin';
        break;

      case RoleEnum.user:
        signature = this.JWT_USER_SIGNATURE;
        refreshSignature = this.JWT_USER_REFRESH_SIGNATURE;
        audience = 'User';
        break;
    }

    let jwtid: string = crypto.randomBytes(10).toString('hex');

    if (!signature) {
      throw new BadRequestException('bad signature');
    }
    //!i put it for test 1m
    let accessToken = await this.jwtService.signAsync(
      { id: existUser._id, firstName: existUser.firstName, lastName: existUser.lastName, email: existUser.email },
      { secret: signature, expiresIn: '1m', issuer, audience, jwtid },
    );

    if (!refreshSignature) {
      throw new BadRequestException('bad signature');
    }
    let refreshToken = await this.jwtService.signAsync(
      { id: existUser._id, firstName: existUser.firstName, lastName: existUser.lastName, email: existUser.email },
      {
        secret: refreshSignature,

        expiresIn: '1y',
        audience,
        jwtid,
      },
    );

    return { accessToken, refreshToken };
  }

  decodeToken(token: string): string | JwtPayload {
    let decoded = this.jwtService.decode(token) as JwtPayload;

    let signature: string | undefined = undefined;
    if (!decoded) {
      throw new BadRequestException('invalid decoded');
    }

    if (!signature) {
      throw new BadRequestException('invalid signature');
    }
    switch (decoded.aud) {
      case 'Admin':
        signature = this.JWT_ADMIN_SIGNATURE;
        break;

      default:
        signature = this.JWT_USER_SIGNATURE;
        break;
    }

    let decodedData: string | JwtPayload = this.jwtService.verifyAsync(token, { secret: signature });

    return decodedData;
  }

  async decodeRefreshToken(token: string): Promise<JwtPayload> {
    const splitToken = token.startsWith('Bearer ') ? token.split(' ')[1] : token;

    let decoded = this.jwtService.decode(splitToken) as JwtPayload;

    let refreshSignature: string | undefined = undefined;
    if (!decoded) {
      throw new BadRequestException('invalid token');
    }
    switch (decoded.aud) {
      case 'Admin':
        refreshSignature = this.JWT_ADMIN_REFRESH_SIGNATURE;
        break;

      default:
        refreshSignature = this.JWT_USER_REFRESH_SIGNATURE;
        break;
    }

    let decodedData = this.jwtService.verifyAsync(token, { secret: refreshSignature }) as JwtPayload;

    let user = await this.userRepository.findById(decodedData.id);

    if (!decodedData.iat) {
      throw new BadRequestException('no decodedData.iat');
    }
    if (Math.floor(new Date(user.credentialsUpdatedAt).getTime() / 1000) > decodedData.iat) {
      throw new BadRequestException('invalid token22');
    }

    let blocked_Token = await this.redisService.get(`RevokeToken::${decodedData.id}::${decodedData.jti}`);
    if (blocked_Token !== null) {
      throw new BadRequestException('invalid token (blocked 2)');
    }

    return decodedData;
  }
}
