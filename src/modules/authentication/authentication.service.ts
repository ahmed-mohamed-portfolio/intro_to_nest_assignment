import { securityService } from './../../common/modules/security/security.service';
import { EmailService } from './../../common/modules/services/email.service';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { signinDto, signupDto } from './dto/authentication.dto';
import { IUser } from 'src/common/interfaces';
import { userRepository } from 'src/common/repository';
import { cacheService } from 'src/common/modules/services/cache.service';
import EventEmitter from 'events';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: userRepository,
    private readonly redis: cacheService,
    private readonly emailService: EmailService,
    private readonly securityService: securityService,
  ) {}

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

  signin(body: signinDto) {
    return { message: 'signin done', body };
  }
}
