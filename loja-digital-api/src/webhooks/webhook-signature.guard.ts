import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const signature = req.headers['x-signature'];
    const rawBody: Buffer | undefined = req.rawBody;
    if (typeof signature !== 'string' || !rawBody) {
      throw new UnauthorizedException('Assinatura inválida');
    }
    const expected = createHmac('sha256', this.config.get<string>('WEBHOOK_SECRET')!).update(rawBody).digest();
    const received = Buffer.from(signature, 'hex');
    // timingSafeEqual throws on different lengths, so compare lengths first.
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      throw new UnauthorizedException('Assinatura inválida');
    }
    return true;
  }
}
