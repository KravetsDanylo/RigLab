import jwt, { type SignOptions } from 'jsonwebtoken';
import type { UserRole } from '@riglab/shared';
import { env } from '../config/env.js';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export interface GuestOrderTokenPayload {
  type: 'guest_order';
  orderId: string;
  orderNumber: string;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  if (typeof decoded !== 'object' || decoded === null || !('sub' in decoded) || !('role' in decoded)) {
    throw new Error('Invalid token payload');
  }
  return decoded as AuthTokenPayload;
}

export function signGuestOrderToken(orderId: string, orderNumber: string): string {
  const payload: GuestOrderTokenPayload = {
    type: 'guest_order',
    orderId,
    orderNumber,
  };
  return jwt.sign(payload, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '30d' });
}

export function verifyGuestOrderToken(token: string, expectedOrderId: string): boolean {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof decoded !== 'object' || decoded === null) {
      return false;
    }
    const payload = decoded as Partial<GuestOrderTokenPayload>;
    return payload.type === 'guest_order' && payload.orderId === expectedOrderId;
  } catch {
    return false;
  }
}
