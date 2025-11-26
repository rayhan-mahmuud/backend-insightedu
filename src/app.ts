import Fastify, { FastifyInstance } from 'fastify';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import multipart from '@fastify/multipart';
import fastifyCookie from '@fastify/cookie';
import env from '@/config/env';
import { loggerConfig } from '@/utils/logger';
import { errorHandler } from '@/middlewares/error.middleware';

// Plugins
import prismaPlugin from '@/plugins/prisma';
import jwtPlugin from '@/plugins/jwt';
import corsPlugin from '@/plugins/cors';
import swaggerPlugin from '@/plugins/swagger';

// Routes
import authRoutes from '@/modules/auth/auth.routes';
import clientsRoutes from '@/modules/clients/clients.routes';
import tasksRoutes from '@/modules/tasks/tasks.routes';
import employeesRoutes from '@/modules/employees/employees.routes';
import expensesRoutes from '@/modules/expenses/expenses.routes';
import reportsRoutes from '@/modules/reports/reports.routes';
import usersRoutes from './modules/users/users.routes';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: loggerConfig,
    ajv: {
      customOptions: {
        removeAdditional: 'all',
        coerceTypes: true,
        useDefaults: true,
      },
    },
    trustProxy: true,
  });

  // Security plugins
  await app.register(fastifyCookie, {
    secret: env.COOKIE_SECRET || 'supersecretcookiekey',
  });
  await app.register(helmet, {
    contentSecurityPolicy: env.NODE_ENV === 'production',
  });

  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_TIME_WINDOW,
    cache: 10000,
    allowList: ['127.0.0.1'],
  });

  // File upload
  await app.register(multipart, {
    limits: {
      fileSize: env.MAX_FILE_SIZE,
      files: 10,
    },
  });

  // Core plugins
  await app.register(corsPlugin);
  await app.register(prismaPlugin);
  await app.register(jwtPlugin);
  await app.register(swaggerPlugin);

  // Health check
  app.get('/health', async (_request, _reply) => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: env.NODE_ENV,
    };
  });

  // API Routes
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(usersRoutes, { prefix: '/api/users' });
  await app.register(clientsRoutes, { prefix: '/api/clients' });
  await app.register(tasksRoutes, { prefix: '/api/tasks' });
  await app.register(employeesRoutes, { prefix: '/api/employees' });
  await app.register(expensesRoutes, { prefix: '/api/expenses' });
  await app.register(reportsRoutes, { prefix: '/api/reports' });

  // 404 handler
  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      success: false,
      error: 'Route not found',
      path: request.url,
    });
  });

  // Global error handler
  app.setErrorHandler(errorHandler);

  return app;
}
