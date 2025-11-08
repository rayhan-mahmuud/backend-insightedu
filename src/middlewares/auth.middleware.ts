import { FastifyRequest, FastifyReply } from 'fastify';
import { HTTP_STATUS, ERROR_MESSAGES } from '@/config/constants';

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    // Verify JWT token - this populates request.user automatically
    await request.jwtVerify();

    // request.user is now properly typed as FastifyJWT['user']
    // No need for additional type assertions or transformations
  } catch (error) {
    return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
      success: false,
      error: ERROR_MESSAGES.UNAUTHORIZED,
    });
  }
}
