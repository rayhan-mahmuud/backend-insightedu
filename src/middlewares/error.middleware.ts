import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import logger from '@/utils/logger';
import { ERROR_MESSAGES, HTTP_STATUS } from '@/config/constants';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
) {
  logger.error(
    {
      error: error.message,
      stack: error.stack,
      url: request.url,
      method: request.method,
    },
    'Error occurred:'
  );

  // Prisma errors
  if (error instanceof PrismaClientKnownRequestError) {
    switch (error.code) {
      case 'P2002':
        return reply.code(HTTP_STATUS.CONFLICT).send({
          success: false,
          error: 'Unique constraint violation',
          details: error.meta,
        });
      case 'P2025':
        return reply.code(HTTP_STATUS.NOT_FOUND).send({
          success: false,
          error: ERROR_MESSAGES.NOT_FOUND,
        });
      case 'P2003':
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: 'Foreign key constraint violation',
        });
      default:
        return reply.code(HTTP_STATUS.INTERNAL_SERVER_ERROR).send({
          success: false,
          error: 'Database error occurred',
        });
    }
  }

  // Validation errors
  if (error.validation) {
    return reply.code(HTTP_STATUS.UNPROCESSABLE_ENTITY).send({
      success: false,
      error: ERROR_MESSAGES.VALIDATION_ERROR,
      details: error.validation,
    });
  }

  // JWT errors
  if (error.message.includes('jwt')) {
    return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
      success: false,
      error: ERROR_MESSAGES.INVALID_TOKEN,
    });
  }

  // Default error
  return reply.code(error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR).send({
    success: false,
    error: error.message || ERROR_MESSAGES.INTERNAL_ERROR,
  });
}
