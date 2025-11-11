import { FastifyRequest, FastifyReply } from 'fastify';
import { HTTP_STATUS, ERROR_MESSAGES } from '@/config/constants';
import { PrismaClient } from '@prisma/client';
import { JWTPayload } from '@/types/auth.types';

const prisma = new PrismaClient();

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    // Extract access token from cookies
    const accessToken = request.cookies.access_token;

    if (!accessToken) {
      return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
        success: false,
        error: 'No access token provided',
      });
    }

    // Verify JWT token using Fastify JWT plugin
    const decoded = await request.server.jwt.verify<JWTPayload>(accessToken);
    request.user = decoded;

    const user = request.user;

    if (!user?.id) {
      return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
        success: false,
        error: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    // Verify token validity and user state in DB
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { tokenVersion: true, isActive: true },
    });

    if (!dbUser || !dbUser.isActive) {
      return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
        success: false,
        error: 'User not found or inactive',
      });
    }

    // Check if token version matches
    if (user.tokenVersion !== dbUser.tokenVersion) {
      return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
        success: false,
        error: 'Token has been invalidated. Please login again.',
      });
    }

    // Allow request to continue
  } catch (error) {
    return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
      success: false,
      error: ERROR_MESSAGES.UNAUTHORIZED,
    });
  }
}
