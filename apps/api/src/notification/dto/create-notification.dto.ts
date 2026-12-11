import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateNotificationDto {
  @ApiProperty({ example: 'Correção no cálculo de frete' })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({ example: '<p>Corrigimos...</p>' })
  @IsString()
  body: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
