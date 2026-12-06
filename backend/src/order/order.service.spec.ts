import { Test, TestingModule } from '@nestjs/testing';
import { OrderService } from './order.service';
import { PrismaService } from 'prisma/prisma.service';

const transactionMock = {
  product: {
    findMany: jest.fn(),
    updateMany: jest.fn(),
    update: jest.fn(),
  },
  order: {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  orderItem: { deleteMany: jest.fn(), createMany: jest.fn() },
};

const prismaMock = {
  user: { findUnique: jest.fn() },
  product: { findMany: jest.fn() },
  order: { findMany: jest.fn() },
  $transaction: jest.fn(
    async (callback: (tx: typeof transactionMock) => Promise<unknown>) =>
      callback(transactionMock),
  ),
};

describe('OrderService', () => {
  let service: OrderService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [{ provide: PrismaService, useValue: prismaMock }, OrderService],
    }).compile();

    service = module.get<OrderService>(OrderService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns only the user orders, newest first', async () => {
    await service.findForUser(12);

    expect(prismaMock.order.findMany).toHaveBeenCalledWith({
      where: { userId: 12 },
      orderBy: { id: 'desc' },
      include: { items: { include: { product: true } } },
    });
  });

  it('stores the customer details submitted with an order', async () => {
    prismaMock.product.findMany.mockResolvedValue([
      { id: 1, price: 25, quantity: 3 },
    ]);
    transactionMock.product.updateMany.mockResolvedValue({ count: 1 });

    await service.create({
      items: [{ productId: 1, quantity: 2 }],
      customer: {
        name: 'Jan',
        surname: 'Kowalski',
        email: 'jan@example.com',
        phone: '+48123456789',
        street: 'Kwiatowa 12/3',
        postalCode: '00-000',
        city: 'Warszawa',
      },
    });

    expect(transactionMock.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          customerName: 'Jan',
          customerSurname: 'Kowalski',
          customerEmail: 'jan@example.com',
          customerPhone: '+48123456789',
          deliveryMethod: 'HOME_DELIVERY',
          shippingStreet: 'Kwiatowa 12/3',
          shippingPostalCode: '00-000',
          shippingCity: 'Warszawa',
          parcelLockerCode: null,
        }),
      }),
    );
    expect(transactionMock.product.updateMany).toHaveBeenCalledWith({
      where: { id: 1, quantity: { gte: 2 } },
      data: { quantity: { decrement: 2 } },
    });
  });

  it('rejects an order if stock changed before the transaction decrement', async () => {
    prismaMock.product.findMany.mockResolvedValue([
      { id: 1, price: 25, quantity: 3 },
    ]);
    transactionMock.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.create({
        items: [{ productId: 1, quantity: 1 }],
      }),
    ).rejects.toThrow('Not enough stock for product ID 1.');

    expect(transactionMock.order.create).not.toHaveBeenCalled();
  });

  it('updates order items and reconciles stock while preserving existing prices', async () => {
    transactionMock.order.findUnique.mockResolvedValue({
      items: [{ productId: 1, quantity: 2, price: 10 }],
    });
    transactionMock.product.findMany.mockResolvedValue([
      { id: 1, name: 'Produkt', price: 15, quantity: 5 },
    ]);
    transactionMock.product.updateMany.mockResolvedValue({ count: 1 });

    await service.updateForAdmin(7, {
      items: [{ productId: 1, quantity: 3 }],
    });

    expect(transactionMock.product.updateMany).toHaveBeenCalledWith({
      where: { id: 1, quantity: { gte: 1 } },
      data: { quantity: { decrement: 1 } },
    });
    expect(transactionMock.orderItem.createMany).toHaveBeenCalledWith({
      data: [{ orderId: 7, productId: 1, quantity: 3, price: 10 }],
    });
    expect(transactionMock.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 7 },
        data: { amount: 30 },
      }),
    );
  });

  it('restores stock when an administrator deletes an order', async () => {
    transactionMock.order.findUnique.mockResolvedValue({
      items: [
        { productId: 1, quantity: 2 },
        { productId: 1, quantity: 3 },
        { productId: 2, quantity: 1 },
      ],
    });

    await service.deleteForAdmin(7);

    expect(transactionMock.product.update).toHaveBeenCalledTimes(2);
    expect(transactionMock.product.update).toHaveBeenNthCalledWith(1, {
      where: { id: 1 },
      data: { quantity: { increment: 5 } },
    });
    expect(transactionMock.product.update).toHaveBeenNthCalledWith(2, {
      where: { id: 2 },
      data: { quantity: { increment: 1 } },
    });
    expect(transactionMock.order.delete).toHaveBeenCalledWith({
      where: { id: 7 },
    });
  });
});
