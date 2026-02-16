import { Role } from '@prisma/client';

export type JwtPayload = {
  sub: string; // userId
  role: Role;
  type: 'ACCESS' | 'TEMP';
};
