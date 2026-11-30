import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import Stripe from 'stripe';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json(exception.getResponse());
      return;
    }

    if (exception instanceof Stripe.errors.StripeError) {
      const isClientError = typeof exception.statusCode === 'number' && exception.statusCode >= 400 && exception.statusCode < 500;
      const status = isClientError ? (exception.statusCode as number) : HttpStatus.BAD_GATEWAY;
      this.logger.error(`Stripe error (${exception.type}): ${exception.message}`, exception.stack);
      response.status(status).json({ statusCode: status, message: 'Erro ao processar pagamento. Tente novamente.' });
      return;
    }

    this.logger.error(exception instanceof Error ? exception.stack : exception);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Erro interno inesperado',
    });
  }
}
