import { FastifyInstance } from 'fastify';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';
import { authenticate } from '@/middlewares/auth.middleware';
import { authorize } from '@/middlewares/rbac.middleware';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '@/middlewares/validation.middleware';
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  employeeIdParamSchema,
  employeeQuerySchema,
  createLeaveRequestSchema,
  approveLeaveSchema,
  attendanceSchema,
} from './employees.schema';
import { UserRole } from '@prisma/client';

export default async function employeesRoutes(server: FastifyInstance) {
  const employeesService = new EmployeesService(server.prisma);
  const employeesController = new EmployeesController(employeesService);

  // Employee CRUD
  server.post(
    '/',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateBody(createEmployeeSchema),
      ],
      schema: {
        tags: ['Employees'],
        description: 'Create a new employee',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.createEmployee.bind(employeesController)
  );

  server.get(
    '/',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateQuery(employeeQuerySchema),
      ],
      schema: {
        tags: ['Employees'],
        description: 'Get all employees',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.getEmployees.bind(employeesController)
  );

  server.get(
    '/:id',
    {
      preHandler: [authenticate, validateParams(employeeIdParamSchema)],
      schema: {
        tags: ['Employees'],
        description: 'Get employee by ID',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.getEmployeeById.bind(employeesController)
  );

  server.put(
    '/:id',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateParams(employeeIdParamSchema),
        validateBody(updateEmployeeSchema),
      ],
      schema: {
        tags: ['Employees'],
        description: 'Update employee',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.updateEmployee.bind(employeesController)
  );

  server.delete(
    '/:id',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateParams(employeeIdParamSchema),
      ],
      schema: {
        tags: ['Employees'],
        description: 'Delete employee',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.deleteEmployee.bind(employeesController)
  );

  // Leave Management
  server.post(
    '/leaves',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.EMPLOYEE),
        validateBody(createLeaveRequestSchema),
      ],
      schema: {
        tags: ['HR'],
        description: 'Create leave request',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.createLeaveRequest.bind(employeesController)
  );

  server.post(
    '/leaves/:id/approve',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateParams(employeeIdParamSchema),
        validateBody(approveLeaveSchema),
      ],
      schema: {
        tags: ['HR'],
        description: 'Approve or reject leave request',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.approveLeaveRequest.bind(employeesController)
  );

  server.get(
    '/:id/leaves',
    {
      preHandler: [authenticate, validateParams(employeeIdParamSchema)],
      schema: {
        tags: ['HR'],
        description: 'Get employee leaves',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.getEmployeeLeaves.bind(employeesController)
  );

  // Attendance Management
  server.post(
    '/:id/attendance',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN),
        validateParams(employeeIdParamSchema),
        validateBody(attendanceSchema),
      ],
      schema: {
        tags: ['HR'],
        description: 'Record attendance',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.recordAttendance.bind(employeesController)
  );

  server.get(
    '/:id/attendance',
    {
      preHandler: [authenticate, validateParams(employeeIdParamSchema)],
      schema: {
        tags: ['HR'],
        description: 'Get employee attendance',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.getEmployeeAttendance.bind(employeesController)
  );

  server.get(
    '/:id/attendance/stats',
    {
      preHandler: [authenticate, validateParams(employeeIdParamSchema)],
      schema: {
        tags: ['HR'],
        description: 'Get attendance statistics',
        security: [{ bearerAuth: [] }],
      },
    },
    employeesController.getAttendanceStats.bind(employeesController)
  );
}
