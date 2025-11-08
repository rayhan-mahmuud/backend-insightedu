import { FastifyReply, FastifyRequest } from 'fastify';
import { ZodType, ZodError } from 'zod';
import { HTTP_STATUS, ERROR_MESSAGES } from '@/config/constants';

export function validateBody(schema: ZodType) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      request.body = schema.parse(request.body);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.code(HTTP_STATUS.UNPROCESSABLE_ENTITY).send({
          success: false,
          error: ERROR_MESSAGES.VALIDATION_ERROR,
          details: error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        });
      }
      throw error;
    }
  };
}

export function validateQuery(schema: ZodType) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      request.query = schema.parse(request.query);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.code(HTTP_STATUS.UNPROCESSABLE_ENTITY).send({
          success: false,
          error: ERROR_MESSAGES.VALIDATION_ERROR,
          details: error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        });
      }
      throw error;
    }
  };
}

export function validateParams(schema: ZodType) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      request.params = schema.parse(request.params);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.code(HTTP_STATUS.UNPROCESSABLE_ENTITY).send({
          success: false,
          error: ERROR_MESSAGES.VALIDATION_ERROR,
          details: error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        });
      }
      throw error;
    }
  };
}
