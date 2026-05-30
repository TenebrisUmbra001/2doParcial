import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';

export const productService = {
    create: async (data: any) => {
    // Zod ya validó tipos y negativos en la ruta. Aquí solo lógica de BD.
    const { name, sku, price, stock, minStock, categoryName } = data;

    const existingSku = await prisma.product.findUnique({ where: { sku } });
    if (existingSku) throw new AppError('Ya existe un producto con ese SKU', 400);

    return prisma.product.create({
      data: {
        name, sku, price, stock, minStock,
        category: { connectOrCreate: { where: { name: categoryName }, create: { name: categoryName } } }
      },
      include: { category: true }
    });
  },
  getAll: async (categoryId?: number) => {
    const filter: any = {};
    if (categoryId) filter.categoryId = Number(categoryId);
    return prisma.product.findMany({ where: filter, include: { category: true } });
  },
  update: async (id: number, data: any) => {
    if (data.stock !== undefined && data.stock < 0) throw new AppError('El stock no puede ser negativo', 400);
    await prisma.product.findUniqueOrThrow({ where: { id } }).catch(() => { throw new AppError('Producto no encontrado', 404); });
    
    // Si mandan categoría al actualizar, la conectamos/creamos
    const { categoryName, ...productData } = data;
    const updateData: any = productData;
    if (categoryName) {
      updateData.category = {
        connectOrCreate: {
          where: { name: categoryName },
          create: { name: categoryName }
        }
      };
    }

    return prisma.product.update({ where: { id }, data: updateData, include: { category: true } });
  },
  delete: async (id: number) => {
    await prisma.product.findUniqueOrThrow({ where: { id } }).catch(() => { throw new AppError('Producto no encontrado', 404); });
    return prisma.product.delete({ where: { id } });
  },
  getLowStock: async () => {
    const products = await prisma.product.findMany({ include: { category: true } });
    return products.filter((p: { stock: number; minStock: number }) => p.stock <= p.minStock);
  }
};