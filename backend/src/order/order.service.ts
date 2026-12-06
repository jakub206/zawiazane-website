import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import {
  CreateOrderDto,
  OrderDeliveryMethod,
} from './dto/create-order.dto';
import { Prisma, Status } from '@prisma/client';
import {
  AdminOrderFilterDto,
  UpdateAdminOrderDto,
} from './dto/admin-order.dto';

@Injectable()
export class OrderService {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateOrderDto) {

    // User validation: check if user in database
    if (data.userId) {
      const userExists = await this.prisma.user.findUnique({ where: { id: data.userId } });
      if (!userExists) throw new NotFoundException(`User with ID ${data.userId} does not exist.`);
    }

    const requestedQuantityByProduct = new Map<number, number>();
    for (const item of data.items) {
      requestedQuantityByProduct.set(
        item.productId,
        (requestedQuantityByProduct.get(item.productId) ?? 0) + item.quantity,
      );
    }

    const productIds = [...requestedQuantityByProduct.keys()];

    // Take all products from the database that match the productIds
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException('One or more products do not exist in the database.');
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    let totalAmount = 0;

    // Check if the quantity of each product in the order is available in stock
    for (const [productId, requestedQuantity] of requestedQuantityByProduct) {
      const product = productMap.get(productId);
      if (!product) continue;

      if (product.quantity < requestedQuantity) {
        throw new BadRequestException(
          `Not enough stock for product ID ${productId}. Available: ${product.quantity}, requested: ${requestedQuantity}.`,
        );
      }

      totalAmount += product.price * requestedQuantity;
    }

    // Create the order and update the product quantities in a transaction
    return this.prisma.$transaction(async (tx) => {

      // Update product quantities
      for (const [productId, requestedQuantity] of requestedQuantityByProduct) {
        const product = productMap.get(productId)!;
        const updateResult = await tx.product.updateMany({
          where: {
            id: productId,
            quantity: { gte: requestedQuantity },
          },
          data: { quantity: { decrement: requestedQuantity } },
        });

        if (updateResult.count !== 1) {
          throw new BadRequestException(
            `Not enough stock for product ID ${productId}. Available: ${product.quantity}, requested: ${requestedQuantity}.`,
          );
        }
      }

      // Create the order with items and user information
      return tx.order.create({
        data: {
          amount: Number(totalAmount.toFixed(2)),
          status: Status.OCZEKIWANIE_NA_PLATNOSC,
          userId: data.userId ?? null,
          customerName: data.customer?.name ?? null,
          customerSurname: data.customer?.surname ?? null,
          customerEmail: data.customer?.email ?? null,
          customerPhone: data.customer?.phone ?? null,
          deliveryMethod:
            data.customer?.deliveryMethod ?? OrderDeliveryMethod.HOME_DELIVERY,
          shippingStreet: data.customer?.street ?? null,
          shippingPostalCode: data.customer?.postalCode ?? null,
          shippingCity: data.customer?.city ?? null,
          parcelLockerCode: data.customer?.parcelLockerCode ?? null,
          items: {
            create: data.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: productMap.get(item.productId)!.price, // Get the price from the productMap
            })),
          },
        },
        include: {
          items: {
            include: { product: true },
          },
          user: {
            select: { id: true, name: true, surname: true, email: true },
          },
        },
      });
    });
  }

  findAll() {
    return this.prisma.order.findMany({
      include: {
        items: { include: { product: true } },
        user: { select: { id: true, name: true, surname: true, email: true } },
      },
    });
  }

  findForUser(userId: number) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { id: 'desc' },
      include: {
        items: { include: { product: true } },
      },
    });
  }

  findForAdmin(filters: AdminOrderFilterDto) {
    const where: Prisma.OrderWhereInput = {};
    if (filters.status) where.status = filters.status;
    if (filters.deliveryMethod) {
      where.deliveryMethod = filters.deliveryMethod;
    }

    const search = filters.search?.trim();
    if (search) {
      const orderId = Number(search);
      where.OR = [
        ...(Number.isInteger(orderId) && orderId > 0 ? [{ id: orderId }] : []),
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerSurname: { contains: search, mode: 'insensitive' } },
        { customerEmail: { contains: search, mode: 'insensitive' } },
        { customerPhone: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.order.findMany({
      where,
      orderBy: { id: 'desc' },
      include: {
        items: { include: { product: true } },
        user: { select: { id: true, name: true, surname: true, email: true } },
      },
    });
  }

  async updateForAdmin(id: number, data: UpdateAdminOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!order) throw new NotFoundException(`Order with ID ${id} does not exist.`);

      const updateData: Prisma.OrderUncheckedUpdateInput = {};
      if (data.status !== undefined) updateData.status = data.status;
      if (data.customerName !== undefined) {
        updateData.customerName = data.customerName;
      }
      if (data.customerSurname !== undefined) {
        updateData.customerSurname = data.customerSurname;
      }
      if (data.customerEmail !== undefined) {
        updateData.customerEmail = data.customerEmail;
      }
      if (data.customerPhone !== undefined) {
        updateData.customerPhone = data.customerPhone;
      }
      if (data.deliveryMethod !== undefined) {
        updateData.deliveryMethod = data.deliveryMethod;
      }
      if (data.shippingStreet !== undefined) {
        updateData.shippingStreet = data.shippingStreet;
      }
      if (data.shippingPostalCode !== undefined) {
        updateData.shippingPostalCode = data.shippingPostalCode;
      }
      if (data.shippingCity !== undefined) {
        updateData.shippingCity = data.shippingCity;
      }
      if (data.parcelLockerCode !== undefined) {
        updateData.parcelLockerCode = data.parcelLockerCode;
      }

      if (data.items !== undefined) {
        const previousQuantity = new Map<number, number>();
        for (const item of order.items) {
          previousQuantity.set(
            item.productId,
            (previousQuantity.get(item.productId) ?? 0) + item.quantity,
          );
        }

        const nextQuantity = new Map<number, number>();
        for (const item of data.items) {
          nextQuantity.set(
            item.productId,
            (nextQuantity.get(item.productId) ?? 0) + item.quantity,
          );
        }

        const productIds = [...nextQuantity.keys()];
        const products = await tx.product.findMany({
          where: { id: { in: productIds } },
        });
        if (products.length !== productIds.length) {
          throw new BadRequestException(
            'One or more selected products do not exist.',
          );
        }

        const productMap = new Map(products.map((product) => [product.id, product]));
        const allProductIds = new Set([
          ...previousQuantity.keys(),
          ...nextQuantity.keys(),
        ]);
        for (const productId of allProductIds) {
          const quantityDelta =
            (nextQuantity.get(productId) ?? 0) -
            (previousQuantity.get(productId) ?? 0);

          if (quantityDelta > 0) {
            const result = await tx.product.updateMany({
              where: {
                id: productId,
                quantity: { gte: quantityDelta },
              },
              data: { quantity: { decrement: quantityDelta } },
            });
            if (result.count !== 1) {
              const product = productMap.get(productId);
              throw new BadRequestException(
                `Not enough stock for ${product?.name ?? `product ID ${productId}`}.`,
              );
            }
          } else if (quantityDelta < 0) {
            await tx.product.update({
              where: { id: productId },
              data: { quantity: { increment: -quantityDelta } },
            });
          }
        }

        const previousPrice = new Map(
          order.items.map((item) => [item.productId, item.price]),
        );
        let total = 0;
        const orderItems = data.items.map((item) => {
          const price =
            previousPrice.get(item.productId) ??
            productMap.get(item.productId)!.price;
          total += price * item.quantity;
          return {
            orderId: id,
            productId: item.productId,
            quantity: item.quantity,
            price,
          };
        });

        await tx.orderItem.deleteMany({ where: { orderId: id } });
        await tx.orderItem.createMany({ data: orderItems });
        updateData.amount = Number(total.toFixed(2));
      }

      return tx.order.update({
        where: { id },
        data: updateData,
        include: {
          items: { include: { product: true } },
          user: { select: { id: true, name: true, surname: true, email: true } },
        },
      });
    });
  }

  async deleteForAdmin(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!order) throw new NotFoundException(`Order with ID ${id} does not exist.`);

      const quantities = new Map<number, number>();
      for (const item of order.items) {
        quantities.set(
          item.productId,
          (quantities.get(item.productId) ?? 0) + item.quantity,
        );
      }

      for (const [productId, quantity] of quantities) {
        await tx.product.update({
          where: { id: productId },
          data: { quantity: { increment: quantity } },
        });
      }

      return tx.order.delete({ where: { id } });
    });
  }

  async findOne(id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        user: { select: { id: true, name: true, surname: true, email: true } },
      },
    });

    if (!order) throw new NotFoundException(`Order with ID ${id} does not exist.`);
    return order;
  }

  async updateStatus(id: number, status: Status) {
    const order = await this.prisma.order.findUnique({ where: { id } });

    if (!order) throw new NotFoundException(`Order with ID ${id} does not exist.`);
    
    return this.prisma.order.update({ where: { id }, data: { status } });
  }

  async delete(id: number) {
    const order = await this.prisma.order.findUnique({ where: { id } });

    if (!order) throw new NotFoundException(`Order with ID ${id} does not exist.`);
    
    return this.prisma.order.delete({ where: { id } });
  }
}