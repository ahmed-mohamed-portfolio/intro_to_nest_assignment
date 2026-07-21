
import { MiddlewareConsumer, Module, RequestMethod } from '@nestjs/common';
import { AuthenticationController } from './authentication.controller';
import { AuthenticationService } from './authentication.service';
import { EmailService } from 'src/common/modules/services/email.service';
import { securityService } from 'src/common/modules/security/security.service';
import { LangMiddleware } from 'src/common/middleware/lang/lang.middleware';

@Module({
  imports: [],
  controllers: [AuthenticationController],
  providers: [

    AuthenticationService,
    EmailService,
    securityService,

  ],
  exports: [],
})
export class AuthenticationModule {

  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(LangMiddleware)
      // .forRoutes('users');
      .forRoutes({ path: "/users/signin", method: RequestMethod.POST })
  }

}
