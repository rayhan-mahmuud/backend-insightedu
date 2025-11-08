import { FastifyReply } from 'fastify';
import { AuthenticatedRequest } from '@/types';
import { UserRole } from '@prisma/client';
import { HTTP_STATUS, ERROR_MESSAGES, CONSTANTS } from '@/config/constants';

export function authorize(...allowedRoles: UserRole[]) {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const user = request.user;

    if (!user) {
      return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
        success: false,
        error: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    if (!allowedRoles.includes(user.role)) {
      return reply.code(HTTP_STATUS.FORBIDDEN).send({
        success: false,
        error: ERROR_MESSAGES.FORBIDDEN,
      });
    }
  };
}

export function checkPermission(permission: string) {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const user = request.user;

    if (!user) {
      return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
        success: false,
        error: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    const userPermissions: string[] = Array.from(
      CONSTANTS.PERMISSIONS[user.role as keyof typeof CONSTANTS.PERMISSIONS] || []
    );

    const hasPermission =
      userPermissions.includes('manage:all') || userPermissions.includes(permission);

    if (!hasPermission) {
      return reply.code(HTTP_STATUS.FORBIDDEN).send({
        success: false,
        error: ERROR_MESSAGES.FORBIDDEN,
      });
    }
  };
}

export function isSelfOrAdmin(idParam: string = 'id') {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const user = request.user;
    const resourceId = (request.params as any)[idParam];

    if (!user) {
      return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
        success: false,
        error: ERROR_MESSAGES.UNAUTHORIZED,
      });
    }

    const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(user.role);
    const isSelf =
      user.id === resourceId ||
      user.employeeId === resourceId ||
      user.clientId === resourceId;

    if (!isAdmin && !isSelf) {
      return reply.code(HTTP_STATUS.FORBIDDEN).send({
        success: false,
        error: ERROR_MESSAGES.FORBIDDEN,
      });
    }
  };
}
