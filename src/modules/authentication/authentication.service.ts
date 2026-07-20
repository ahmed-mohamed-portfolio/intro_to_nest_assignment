import { ConfigService } from '@nestjs/config';
import { TokenService } from './../../common/modules/security/token.service';
import { securityService } from './../../common/modules/security/security.service';
import { EmailService } from './../../common/modules/services/email.service';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { signinDto, signupDto } from './dto/authentication.dto';
import { IUser } from 'src/common/interfaces';
import { userRepository } from 'src/common/repository';
import { cacheService } from 'src/common/modules/services/cache.service';
import EventEmitter from 'events';
import { ProviderEnum, RoleEnum } from 'src/common/enums';
import { OAuth2Client } from 'google-auth-library';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: userRepository,
    private readonly redis: cacheService,
    private readonly emailService: EmailService,
    private readonly securityService: securityService,
    private readonly tokenService: TokenService,
    private readonly configService: ConfigService
  ) { }

  async signup(body: signupDto): Promise<IUser> {
    const checkUserExist = await this.userRepository.findOne({
      email: body.email,
    });

    console.log('checkUserExist', checkUserExist);

    if (checkUserExist) {
      throw new ConflictException('email exist');
    }
    const users = await this.userRepository.create(body);
    // users.password = ' ';

    // this.redis.set({ key: 'test', value: 'testvalue', ttl: 30 * 60 });

    let verifyEmailEvent = new EventEmitter();

    //? send gmail verify code
    verifyEmailEvent.on('verifyEmail', async (data) => {
      let { userId, email } = data;

      let code = Math.floor(Math.random() * 10000)
        .toString()
        .padStart(4, '0');

      try {
        await this.redis.set({
          key: `OTP::${userId}`,
          value: await this.securityService.generateHash({ plaintext: code }),
          ttl: 5 * 60,
        });

        await this.emailService.sendEmail({
          to: email,
          subject: 'verify your email',
          html: this.emailService.verifyEmailTemplate(code),
        });
      } catch (error) {
        throw new BadRequestException('problem in send verification code');
      }
    });

    verifyEmailEvent.emit('verifyEmail', { userId: users._id, email: body.email });

    return users.toJSON();
  }

  async login(data: signinDto, issuer: string) {
    let { email, password } = data;
    let existUser = await this.userRepository.findOne({ email, provider: ProviderEnum.system });
    console.log('existUser', existUser);

    if (existUser) {
      let isMatched = await this.securityService.compareHash({ plaintext: password, cipherText: existUser.password });

      if (isMatched) {
        let { accessToken, refreshToken } = await this.tokenService.generateToken(existUser, issuer);
        return { existUser, accessToken, refreshToken };
      }
    }

    throw new NotFoundException('user not found');
  }

  async VerifyGoogleAccount(idToken: string) {
    const client = new OAuth2Client()
    const ticket = await client.verifyIdToken({
      idToken,
      /*
         https://console.cloud.google.com/auth/clients?project=c45learnloginbygmail&pli=1
      */
      audience: this.configService.get<string>('GMAIL_CLIENT_ID')
    })
    const payload = ticket.getPayload()
    if (!payload) {
      throw new BadRequestException("bad payload")
    }
    if (!payload.email_verified) {
      throw new BadRequestException("fail to verify by google")
    }

    return payload
  }

  async loginWithGmail(idToken: string, issuer: string) {
    const payload = await this.VerifyGoogleAccount(idToken)

    const user = await this.userRepository.findOne({ email: payload.email })
    console.log("user", user);

    if (!user) {
      throw new NotFoundException("not registered account")
    }

    if (!user.confirmEmail) {
      throw new BadRequestException("email not confirmed")
    }

    let { accessToken, refreshToken } = await this.tokenService.generateToken(user, issuer)

    let data = { user, accessToken, refreshToken }
    return { message: "user logged in successfully", status: 200, data }
  }

  async signupWithGmail(idToken: string, issuer: string) {

    const payload = await this.VerifyGoogleAccount(idToken)

    // console.log("payload", payload);

    if (!payload.email) {
      throw new BadRequestException("Google account has no email")
    }
    const checkExist = await this.userRepository.findOne({ email: payload.email })

    if (checkExist) {
      if (checkExist.provider == ProviderEnum.system && checkExist.confirmEmail == false) {
        await this.userRepository.findOneAndUpdate({ email: payload.email }, { confirmEmail: true })
      }

      return this.loginWithGmail(idToken, issuer)
    }


    const user = await this.userRepository.create({
      firstName: payload.given_name,
      lastName: payload.family_name,
      email: payload.email,
      profilePic: payload.picture,
      confirmEmail: true,
      provider: ProviderEnum.google,
      role: RoleEnum.user
    })
    let { accessToken, refreshToken } = await this.tokenService.generateToken(user, issuer)

    let data = { user, accessToken, refreshToken }

    return { message: "user added", status: 201, data }
  }



  async logOut(userId: string, jti: string) {

    let addToken = await this.redis.set({
      key: `RevokeToken::${userId}::${jti}`,
      value: jti,
      ttl: 31536000
    })


    if (!addToken) {
      throw new BadRequestException("cant add token")
    }

    return addToken

  }

}
