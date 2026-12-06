import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../auth/admin.guard';
import { AuthGuard } from '../auth/auth.guard';
import {
  AdminOrderFilterDto,
  UpdateAdminOrderDto,
} from './dto/admin-order.dto';
import { OrderService } from './order.service';

@ApiTags('Admin orders')
@Controller('admin/orders')
@UseGuards(AuthGuard, AdminGuard)
export class AdminOrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get()
  @ApiOperation({ summary: 'List and filter orders for administrators' })
  findAll(@Query() filters: AdminOrderFilterDto) {
    return this.orderService.findForAdmin(filters);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit an order and reconcile stock' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() update: UpdateAdminOrderDto,
  ) {
    return this.orderService.updateForAdmin(id, update);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an order and restore stock' })
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.orderService.deleteForAdmin(id);
  }
}
