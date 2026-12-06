import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { PrismaService } from 'prisma/prisma.service';

const prismaMock = {
  product: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
};

describe('ProductService', () => {
  let service: ProductService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        { provide: PrismaService, useValue: prismaMock },
        ProductService,
      ],
    }).compile();

    service = module.get<ProductService>(ProductService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('only lists active products in the public catalog', async () => {
    prismaMock.product.findMany.mockResolvedValue([]);

    await service.findAll();

    expect(prismaMock.product.findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      orderBy: { id: 'asc' },
    });
  });

  it('creates a normalized product with optional fields stored as null', async () => {
    prismaMock.product.create.mockResolvedValue({
      id: 8,
      name: 'Nowy produkt',
      price: 49.99,
      quantity: 3,
      description: null,
      imageUrl: null,
      isActive: true,
    });

    const result = await service.create({
      name: '  Nowy produkt  ',
      price: 49.99,
      quantity: 3,
      description: null,
      imageUrl: null,
    });

    expect(prismaMock.product.create).toHaveBeenCalledWith({
      data: {
        name: 'Nowy produkt',
        price: 49.99,
        quantity: 3,
        description: null,
        imageUrl: null,
      },
    });
    expect(result.description).toBe('');
    expect(result.imageUrl).toBe('');
    expect(result.isActive).toBe(true);
  });

  it('removes products from the public catalog without deleting order history', async () => {
    prismaMock.product.findUnique.mockResolvedValue({
      id: 8,
      name: 'Produkt',
      price: 49.99,
      quantity: 3,
      description: null,
      imageUrl: null,
      isActive: true,
    });
    prismaMock.product.update.mockResolvedValue({
      id: 8,
      name: 'Produkt',
      price: 49.99,
      quantity: 3,
      description: null,
      imageUrl: null,
      isActive: false,
    });

    await service.archive(8);

    expect(prismaMock.product.update).toHaveBeenCalledWith({
      where: { id: 8 },
      data: { isActive: false },
    });
  });
});
