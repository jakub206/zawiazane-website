import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../auth/admin.guard';
import { AuthGuard } from '../auth/auth.guard';
import {
  CreateAdminProductDto,
  UpdateAdminProductDto,
} from './dto/admin-product.dto';
import { ProductService } from './product.service';

@ApiTags('Admin products')
@Controller('admin/products')
@UseGuards(AuthGuard, AdminGuard)
export class AdminProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  @ApiOperation({ summary: 'List all products for administrators' })
  findAll() {
    return this.productService.findAllForAdmin();
  }

  @Post()
  @ApiOperation({ summary: 'Create a product' })
  create(@Body() data: CreateAdminProductDto) {
    return this.productService.create(data);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit or restore a product' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateAdminProductDto,
  ) {
    return this.productService.update(id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove a product from the public catalog' })
  archive(@Param('id', ParseIntPipe) id: number) {
    return this.productService.archive(id);
  }
}
