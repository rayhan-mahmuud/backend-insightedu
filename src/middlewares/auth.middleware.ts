import { FastifyReply, FastifyRequest } from 'fastify';
import { HTTP_STATUS, ERROR_MESSAGES } from '@/config/constants';
import logger from '@/utils/logger';

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    logger.error(err, 'Authentication failed:');
    return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
      success: false,
      error: ERROR_MESSAGES.UNAUTHORIZED,
    });
  }
}

export async function optionalAuth(request: FastifyRequest, _reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    // Continue without authentication
    request.user = null as any;
  }
}
