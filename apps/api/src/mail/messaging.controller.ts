import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { MessagingService } from './messaging.service';
import { UpdateEmailTemplateDto } from './dto/update-email-template.dto';
import { PreviewEmailTemplateDto } from './dto/preview-email-template.dto';
import { SendTestEmailDto } from './dto/send-test-email.dto';
import { RolesGuard } from 'src/security/roles.guard';
import { RolesDecorator } from 'src/security/roles.decorator';
import { ADMIN_ROLES } from 'src/enums/RoleGroups';
import { PaginationHelper } from 'src/helpers/utils';

@ApiTags('Messaging Protected Routes')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('/auth/messaging')
export class MessagingController {
  constructor(private readonly messagingService: MessagingService) {}

  @RolesDecorator(...ADMIN_ROLES)
  @Get('templates')
  @HttpCode(200)
  @ApiOperation({ summary: 'Listar templates de email do sistema' })
  listTemplates() {
    return this.messagingService.listTemplates();
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Get('templates/:key')
  @HttpCode(200)
  @ApiOperation({ summary: 'Buscar template de email por chave' })
  @ApiParam({ name: 'key', type: String })
  findTemplate(@Param('key') key: string) {
    return this.messagingService.findTemplate(key);
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Patch('templates/:key')
  @HttpCode(202)
  @ApiOperation({ summary: 'Atualizar template de email' })
  @ApiParam({ name: 'key', type: String })
  updateTemplate(
    @Param('key') key: string,
    @Body() dto: UpdateEmailTemplateDto,
  ) {
    return this.messagingService.updateTemplate(key, dto);
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Post('templates/:key/reset')
  @HttpCode(200)
  @ApiOperation({ summary: 'Restaurar o template padrão do sistema' })
  @ApiParam({ name: 'key', type: String })
  resetTemplate(@Param('key') key: string) {
    return this.messagingService.resetTemplate(key);
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Post('templates/:key/preview')
  @HttpCode(200)
  @ApiOperation({ summary: 'Renderizar preview do template' })
  @ApiParam({ name: 'key', type: String })
  previewTemplate(
    @Param('key') key: string,
    @Body() dto: PreviewEmailTemplateDto,
  ) {
    return this.messagingService.previewTemplate(key, dto);
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Post('templates/:key/test')
  @HttpCode(200)
  @ApiOperation({ summary: 'Enviar email de teste com o template' })
  @ApiParam({ name: 'key', type: String })
  sendTestEmail(@Param('key') key: string, @Body() dto: SendTestEmailDto) {
    return this.messagingService.sendTestEmail(key, dto);
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Get('logs/summary')
  @HttpCode(200)
  @ApiOperation({ summary: 'Resumo dos emails enviados' })
  logsSummary() {
    return this.messagingService.logsSummary();
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Get('logs')
  @HttpCode(200)
  @ApiOperation({ summary: 'Histórico de emails enviados' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'templateKey', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  listLogs(
    @PaginationHelper() { page, limit }: { page: number; limit: number },
    @Query('status') status?: string,
    @Query('templateKey') templateKey?: string,
    @Query('search') search?: string,
  ) {
    return this.messagingService.paginateLogs({
      page,
      limit,
      status,
      templateKey,
      search,
    });
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Get('logs/:id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Detalhe de um email enviado' })
  @ApiParam({ name: 'id', type: String })
  findLog(@Param('id') id: string) {
    return this.messagingService.findLog(id);
  }
}
