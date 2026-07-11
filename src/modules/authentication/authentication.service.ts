import { ConflictException, Injectable } from '@nestjs/common';
import { signinDto, signupDto } from './dto/authentication.dto';
import { IUser } from 'src/common/interfaces';
import { userRepository } from 'src/common/repository';
import { cacheService } from 'src/common/modules/services/cache.service';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: userRepository,
    private readonly redis: cacheService,
  ) {}

  async signup(body: signupDto): Promise<IUser> {
    const checkUserExist = await this.userRepository.findOne({
      email: body.email,
    });
    if (checkUserExist) {
      throw new ConflictException('email exist');
    }
    const users = await this.userRepository.create(body);
    // users.password = ' ';

    this.redis.set({ key: 'test', value: 'testvalue', ttl: 30 * 60 });
    return users.toJSON();
  }

  signin(body: signinDto) {
    return { message: 'signin done', body };
  }
}
