import { ArgumentsHost, ConflictException, HttpStatus } from '@nestjs/common';
import Stripe from 'stripe';
import { AllExceptionsFilter } from './all-exceptions.filter';

function fakeResponse() {
  const res = { status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  return res;
}

function fakeHost(res: ReturnType<typeof fakeResponse>): ArgumentsHost {
  return { switchToHttp: () => ({ getResponse: () => res, getRequest: () => ({}) }) } as unknown as ArgumentsHost;
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  it('repassa um HttpException com o status e o corpo originais', () => {
    const res = fakeResponse();
    const exception = new ConflictException('Pedido já pago');

    filter.catch(exception, fakeHost(res));

    expect(res.status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(res.json).toHaveBeenCalledWith(exception.getResponse());
  });

  it('mapeia um erro 4xx da Stripe pro statusCode original, com mensagem genérica', () => {
    const res = fakeResponse();
    const exception = new Stripe.errors.StripeInvalidRequestError({
      type: 'invalid_request_error',
      message: 'id inválido',
      statusCode: 400,
    });

    filter.catch(exception, fakeHost(res));

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ statusCode: 400, message: 'Erro ao processar pagamento. Tente novamente.' });
  });

  it('mapeia um erro da Stripe sem statusCode 4xx (ex.: falha de conexão) pra 502', () => {
    const res = fakeResponse();
    const exception = new Stripe.errors.StripeConnectionError({ message: 'timeout' });

    filter.catch(exception, fakeHost(res));

    expect(res.status).toHaveBeenCalledWith(HttpStatus.BAD_GATEWAY);
    expect(res.json).toHaveBeenCalledWith({
      statusCode: HttpStatus.BAD_GATEWAY,
      message: 'Erro ao processar pagamento. Tente novamente.',
    });
  });

  it('mapeia qualquer outro erro inesperado pra 500 genérico', () => {
    const res = fakeResponse();

    filter.catch(new Error('boom'), fakeHost(res));

    expect(res.status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(res.json).toHaveBeenCalledWith({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Erro interno inesperado',
    });
  });
});
