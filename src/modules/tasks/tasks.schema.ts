import { z } from 'zod';
import { TaskStatus, TaskType } from '@prisma/client';
import { uuidSchema, paginationSchema } from '@/utils/validators';

export const createTaskSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().optional(),
  type: z.enum(TaskType),
  clientId: uuidSchema,
  assignedToId: uuidSchema.optional(),
  deadline: z.coerce.date().optional(),
  priority: z.number().int().min(0).max(5).default(0),
  amountTotal: z.number().positive().optional(),
  driveFolder: z.url().optional(),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  status: z.enum(TaskStatus).optional(),
  amountPaid: z.number().nonnegative().optional(),
});

export const taskIdParamSchema = z.object({
  id: uuidSchema,
});

export const taskQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  status: z.enum(TaskStatus).optional(),
  type: z.enum(TaskType).optional(),
  clientId: uuidSchema.optional(),
  assignedToId: uuidSchema.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export const addRemarkSchema = z.object({
  remark: z.string().min(1, 'Remark cannot be empty'),
  hoursLogged: z.number().positive().optional(),
});

export const updateTaskStatusSchema = z.object({
  status: z.enum(TaskStatus),
  remark: z.string().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskQueryInput = z.infer<typeof taskQuerySchema>;
export type AddRemarkInput = z.infer<typeof addRemarkSchema>;
export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;
