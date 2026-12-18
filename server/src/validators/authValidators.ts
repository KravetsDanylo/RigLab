import { z } from 'zod';

export const registerBodySchema = z.object({
  name: z
    .string({ required_error: 'Вкажіть ім’я та прізвище' })
    .trim()
    .min(2, 'Ім’я має містити щонайменше 2 символи')
    .max(100, 'Ім’я занадто довге'),
  email: z
    .string({ required_error: 'Вкажіть електронну пошту' })
    .trim()
    .toLowerCase()
    .email('Некоректний формат електронної пошти'),
  password: z
    .string({ required_error: 'Вкажіть пароль' })
    .min(6, 'Пароль має містити щонайменше 6 символів')
    .max(128, 'Пароль занадто довгий'),
  phone: z
    .string()
    .trim()
    .min(7, 'Некоректний номер телефону')
    .max(25, 'Номер телефону занадто довгий')
    .optional()
    .or(z.literal('')),
});

export const loginBodySchema = z.object({
  email: z
    .string({ required_error: 'Вкажіть електронну пошту' })
    .trim()
    .toLowerCase()
    .email('Некоректний формат електронної пошти'),
  password: z.string({ required_error: 'Вкажіть пароль' }).min(1, 'Вкажіть пароль'),
});

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
