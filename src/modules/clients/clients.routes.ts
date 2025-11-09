import { FastifyInstance } from 'fastify';
import { ClientsController } from './clients.controller';
import { ClientsService } from './clients.service';
import { authenticate } from '@/middlewares/auth.middleware';
import { authorize } from '@/middlewares/rbac.middleware';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '@/middlewares/validation.middleware';
import {
  createClientSchema,
  updateClientSchema,
  clientIdParamSchema,
  clientQuerySchema,
} from './clients.schema';
import { UserRole } from '@prisma/client';

export default async function clientsRoutes(server: FastifyInstance) {
  const clientsService = new ClientsService(server.prisma);
  const clientsController = new ClientsController(clientsService);

  server.post(
    '/',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateBody(createClientSchema),
      ],
      schema: {
        tags: ['Clients'],
        description: 'Create a new client',
        security: [{ bearerAuth: [] }],
      },
    },
    clientsController.createClient.bind(clientsController)
  );

  server.get(
    '/',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateQuery(clientQuerySchema),
      ],
      schema: {
        tags: ['Clients'],
        description: 'Get all clients with pagination and filters',
        security: [{ bearerAuth: [] }],
      },
    },
    clientsController.getClients.bind(clientsController)
  );

  server.get(
    '/:id',
    {
      preHandler: [authenticate, validateParams(clientIdParamSchema)],
      schema: {
        tags: ['Clients'],
        description: 'Get client by ID',
        security: [{ bearerAuth: [] }],
      },
    },
    clientsController.getClientById.bind(clientsController)
  );

  server.put(
    '/:id',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateParams(clientIdParamSchema),
        validateBody(updateClientSchema),
      ],
      schema: {
        tags: ['Clients'],
        description: 'Update client',
        security: [{ bearerAuth: [] }],
      },
    },
    clientsController.updateClient.bind(clientsController)
  );

  server.delete(
    '/:id',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateParams(clientIdParamSchema),
      ],
      schema: {
        tags: ['Clients'],
        description: 'Delete client',
        security: [{ bearerAuth: [] }],
      },
    },
    clientsController.deleteClient.bind(clientsController)
  );

  server.get(
    '/:id/balance',
    {
      preHandler: [authenticate, validateParams(clientIdParamSchema)],
      schema: {
        tags: ['Clients'],
        description: 'Get client balance',
        security: [{ bearerAuth: [] }],
      },
    },
    clientsController.getClientBalance.bind(clientsController)
  );

  server.get(
    '/:id/statements',
    {
      preHandler: [authenticate, validateParams(clientIdParamSchema)],
      schema: {
        tags: ['Clients'],
        description: 'Get client payment statements',
        security: [{ bearerAuth: [] }],
      },
    },
    clientsController.getClientStatements.bind(clientsController)
  );

  server.get(
    '/:id/tasks',
    {
      preHandler: [authenticate, validateParams(clientIdParamSchema)],
      schema: {
        tags: ['Clients'],
        description: 'Get client tasks',
        security: [{ bearerAuth: [] }],
      },
    },
    clientsController.getClientTasks.bind(clientsController)
  );
}
