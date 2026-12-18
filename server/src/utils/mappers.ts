import type {
  Category,
  Order,
  OrderItem,
  Product,
  Review,
  SavedBuild,
  SavedBuildItem,
  User,
} from '@prisma/client';
import type {
  BuildPurpose,
  CategorySlug,
  DeliveryMethod,
  OrderDto,
  OrderStatus,
  PaymentMethod,
  ProductDto,
  ProductSpecs,
  ReviewDto,
  SavedBuildDto,
  UserDto,
  UserRole,
} from '@riglab/shared';

export type PublicUserRecord = Pick<User, 'id' | 'email' | 'name' | 'phone' | 'role' | 'createdAt'>;

export const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  phone: true,
  role: true,
  createdAt: true,
} as const;

export function toUserDto(user: PublicUserRecord): UserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role as UserRole,
    createdAt: user.createdAt.toISOString(),
  };
}

export type ProductWithCategory = Product & {
  category: Pick<Category, 'id' | 'slug' | 'nameUk'>;
};

export function toProductDto(product: ProductWithCategory): ProductDto {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    brand: product.brand,
    categoryId: product.categoryId,
    categorySlug: product.category.slug as CategorySlug,
    categoryNameUk: product.category.nameUk,
    price: product.price,
    stock: product.stock,
    tdpWatts: product.tdpWatts,
    performanceScore: product.performanceScore,
    rating: product.rating,
    reviewsCount: product.reviewsCount,
    imageUrl: product.imageUrl,
    description: product.description,
    specs: product.specs as unknown as ProductSpecs,
    isActive: product.isActive,
    createdAt: product.createdAt.toISOString(),
  };
}

export type ReviewWithUser = Review & {
  user: Pick<User, 'name'>;
};

export function toReviewDto(review: ReviewWithUser): ReviewDto {
  return {
    id: review.id,
    productId: review.productId,
    userId: review.userId,
    userName: review.user.name,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt.toISOString(),
  };
}

export type SavedBuildWithItems = SavedBuild & {
  items: (SavedBuildItem & { product: ProductWithCategory })[];
};

export function toSavedBuildDto(build: SavedBuildWithItems): SavedBuildDto {
  return {
    id: build.id,
    name: build.name,
    purpose: build.purpose as BuildPurpose,
    totalPrice: build.totalPrice,
    estimatedWattage: build.estimatedWattage,
    isCompatible: build.isCompatible,
    createdAt: build.createdAt.toISOString(),
    updatedAt: build.updatedAt.toISOString(),
    items: build.items.map((item) => ({
      id: item.id,
      slot: item.slot as CategorySlug,
      quantity: item.quantity,
      product: toProductDto(item.product),
    })),
  };
}

export type OrderWithItems = Order & {
  items: OrderItem[];
};

export function toOrderDto(order: OrderWithItems, guestAccessToken?: string): OrderDto {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    deliveryMethod: order.deliveryMethod as DeliveryMethod,
    deliveryAddress: order.deliveryAddress,
    paymentMethod: order.paymentMethod as PaymentMethod,
    includeAssembly: order.includeAssembly,
    assemblyFee: order.assemblyFee,
    subtotal: order.subtotal,
    totalAmount: order.totalAmount,
    status: order.status as OrderStatus,
    notes: order.notes,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productNameSnapshot: item.productNameSnapshot,
      skuSnapshot: item.skuSnapshot,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
    })),
    ...(guestAccessToken ? { guestAccessToken } : {}),
  };
}
