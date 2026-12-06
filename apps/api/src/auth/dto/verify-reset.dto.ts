import { IsEmail, IsString, Matches } from 'class-validator';
import { RegExHelper } from 'src/helpers/regex.helper';
import { messagesHelper } from 'src/helpers/messages.helper';

export class VerifyResetDto {
  @Matches(RegExHelper.email, { message: messagesHelper.emailMessage })
  @IsEmail()
  email: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'api.errors.code' })
  code: string;
}
