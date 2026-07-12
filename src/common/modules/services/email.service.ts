import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import Mail from 'nodemailer/lib/mailer';
import { Injectable } from '@nestjs/common';

@Injectable()
export class EmailService {
  private NODEMAILER_APP_EMAIL: string;
  private NODEMAILER_APP_PASSWORD: string;

  constructor(private configService: ConfigService) {
    this.NODEMAILER_APP_EMAIL = this.configService.get<string>('NODEMAILER_APP_EMAIL') as string;
    this.NODEMAILER_APP_PASSWORD = this.configService.get<string>('NODEMAILER_APP_PASSWORD') as string;
  }

  // Send an email using async/await
  async sendEmail({ to, subject, html }: Mail.Options): Promise<void> {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: this.NODEMAILER_APP_EMAIL,
        pass: this.NODEMAILER_APP_PASSWORD,
      },
    });

    const info = await transporter.sendMail({
      from: `"SocialMedia App" <${this.configService.get<string>('NODEMAILER_APP_EMAIL')}>`,
      to,
      subject,
      html,
    });

    console.log('Message sent:', info.messageId);
  }

  verifyEmailTemplate = (code: string) => {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8" />
        <style>
            body {
                font-family: Arial, sans-serif;
                background-color: #f4f4f4;
                padding: 20px;
            }
            .container {
                max-width: 500px;
                margin: auto;
                background: #ffffff;
                padding: 30px;
                border-radius: 10px;
                text-align: center;
            }
            .code {
                font-size: 32px;
                font-weight: bold;
                letter-spacing: 5px;
                margin: 20px 0;
                color: #4CAF50;
            }
            .footer {
                margin-top: 20px;
                font-size: 12px;
                color: #888;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h2>Email Verification</h2>
            <p>Please use the following code to verify your email:</p>
            <div class="code">${code}</div>
            <p>This code will expire in 5 minutes.</p>
            <div class="footer">
                If you didn’t request this, you can ignore this email.
            </div>
        </div>
    </body>
    </html>
    `;
  };
}
