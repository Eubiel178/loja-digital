import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiProperty, ApiResponse, ApiTags } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';
import { OrdersService } from '../orders/orders.service';
import { WebhookSignatureGuard } from './webhook-signature.guard';

class PaymentWebhookDto {
  @ApiProperty({ example: 1 })
  @IsInt({ message: 'orderId deve ser um número inteiro' })
  @IsPositive({ message: 'orderId deve ser positivo' })
  orderId: number;
}

@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly orders: OrdersService) {}

  // Guard runs before the validation pipe, so a bad signature is 401 even with a bad body.
  @Post('payment')
  @HttpCode(200)
  @UseGuards(WebhookSignatureGuard)
  @ApiHeader({ name: 'x-signature', description: 'HMAC-SHA256 hex do corpo bruto com WEBHOOK_SECRET' })
  @ApiResponse({ status: 200, description: '{ ok: true } (idempotente)' })
  @ApiResponse({ status: 400, description: 'Corpo inválido' })
  @ApiResponse({ status: 401, description: 'Assinatura inválida' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado' })
  async payment(@Body() dto: PaymentWebhookDto) {
    await this.orders.markPaid(dto.orderId);
    return { ok: true };
  }
}
