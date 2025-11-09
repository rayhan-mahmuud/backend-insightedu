import { z } from 'zod';
import { ExpenseStatus } from '@prisma/client';
import { uuidSchema, paginationSchema } from '@/utils/validators';

export const createExpenseRequestSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  amount: z.number().positive('Amount must be positive'),
  category: z.string().min(2, 'Category is required'),
  description: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

export const approveExpenseSchema = z.object({
  approved: z.boolean(),
  rejectionReason: z.string().optional(),
});

export const expenseQuerySchema = paginationSchema.extend({
  status: z.enum(ExpenseStatus).optional(),
  category: z.string().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  requestedBy: uuidSchema.optional(),
});

export const expenseIdParamSchema = z.object({
  id: uuidSchema,
});

export type CreateExpenseRequestInput = z.infer<typeof createExpenseRequestSchema>;
export type ApproveExpenseInput = z.infer<typeof approveExpenseSchema>;
export type ExpenseQueryInput = z.infer<typeof expenseQuerySchema>;
