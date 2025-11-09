import { FastifyInstance } from 'fastify';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';
import { authenticate } from '@/middlewares/auth.middleware';
import { authorize } from '@/middlewares/rbac.middleware';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '@/middlewares/validation.middleware';
import {
  createExpenseRequestSchema,
  approveExpenseSchema,
  expenseQuerySchema,
  expenseIdParamSchema,
} from './expenses.schema';
import { UserRole } from '@prisma/client';

export default async function expensesRoutes(server: FastifyInstance) {
  const expensesService = new ExpensesService(server.prisma);
  const expensesController = new ExpensesController(expensesService);

  // Create expense request
  server.post(
    '/requests',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateBody(createExpenseRequestSchema),
      ],
      schema: {
        tags: ['Expenses'],
        description: 'Create expense request',
        security: [{ bearerAuth: [] }],
      },
    },
    expensesController.createExpenseRequest.bind(expensesController)
  );

  // Get all expense requests
  server.get(
    '/requests',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateQuery(expenseQuerySchema),
      ],
      schema: {
        tags: ['Expenses'],
        description: 'Get all expense requests',
        security: [{ bearerAuth: [] }],
      },
    },
    expensesController.getExpenseRequests.bind(expensesController)
  );

  // Get my expense requests
  server.get(
    '/requests/me',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
      schema: {
        tags: ['Expenses'],
        description: 'Get my expense requests',
        security: [{ bearerAuth: [] }],
      },
    },
    expensesController.getMyExpenseRequests.bind(expensesController)
  );

  // Get expense request by ID
  server.get(
    '/requests/:id',
    {
      preHandler: [authenticate, validateParams(expenseIdParamSchema)],
      schema: {
        tags: ['Expenses'],
        description: 'Get expense request by ID',
        security: [{ bearerAuth: [] }],
      },
    },
    expensesController.getExpenseRequestById.bind(expensesController)
  );

  // Approve/Reject expense request
  server.post(
    '/requests/:id/approve',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateParams(expenseIdParamSchema),
        validateBody(approveExpenseSchema),
      ],
      schema: {
        tags: ['Expenses'],
        description: 'Approve or reject expense request',
        security: [{ bearerAuth: [] }],
      },
    },
    expensesController.approveExpenseRequest.bind(expensesController)
  );

  // Get expense statistics
  server.get(
    '/stats',
    {
      preHandler: [authenticate, authorize(UserRole.SUPER_ADMIN)],
      schema: {
        tags: ['Expenses'],
        description: 'Get expense statistics',
        security: [{ bearerAuth: [] }],
      },
    },
    expensesController.getExpenseStats.bind(expensesController)
  );
}
