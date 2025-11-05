import Fastify, { FastifyInstance } from "fastify";
import multipart from "@fastify/multipart";
import { env } from "./config/env";
import { loggerDevMode } from "./utils/logger";
// import { errorHandler } from './middlewares/error.middleware';
// import { setupSwagger } from './config/swagger';

// // Plugins
// import corsPlugin from './plugins/cors';
// import helmetPlugin from './plugins/helmet';
// import rateLimitPlugin from './plugins/rate-limit';

// // Routes
// import { authRoutes } from './modules/auth/auth.routes';
// import { clientsRoutes } from './modules/clients/clients.routes';
// import { tasksRoutes } from './modules/tasks/tasks.routes';
// import { expensesRoutes } from './modules/expenses/expenses.routes';
// import { financeRoutes } from './modules/finance/finance.routes';
// import { hrRoutes } from './modules/hr/hr.routes';

export async function buildApp(): Promise<FastifyInstance> {
  const fastify = Fastify({
    logger: loggerDevMode ?? true,
    requestIdLogLabel: "reqId",
    disableRequestLogging: false,
    trustProxy: true,
  });

  // Register plugins
  //   await fastify.register(corsPlugin);
  //   await fastify.register(helmetPlugin);
  //   await fastify.register(rateLimitPlugin);
  await fastify.register(multipart, {
    limits: {
      fileSize: env.MAX_FILE_SIZE,
      files: 10,
    },
  });

  // Setup Swagger documentation
  //   await setupSwagger(fastify);

  // Health check
  fastify.get("/health", async () => {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: env.NODE_ENV,
    };
  });

  // API Routes
  //   await fastify.register(authRoutes, { prefix: "/api/auth" });
  //   await fastify.register(clientsRoutes, { prefix: "/api/clients" });
  //   await fastify.register(tasksRoutes, { prefix: "/api/tasks" });
  //   await fastify.register(expensesRoutes, { prefix: "/api/expenses" });
  //   await fastify.register(financeRoutes, { prefix: "/api/finance" });
  //   await fastify.register(hrRoutes, { prefix: "/api/hr" });

  // 404 handler
  fastify.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      success: false,
      error: "Route not found",
      path: request.url,
    });
  });

  // Error handler
  //   fastify.setErrorHandler(errorHandler);

  return fastify;
}
