import { Controller, Get, HttpCode, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@ApiCookieAuth()
@UseGuards(JwtAuthGuard)
@ApiResponse({ status: 401, description: 'Não autenticado' })
@Controller('orders')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post(':id/checkout')
  @HttpCode(200)
  @ApiResponse({ status: 200, description: '{ checkoutUrl } (reaproveita uma sessão ainda aberta)' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado' })
  @ApiResponse({ status: 409, description: 'Pedido já pago' })
  checkout(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.payments.createCheckout(user.id, id);
  }

  @Get(':id/payment')
  @ApiResponse({ status: 200, description: '{ status, checkoutUrl }' })
  @ApiResponse({ status: 404, description: 'Pedido ou pagamento não encontrado' })
  getPayment(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.payments.getPaymentStatus(user.id, id);
  }
}
