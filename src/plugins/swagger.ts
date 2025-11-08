import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import env from '@/config/env';

const swaggerPlugin: FastifyPluginAsync = async (server) => {
  if (env.NODE_ENV === 'development') {
    await server.register(swagger, {
      openapi: {
        info: {
          title: 'NSIGHT EDU ERP API',
          description: 'Complete ERP System API Documentation',
          version: '1.0.0',
        },
        servers: [
          {
            url: `http://localhost:${env.PORT}`,
            description: 'Development server',
          },
        ],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
            },
          },
        },
        security: [{ bearerAuth: [] }],
        tags: [
          { name: 'Auth', description: 'Authentication endpoints' },
          { name: 'Clients', description: 'Client management' },
          { name: 'Tasks', description: 'Task management' },
          { name: 'Employees', description: 'Employee management' },
          { name: 'Expenses', description: 'Expense management' },
          { name: 'Finance', description: 'Finance management' },
          { name: 'HR', description: 'Human Resources' },
          { name: 'Marketing', description: 'Marketing campaigns' },
          { name: 'Reports', description: 'Reports and analytics' },
        ],
      },
    });

    await server.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: {
        docExpansion: 'list',
        deepLinking: true,
      },
      staticCSP: true,
    });
  }
};

export default fp(swaggerPlugin, {
  name: 'swagger',
});
