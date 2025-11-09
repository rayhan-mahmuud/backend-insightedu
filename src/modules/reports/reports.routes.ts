import { FastifyInstance } from 'fastify';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { authenticate } from '@/middlewares/auth.middleware';
import { authorize } from '@/middlewares/rbac.middleware';
import { UserRole } from '@prisma/client';

export default async function reportsRoutes(server: FastifyInstance) {
  const reportsService = new ReportsService(server.prisma);
  const reportsController = new ReportsController(reportsService);

  server.get(
    '/dashboard',
    {
      preHandler: [authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN)],
      schema: {
        tags: ['Reports'],
        description: 'Get dashboard statistics',
        security: [{ bearerAuth: [] }],
      },
    },
    reportsController.getDashboardStats.bind(reportsController)
  );

  server.get(
    '/revenue',
    {
      preHandler: [authenticate, authorize(UserRole.SUPER_ADMIN)],
      schema: {
        tags: ['Reports'],
        description: 'Get revenue report',
        security: [{ bearerAuth: [] }],
      },
    },
    reportsController.getRevenueReport.bind(reportsController)
  );

  server.get(
    '/tasks',
    {
      preHandler: [authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN)],
      schema: {
        tags: ['Reports'],
        description: 'Get tasks report',
        security: [{ bearerAuth: [] }],
      },
    },
    reportsController.getTasksReport.bind(reportsController)
  );

  server.get(
    '/client/:id',
    {
      preHandler: [authenticate],
      schema: {
        tags: ['Reports'],
        description: 'Get client report',
        security: [{ bearerAuth: [] }],
      },
    },
    reportsController.getClientReport.bind(reportsController)
  );

  server.get(
    '/employee/:id',
    {
      preHandler: [authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN)],
      schema: {
        tags: ['Reports'],
        description: 'Get employee report',
        security: [{ bearerAuth: [] }],
      },
    },
    reportsController.getEmployeeReport.bind(reportsController)
  );

  server.get(
    '/profit-loss',
    {
      preHandler: [authenticate, authorize(UserRole.SUPER_ADMIN)],
      schema: {
        tags: ['Reports'],
        description: 'Get profit & loss report',
        security: [{ bearerAuth: [] }],
      },
    },
    reportsController.getProfitLossReport.bind(reportsController)
  );

  server.get(
    '/marketing',
    {
      preHandler: [authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN)],
      schema: {
        tags: ['Reports'],
        description: 'Get marketing report',
        security: [{ bearerAuth: [] }],
      },
    },
    reportsController.getMarketingReport.bind(reportsController)
  );
}
