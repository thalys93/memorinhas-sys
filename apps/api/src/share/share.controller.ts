import { Controller, Get, Header, Param, Req } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { appConfig } from 'src/config/app.config';
import { ShareService } from './share.service';

@ApiTags('Share')
@Controller()
export class ShareController {
  constructor(private readonly shareService: ShareService) {}

  @Get('p/:id')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=300')
  @ApiOperation({ summary: 'Página de compartilhamento com preview OG do produto' })
  @ApiParam({ name: 'id', type: String })
  share(@Param('id') id: string, @Req() req: Request): Promise<string> {
    const baseUrl =
      appConfig.publicApiUrl || `${req.protocol}://${req.get('host') ?? ''}`;
    return this.shareService.renderProductShare(id, baseUrl);
  }

  @Get('sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=3600')
  @ApiOperation({ summary: 'Sitemap XML com rotas estáticas e produtos ativos' })
  sitemap(): Promise<string> {
    return this.shareService.renderSitemap();
  }
}
