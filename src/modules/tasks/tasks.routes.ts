import { FastifyInstance } from 'fastify';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { authenticate } from '@/middlewares/auth.middleware';
import { authorize } from '@/middlewares/rbac.middleware';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '@/middlewares/validation.middleware';
import {
  createTaskSchema,
  updateTaskSchema,
  taskIdParamSchema,
  taskQuerySchema,
  addRemarkSchema,
  updateTaskStatusSchema,
} from './tasks.schema';
import { UserRole } from '@prisma/client';

export default async function tasksRoutes(server: FastifyInstance) {
  const tasksService = new TasksService(server.prisma);
  const tasksController = new TasksController(tasksService);

  // Create task
  server.post(
    '/',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateBody(createTaskSchema),
      ],
      schema: {
        tags: ['Tasks'],
        description: 'Create a new task',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.createTask.bind(tasksController)
  );

  // Get all tasks
  server.get(
    '/',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateQuery(taskQuerySchema),
      ],
      schema: {
        tags: ['Tasks'],
        description: 'Get all tasks with filters',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.getTasks.bind(tasksController)
  );

  // Get my tasks (for employees)
  server.get(
    '/my-tasks',
    {
      preHandler: [authenticate, authorize(UserRole.EMPLOYEE)],
      schema: {
        tags: ['Tasks'],
        description: 'Get tasks assigned to current employee',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.getMyTasks.bind(tasksController)
  );

  // Get task by ID
  server.get(
    '/:id',
    {
      preHandler: [authenticate, validateParams(taskIdParamSchema)],
      schema: {
        tags: ['Tasks'],
        description: 'Get task by ID',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.getTaskById.bind(tasksController)
  );

  // Update task
  server.put(
    '/:id',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateParams(taskIdParamSchema),
        validateBody(updateTaskSchema),
      ],
      schema: {
        tags: ['Tasks'],
        description: 'Update task',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.updateTask.bind(tasksController)
  );

  // Update task status
  server.patch(
    '/:id/status',
    {
      preHandler: [
        authenticate,
        validateParams(taskIdParamSchema),
        validateBody(updateTaskStatusSchema),
      ],
      schema: {
        tags: ['Tasks'],
        description: 'Update task status',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.updateTaskStatus.bind(tasksController)
  );

  // Delete task
  server.delete(
    '/:id',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateParams(taskIdParamSchema),
      ],
      schema: {
        tags: ['Tasks'],
        description: 'Delete task',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.deleteTask.bind(tasksController)
  );

  // Add remark
  server.post(
    '/:id/remarks',
    {
      preHandler: [
        authenticate,
        validateParams(taskIdParamSchema),
        validateBody(addRemarkSchema),
      ],
      schema: {
        tags: ['Tasks'],
        description: 'Add remark to task',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.addRemark.bind(tasksController)
  );

  // Get task remarks
  server.get(
    '/:id/remarks',
    {
      preHandler: [authenticate, validateParams(taskIdParamSchema)],
      schema: {
        tags: ['Tasks'],
        description: 'Get task remarks',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.getTaskRemarks.bind(tasksController)
  );

  // Get task files
  server.get(
    '/:id/files',
    {
      preHandler: [authenticate, validateParams(taskIdParamSchema)],
      schema: {
        tags: ['Tasks'],
        description: 'Get task files',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.getTaskFiles.bind(tasksController)
  );

  // Assign task
  server.post(
    '/:id/assign',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateParams(taskIdParamSchema),
      ],
      schema: {
        tags: ['Tasks'],
        description: 'Assign task to employee',
        security: [{ bearerAuth: [] }],
      },
    },
    tasksController.assignTask.bind(tasksController)
  );
}
