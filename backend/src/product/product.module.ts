import { Module } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { AuthModule } from '../auth/auth.module';
import { AdminProductController } from './admin-product.controller';

@Module({
  imports: [AuthModule],
  controllers: [ProductController, AdminProductController],
  providers: [ProductService],
})
export class ProductModule {}
