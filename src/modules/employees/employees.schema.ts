import { z } from 'zod';
import { UserRole, LeaveType } from '@prisma/client';
import { emailSchema, uuidSchema, paginationSchema } from '@/utils/validators';

export const createEmployeeSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: emailSchema,
  role: z.enum(UserRole).default(UserRole.EMPLOYEE),
  rate: z.number().positive().optional(),
  dateOfBirth: z.date().optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export const employeeIdParamSchema = z.object({
  id: uuidSchema,
});

export const employeeQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  role: z.enum(UserRole).optional(),
  isActive: z.boolean().optional(),
});

export const createLeaveRequestSchema = z.object({
  type: z.enum(LeaveType),
  startDate: z.date(),
  endDate: z.date(),
  reason: z.string().min(10, 'Reason must be at least 10 characters'),
});

export const approveLeaveSchema = z.object({
  approved: z.boolean(),
});

export const attendanceSchema = z.object({
  date: z.date(),
  checkIn: z.date(),
  checkOut: z.date().optional(),
  notes: z.string().optional(),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type EmployeeQueryInput = z.infer<typeof employeeQuerySchema>;
export type CreateLeaveRequestInput = z.infer<typeof createLeaveRequestSchema>;
export type ApproveLeaveInput = z.infer<typeof approveLeaveSchema>;
export type AttendanceInput = z.infer<typeof attendanceSchema>;
