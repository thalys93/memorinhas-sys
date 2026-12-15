import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class PreviewEmailTemplateDto {
  @ApiPropertyOptional({
    description:
      'Variáveis para substituir os valores de exemplo do template.',
    example: { customerName: 'Maria Silva' },
  })
  @IsOptional()
  @IsObject()
  vars?: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Assunto em edição (preview antes de salvar).',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  subject?: string;

  @ApiPropertyOptional({
    description: 'Corpo HTML em edição (preview antes de salvar).',
  })
  @IsOptional()
  @IsString()
  body?: string;
}
