import '@fastify/jwt';
import { UserRole } from '@prisma/client';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    user: {
      userId: string;
      id: string;
      email: string;
      role: UserRole;
      employeeId?: string;
      clientId?: string;
      type?: 'access' | 'refresh';
      iat?: number;
      exp?: number;
    };
  }
}
