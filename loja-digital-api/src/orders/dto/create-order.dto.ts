import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';

export class CreateOrderDto {
  @ApiProperty({ example: 1 })
  @IsInt({ message: 'productId deve ser um número inteiro' })
  @IsPositive({ message: 'productId deve ser positivo' })
  productId: number;
}
