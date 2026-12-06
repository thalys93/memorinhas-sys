import {
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { RegExHelper } from 'src/helpers/regex.helper';
import { messagesHelper } from 'src/helpers/messages.helper';

export class ChangePasswordDto {
  @IsOptional()
  @IsString()
  currentPassword?: string;

  @Matches(RegExHelper.password, { message: messagesHelper.passwordMessages })
  @IsString()
  @MinLength(8)
  password: string;
}
