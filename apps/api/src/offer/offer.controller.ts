import {
  Body,
  Controller,
  Delete,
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
import type { AuthUser } from 'src/auth/interfaces/auth-user.interface';
import { ADMIN_ROLES, SHOPKEEPER_ROLES } from 'src/enums/RoleGroups';
import { Methods } from 'src/enums/Methods';
import { PaginationHelper } from 'src/helpers/utils';
import { User } from 'src/security/auth-user.decorator';
import { RolesDecorator } from 'src/security/roles.decorator';
import { RolesGuard } from 'src/security/roles.guard';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { OfferService } from './offer.service';

@ApiTags('Offer Protected Routes')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('/auth/offers')
export class OfferController {
  constructor(private readonly offerService: OfferService) {}

  @Get('')
  @HttpCode(200)
  @RolesDecorator(...ADMIN_ROLES, ...SHOPKEEPER_ROLES)
  @ApiOperation({ summary: 'Listar ofertas da loja' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @User() authUser: AuthUser,
    @PaginationHelper() { page, limit }: { page: number; limit: number },
  ) {
    return this.offerService.paginate(authUser, {
      page,
      limit,
      route: '/auth/offers',
    });
  }

  @Get(':id')
  @HttpCode(200)
  @RolesDecorator(...ADMIN_ROLES, ...SHOPKEEPER_ROLES)
  @ApiOperation({ summary: 'Buscar oferta por ID' })
  @ApiParam({ name: 'id', type: String })
  findOne(@Param('id') id: string, @User() authUser: AuthUser) {
    return this.offerService.findOne(id, authUser);
  }

  @Post(`${Methods.CREATE}`)
  @HttpCode(201)
  @RolesDecorator(...ADMIN_ROLES, ...SHOPKEEPER_ROLES)
  @ApiOperation({ summary: 'Criar oferta' })
  create(@Body() dto: CreateOfferDto, @User() authUser: AuthUser) {
    return this.offerService.create(dto, authUser);
  }

  @Patch(`${Methods.UPDATE}/:id`)
  @HttpCode(202)
  @RolesDecorator(...ADMIN_ROLES, ...SHOPKEEPER_ROLES)
  @ApiOperation({ summary: 'Atualizar oferta' })
  @ApiParam({ name: 'id', type: String })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateOfferDto,
    @User() authUser: AuthUser,
  ) {
    return this.offerService.update(id, dto, authUser);
  }

  @Delete(`${Methods.DELETE}/:id`)
  @HttpCode(200)
  @RolesDecorator(...ADMIN_ROLES, ...SHOPKEEPER_ROLES)
  @ApiOperation({ summary: 'Remover oferta' })
  @ApiParam({ name: 'id', type: String })
  remove(@Param('id') id: string, @User() authUser: AuthUser) {
    return this.offerService.remove(id, authUser);
  }
}
