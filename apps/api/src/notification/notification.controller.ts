import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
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
import { NotificationService } from './notification.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { Methods } from 'src/enums/Methods';
import { RolesGuard } from 'src/security/roles.guard';
import { RolesDecorator } from 'src/security/roles.decorator';
import { User } from 'src/security/auth-user.decorator';
import type { AuthUser } from 'src/auth/interfaces/auth-user.interface';
import { ADMIN_ROLES, SHOPKEEPER_ROLES } from 'src/enums/RoleGroups';
import { PaginationHelper } from 'src/helpers/utils';

@ApiTags('Notifications Protected Routes')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('/auth/notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @RolesDecorator(...ADMIN_ROLES)
  @Get('')
  @HttpCode(200)
  @ApiOperation({ summary: 'Listar notificações' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(@PaginationHelper() { page, limit }: { page: number; limit: number }) {
    return this.notificationService.paginate({ page, limit });
  }

  @RolesDecorator(...SHOPKEEPER_ROLES, ...ADMIN_ROLES)
  @Get('feed')
  @HttpCode(200)
  @ApiOperation({ summary: 'Feed de notificações do lojista' })
  findFeed(@User() authUser: AuthUser) {
    return this.notificationService.findFeed(authUser.id);
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Get(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Buscar notificação por ID' })
  @ApiParam({ name: 'id', type: String })
  findOne(@Param('id') id: string) {
    return this.notificationService.findOne(id);
  }

  @RolesDecorator(...SHOPKEEPER_ROLES, ...ADMIN_ROLES)
  @Post('read-all')
  @HttpCode(200)
  @ApiOperation({ summary: 'Marcar todas as notificações como lidas' })
  markAllRead(@User() authUser: AuthUser) {
    return this.notificationService.markAllRead(authUser.id);
  }

  @RolesDecorator(...SHOPKEEPER_ROLES, ...ADMIN_ROLES)
  @Post('read/:id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Marcar notificação como lida' })
  @ApiParam({ name: 'id', type: String })
  markRead(@User() authUser: AuthUser, @Param('id') id: string) {
    return this.notificationService.markRead(authUser.id, id);
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Post(`${Methods.CREATE}`)
  @HttpCode(201)
  @ApiOperation({ summary: 'Criar notificação' })
  create(@Body() dto: CreateNotificationDto) {
    return this.notificationService.create(dto);
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Patch(`${Methods.UPDATE}/:id`)
  @HttpCode(202)
  @ApiOperation({ summary: 'Atualizar notificação' })
  @ApiParam({ name: 'id', type: String })
  update(@Param('id') id: string, @Body() dto: UpdateNotificationDto) {
    return this.notificationService.update(id, dto);
  }

  @RolesDecorator(...ADMIN_ROLES)
  @Delete(`${Methods.DELETE}/:id`)
  @HttpCode(202)
  @ApiOperation({ summary: 'Desativar notificação (soft-delete)' })
  @ApiParam({ name: 'id', type: String })
  remove(@Param('id') id: string) {
    return this.notificationService.softDelete(id);
  }
}
