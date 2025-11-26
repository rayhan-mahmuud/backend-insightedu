import { FastifyInstance } from 'fastify';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { authenticate } from '@/middlewares/auth.middleware';
import { authorize } from '@/middlewares/rbac.middleware';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '@/middlewares/validation.middleware';
import {
  userQuerySchema,
  userIdParamSchema,
  updateUserStatusSchema,
  updateUserEmailSchema,
  resetUserPasswordSchema,
  invalidateUserSessionsSchema,
  bulkUpdateUsersSchema,
  userStatsQuerySchema,
} from './users.schema';
import { UserRole } from '@prisma/client';

export default async function usersRoutes(server: FastifyInstance) {
  const usersService = new UsersService(server.prisma);
  const usersController = new UsersController(usersService);

  // Get all users (with pagination and filters)
  server.get(
    '/',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateQuery(userQuerySchema),
      ],
      schema: {
        tags: ['Users'],
        description: 'Get all users with pagination and filters',
        security: [{ bearerAuth: [] }],
      },
    },
    usersController.getAllUsers.bind(usersController)
  );

  // Get user statistics
  server.get(
    '/stats',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateQuery(userStatsQuerySchema),
      ],
      schema: {
        tags: ['Users'],
        description: 'Get user statistics',
        security: [{ bearerAuth: [] }],
      },
    },
    usersController.getUserStats.bind(usersController)
  );

  // Get user by ID
  server.get(
    '/:id',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateParams(userIdParamSchema),
      ],
      schema: {
        tags: ['Users'],
        description: 'Get user by ID',
        security: [{ bearerAuth: [] }],
      },
    },
    usersController.getUserById.bind(usersController)
  );

  // Update user status (activate/deactivate)
  server.patch(
    '/:id/status',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateParams(userIdParamSchema),
        validateBody(updateUserStatusSchema),
      ],
      schema: {
        tags: ['Users'],
        description: 'Update user status (activate/deactivate)',
        security: [{ bearerAuth: [] }],
      },
    },
    usersController.updateUserStatus.bind(usersController)
  );

  // Update user email
  server.patch(
    '/:id/email',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateParams(userIdParamSchema),
        validateBody(updateUserEmailSchema),
      ],
      schema: {
        tags: ['Users'],
        description: 'Update user email',
        security: [{ bearerAuth: [] }],
      },
    },
    usersController.updateUserEmail.bind(usersController)
  );

  // Reset user password (admin action)
  server.post(
    '/:id/reset-password',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateParams(userIdParamSchema),
        validateBody(resetUserPasswordSchema),
      ],
      schema: {
        tags: ['Users'],
        description: 'Reset user password (admin action)',
        security: [{ bearerAuth: [] }],
      },
    },
    usersController.resetUserPassword.bind(usersController)
  );

  // Invalidate all user sessions (force logout)
  server.post(
    '/:id/invalidate-sessions',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateParams(userIdParamSchema),
        validateBody(invalidateUserSessionsSchema),
      ],
      schema: {
        tags: ['Users'],
        description: 'Invalidate all user sessions (force logout)',
        security: [{ bearerAuth: [] }],
      },
    },
    usersController.invalidateUserSessions.bind(usersController)
  );

  // Bulk update users
  server.patch(
    '/bulk',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateBody(bulkUpdateUsersSchema),
      ],
      schema: {
        tags: ['Users'],
        description: 'Bulk update multiple users',
        security: [{ bearerAuth: [] }],
      },
    },
    usersController.bulkUpdateUsers.bind(usersController)
  );
}
