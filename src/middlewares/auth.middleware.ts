import { FastifyRequest, FastifyReply } from 'fastify';
import { HTTP_STATUS, ERROR_MESSAGES } from '@/config/constants';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    // Verify JWT token
    await request.jwtVerify();

    const user = request.user;

    if (!user?.id) {
      return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
        success: false,
        error: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    // Verify token version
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
  } catch (error) {
    return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
      success: false,
      error: ERROR_MESSAGES.UNAUTHORIZED,
    });
  }
}
