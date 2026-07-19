import { Injectable, NestMiddleware } from '@nestjs/common';

@Injectable()
export class LangMiddleware implements NestMiddleware {
  use(req: any, res: any, next: () => void) {

    console.log("===================================");

    next();
  }
}
