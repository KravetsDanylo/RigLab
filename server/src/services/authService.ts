import bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import type { AuthResponseDto, UserDto } from '@riglab/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/appError.js';
import { signAuthToken } from '../utils/jwt.js';
import { PUBLIC_USER_SELECT, toUserDto } from '../utils/mappers.js';
import type { LoginBody, RegisterBody } from '../validators/authValidators.js';

export async function registerUser(input: RegisterBody): Promise<AuthResponseDto> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw AppError.conflict(
      'Користувач із такою електронною поштою вже зареєстрований.',
      undefined,
      'EMAIL_ALREADY_EXISTS',
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const created = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      name: input.name,
      phone: input.phone && input.phone.length > 0 ? input.phone : null,
      role: UserRole.USER,
    },
    select: PUBLIC_USER_SELECT,
  });

  const user = toUserDto(created);
  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return { token, user };
}

export async function loginUser(input: LoginBody): Promise<AuthResponseDto> {
  const found = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...PUBLIC_USER_SELECT,
      passwordHash: true,
    },
  });

  if (!found) {
    throw AppError.unauthorized('Невірна електронна пошта або пароль.');
  }

  const valid = await bcrypt.compare(input.password, found.passwordHash);
  if (!valid) {
    throw AppError.unauthorized('Невірна електронна пошта або пароль.');
  }

  const user = toUserDto(found);
  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return { token, user };
}

export async function getCurrentUser(userId: string): Promise<UserDto> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PUBLIC_USER_SELECT,
  });

  if (!user) {
    throw AppError.unauthorized('Обліковий запис не знайдено.');
  }

  return toUserDto(user);
}
