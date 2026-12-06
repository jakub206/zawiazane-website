import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Product as ProductRecord } from '@prisma/client';
import { PrismaService } from 'prisma/prisma.service';
import {
  CreateAdminProductDto,
  UpdateAdminProductDto,
} from './dto/admin-product.dto';

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  private normalizeProduct(product: ProductRecord) {
    return {
      ...product,
      description: product.description ?? '',
      imageUrl: product.imageUrl ?? '',
    };
  }

  async create(data: CreateAdminProductDto) {
    const product = await this.prisma.product.create({
      data: {
        name: data.name.trim(),
        price: data.price,
        quantity: data.quantity,
        description: data.description?.trim() || null,
        imageUrl: data.imageUrl?.trim() || null,
      },
    });

    return this.normalizeProduct(product);
  }

  async findAll() {
    const products = await this.prisma.product.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' },
    });

    return products.map((product) => this.normalizeProduct(product));
  }

  async findAllForAdmin() {
    const products = await this.prisma.product.findMany({
      orderBy: { id: 'desc' },
    });

    return products.map((product) => this.normalizeProduct(product));
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    
    if (!product || !product.isActive) {
      throw new NotFoundException(`Produkt o ID ${id} nie istnieje`);
    }
    
    return this.normalizeProduct(product);
  }

  async update(id: number, data: UpdateAdminProductDto) {
    const product = await this.prisma.product.findUnique({ where: { id } });

    if (!product) throw new NotFoundException(`Produkt o ID ${id} nie istnieje`);

    const updateData: Prisma.ProductUpdateInput = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.price !== undefined) updateData.price = data.price;
    if (data.quantity !== undefined) updateData.quantity = data.quantity;
    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }
    if (data.imageUrl !== undefined) {
      updateData.imageUrl = data.imageUrl?.trim() || null;
    }
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: updateData,
    });

    return this.normalizeProduct(updatedProduct);
  }
  
  async delete(id: number) {
    return this.archive(id);
  }

  async archive(id: number) {
    return this.update(id, { isActive: false });
  }
}