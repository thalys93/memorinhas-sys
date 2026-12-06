import {
  IsEmail,
  Matches,
  IsString,
  MinLength,
} from 'class-validator';
import { RegExHelper } from 'src/helpers/regex.helper';
import { messagesHelper } from 'src/helpers/messages.helper';

export class ResetPasswordDto {
  @Matches(RegExHelper.email, { message: messagesHelper.emailMessage })
  @IsEmail()
  email: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'api.errors.code' })
  code: string;

  @Matches(RegExHelper.password, { message: messagesHelper.passwordMessages })
  @IsString()
  @MinLength(8)
  password: string;
}
