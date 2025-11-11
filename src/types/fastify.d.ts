import '@fastify/jwt';
import { UserRole } from '@prisma/client';
import { JWTPayload } from './auth.types';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JWTPayload;
    user: JWTPayload;
  }
}
