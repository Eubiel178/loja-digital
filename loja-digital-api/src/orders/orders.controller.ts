import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiCookieAuth()
@UseGuards(JwtAuthGuard)
@ApiResponse({ status: 401, description: 'Não autenticado' })
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @ApiResponse({ status: 201, description: '{ id, productId, status: "pending" }' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.id, dto.productId);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Pedidos do usuário, mais recentes primeiro' })
  findMine(@CurrentUser() user: AuthUser) {
    return this.orders.findByUser(user.id);
  }
}
