import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OgImageService } from './og-image.service';
import { GenerateOgImageDto } from './dto/generate-og-image.dto';

@ApiTags('OG Image')
@Controller('og-image')
export class OgImageController {
  constructor(private readonly ogImageService: OgImageService) {}

  @Post('generate')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate OG image for products or pages' })
  async generate(@Body() dto: GenerateOgImageDto): Promise<{ url: string }> {
    const url = await this.ogImageService.generate(dto);
    return { url };
  }

  @Post('public/generate')
  @ApiOperation({ summary: 'Generate OG image (public endpoint for share previews)' })
  async generatePublic(@Body() dto: GenerateOgImageDto): Promise<{ url: string }> {
    const url = await this.ogImageService.generate(dto);
    return { url };
  }
}
