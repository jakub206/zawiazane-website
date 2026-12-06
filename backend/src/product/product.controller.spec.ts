jest.mock('../auth/auth.guard', () => ({
  AuthGuard: class AuthGuard {},
}));
jest.mock('../auth/admin.guard', () => ({
  AdminGuard: class AdminGuard {},
}));
jest.mock('./dto/update-product.dto', () => ({
  UpdateProductDto: class UpdateProductDto {},
}));

import { Test, TestingModule } from '@nestjs/testing';
import { ProductController } from './product.controller';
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

describe('ProductController', () => {
  let controller: ProductController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        ProductService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    controller = module.get<ProductController>(ProductController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
