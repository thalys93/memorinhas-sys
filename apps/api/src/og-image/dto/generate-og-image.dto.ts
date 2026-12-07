import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class GenerateOgImageDto {
  @ApiProperty({
    example: 'Polaroid Convencional 9x7',
    description: 'Título do produto ou página',
  })
  @IsString()
  @MaxLength(100)
  title: string;

  @ApiPropertyOptional({
    example: '29.90',
    description: 'Preço do produto (opcional)',
  })
  @IsOptional()
  @IsNumber()
  price?: number;

  @ApiProperty({
    example: 'https://example.com/image.jpg',
    description: 'URL da imagem do produto (pode ser URL do S3)',
  })
  @IsUrl()
  @IsString()
  productImageUrl: string;

  @ApiPropertyOptional({
    example: 'Memorinhas',
    description: 'Nome da loja/marca',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  storeName?: string;

  @ApiPropertyOptional({
    example: 'Saiba Mais',
    description: 'Texto do botão CTA',
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  ctaText?: string;
}
