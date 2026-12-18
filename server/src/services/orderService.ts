import { DeliveryMethod, OrderStatus, PaymentMethod, type Prisma } from '@prisma/client';
import { ASSEMBLY_FEE_UAH, type OrderDto, type UserRole } from '@riglab/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/appError.js';
import { signGuestOrderToken, verifyGuestOrderToken } from '../utils/jwt.js';
import { toOrderDto } from '../utils/mappers.js';
import type { CreateOrderBody } from '../validators/orderValidators.js';

async function generateOrderNumber(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `RL-${year}-`;

  const latest = await tx.order.findFirst({
    where: {
      orderNumber: { startsWith: prefix },
    },
    orderBy: { orderNumber: 'desc' },
    select: { orderNumber: true },
  });

  let nextSeq = 1;
  if (latest) {
    const suffix = latest.orderNumber.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      nextSeq = parsed + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

export async function createOrder(
  input: CreateOrderBody,
  userId?: string,
): Promise<OrderDto> {
  // Aggregate duplicate productIds safely
  const qtyByProductId = new Map<string, number>();
  for (const item of input.items) {
    qtyByProductId.set(item.productId, (qtyByProductId.get(item.productId) ?? 0) + item.quantity);
  }
  const productIds = Array.from(qtyByProductId.keys());

  const createdOrder = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const [productId, requestedQty] of qtyByProductId.entries()) {
      const product = productMap.get(productId);
      if (!product || !product.isActive) {
        throw AppError.badRequest(
          'Один із обраних товарів недоступний для замовлення.',
          { productId },
          'PRODUCT_UNAVAILABLE',
        );
      }

      if (product.stock < requestedQty) {
        throw AppError.conflict(
          `Недостатньо товару «${product.name}» на складі (доступно: ${product.stock} шт., запитано: ${requestedQty} шт.).`,
          { productId, available: product.stock, requested: requestedQty },
          'INSUFFICIENT_STOCK',
        );
      }

      const updated = await tx.product.updateMany({
        where: {
          id: productId,
          stock: { gte: requestedQty },
        },
        data: {
          stock: { decrement: requestedQty },
        },
      });

      if (updated.count !== 1) {
        throw AppError.conflict(
          `Товар «${product.name}» щойно закінчився на складі. Оновіть кошик.`,
          { productId },
          'INSUFFICIENT_STOCK',
        );
      }
    }

    let subtotal = 0;
    const orderItemsData = Array.from(qtyByProductId.entries()).map(([productId, quantity]) => {
      const product = productMap.get(productId)!;
      subtotal += product.price * quantity;
      return {
        productId: product.id,
        productNameSnapshot: product.name,
        skuSnapshot: product.sku,
        unitPrice: product.price,
        quantity,
      };
    });

    const assemblyFee = input.includeAssembly ? ASSEMBLY_FEE_UAH : 0;
    const totalAmount = subtotal + assemblyFee;
    const orderNumber = await generateOrderNumber(tx);

    return tx.order.create({
      data: {
        orderNumber,
        userId: userId ?? null,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        deliveryMethod: input.deliveryMethod as DeliveryMethod,
        deliveryAddress: input.deliveryAddress,
        paymentMethod: input.paymentMethod as PaymentMethod,
        includeAssembly: input.includeAssembly,
        assemblyFee,
        subtotal,
        totalAmount,
        status: OrderStatus.NEW,
        notes: input.notes && input.notes.length > 0 ? input.notes : null,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
      },
    });
  });

  const guestToken = signGuestOrderToken(createdOrder.id, createdOrder.orderNumber);
  return toOrderDto(createdOrder, guestToken);
}

export async function listUserOrders(userId: string): Promise<OrderDto[]> {
  const orders = await prisma.order.findMany({
    where: { userId },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  return orders.map((order) => toOrderDto(order));
}

export async function getOrderById(
  orderId: string,
  requester?: { id: string; role: UserRole },
  guestToken?: string,
): Promise<OrderDto> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    throw AppError.notFound('Замовлення не знайдено.');
  }

  const isAdmin = requester?.role === 'ADMIN';
  const isOwner = Boolean(requester && order.userId && order.userId === requester.id);
  const hasValidGuestToken = Boolean(guestToken && verifyGuestOrderToken(guestToken, order.id));

  if (!isAdmin && !isOwner && !hasValidGuestToken) {
    if (!requester) {
      throw AppError.unauthorized('Потрібна авторизація або токен доступу до накладної.');
    }
    throw AppError.forbidden('У вас немає доступу до перегляду цього замовлення.');
  }

  return toOrderDto(order);
}
