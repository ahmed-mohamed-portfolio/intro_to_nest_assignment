import { AuthenticationGuard } from './../../common/guard/authentication.guard';
import { AuthenticationService } from './authentication.service';
import { Body, ConflictException, Controller, Param, Post, Query, Req, Res, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { signinDto, signupDto, signUpWithGmail } from './dto/authentication.dto';
import type { Request, Response } from 'express';

@UsePipes(
  new ValidationPipe({
    stopAtFirstError: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
// @UseGuards(AuthenticationGuard)
@Controller('users')
export class AuthenticationController {
  constructor(private readonly authenticationService: AuthenticationService) { }

  @Post('/signup')
  async signup(
    // @Body('age', ParseIntPipe) age: number,
    // @Body(new CustomValidationPipePipe<signupDto>(signupSchema.body))
    // body: signupDto,

    @Body(
      new ValidationPipe({
        stopAtFirstError: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    Body: signupDto,
    @Query() Query: any,
    @Param() Param: any,
  ) {
    console.log(Body);

    const result = await this.authenticationService.signup(Body);
    return { message: 'done', result };
    // return result;
  }

  @Post('signin')
  login(
    // @Body(new CustomValidationPipePipe<signinDto>(signinSchema.body))
    // body: signinDto,
    @Req() req: Request,
    @Body(
      new ValidationPipe({
        stopAtFirstError: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    Body: signinDto,
  ) {
    console.log(Body);
    let host = `${req.protocol}://${req.host}`;
    const result = this.authenticationService.login(Body, host);
    return result;
  }

  getCookieValue(req: Request, key: string) {
    const cookies = req.headers.cookie
    if (!cookies) {
      return null
    }

    for (const cookie of cookies.split(";")) {
      const [cookieKey, ...cookieValueParts] = cookie.trim().split("=")
      if (cookieKey === key) {
        return decodeURIComponent(cookieValueParts.join("="))
      }
    }

    return null
  }

  @Post('/signup/gmail')
  async signUpWithGmail(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Body() body: signUpWithGmail) {

    //? i used this email ==> ahmed.mohamed.connect@gmail.com

    //req.headers.cookie ==> this dont work till front and back in same domain or local host

    const csrfCookie = this.getCookieValue(req, "g_csrf_token");
    const csrfBody = req.body?.g_csrf_token;

    if (!csrfCookie || !csrfBody || csrfCookie !== csrfBody) {
      throw new ConflictException("Invalid Google CSRF token");
    }

    let host = `${req.protocol}://${req.host}`

    let { message, status, data } = await this.authenticationService.signupWithGmail(body.credential, host)

    res.status(status)
    // if success

    res.cookie("refreshToken", data.refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/"
    })


    res.cookie("accessToken", data.accessToken, {
      httpOnly: false,
      secure: false,
      sameSite: "lax",
      path: "/"
    })

    return res.redirect("http://localhost:4200/timeLine")
  }



  @UseGuards(AuthenticationGuard)
  @Post('/logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.authenticationService.logOut(req.userId, req.jti)



    res.clearCookie("accessToken", {
      httpOnly: false,
      sameSite: 'lax',
      secure: false,
      path: "/"
    });

    res.clearCookie("refreshToken", {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: "/"
    });


    return { message: 'logged out successfully', status: 200 }
  }


  // router.post("/logout", authentication, async (req: Request, res: Response) => {

  //     await authService.logOut(req.userId, req.jti)


  //     res.clearCookie("accessToken", {
  //         httpOnly: false,
  //         sameSite: 'lax',
  //         secure: false,
  //         path: "/"
  //     });

  //     res.clearCookie("refreshToken", {
  //         httpOnly: true,
  //         sameSite: 'lax',
  //         secure: false,
  //         path: "/"
  //     });
  //     return SuccessResponse({ res, message: 'logged out successfully', status: 200 })

  // })


}
