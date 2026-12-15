import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsObject, IsOptional } from 'class-validator';

export class SendTestEmailDto {
  @ApiProperty({ example: 'admin@memorinhas.com' })
  @IsEmail({}, { message: 'api.errors.email' })
  to: string;

  @ApiPropertyOptional({
    description: 'Variáveis para substituir os valores de exemplo do template.',
  })
  @IsOptional()
  @IsObject()
  vars?: Record<string, string>;
}
