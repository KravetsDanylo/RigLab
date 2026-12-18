import { z } from 'zod';
import { DELIVERY_METHODS, PAYMENT_METHODS } from '@riglab/shared';

export const createOrderBodySchema = z.object({
  customerName: z
    .string({ required_error: 'Вкажіть ПІБ отримувача' })
    .trim()
    .min(2, 'ПІБ має містити щонайменше 2 символи')
    .max(120),
  customerEmail: z
    .string({ required_error: 'Вкажіть електронну пошту' })
    .trim()
    .toLowerCase()
    .email('Некоректний формат електронної пошти'),
  customerPhone: z
    .string({ required_error: 'Вкажіть номер телефону' })
    .trim()
    .min(7, 'Некоректний номер телефону')
    .max(25),
  deliveryMethod: z.enum(DELIVERY_METHODS, {
    errorMap: () => ({ message: 'Оберіть спосіб доставки' }),
  }),
  deliveryAddress: z
    .string({ required_error: 'Вкажіть адресу або відділення доставки' })
    .trim()
    .min(3, 'Вкажіть коректну адресу доставки')
    .max(300),
  paymentMethod: z.enum(PAYMENT_METHODS, {
    errorMap: () => ({ message: 'Оберіть спосіб оплати' }),
  }),
  includeAssembly: z.boolean().default(false),
  notes: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, 'Некоректний ідентифікатор товару'),
        quantity: z.number().int().min(1, 'Мінімальна кількість — 1').max(50),
      }),
    )
    .min(1, 'Кошик порожній — додайте щонайменше один товар'),
});

export const orderIdParamSchema = z.object({
  id: z.string().min(1, 'Некоректний ідентифікатор замовлення'),
});

export const orderQuerySchema = z.object({
  token: z.string().min(1).optional(),
});

export type CreateOrderBody = z.infer<typeof createOrderBodySchema>;
