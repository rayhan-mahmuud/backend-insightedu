import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { uuidSchema, paginationSchema } from '@/utils/validators';

export const userQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  role: z.enum(UserRole).optional(),
  isActive: z
    .string()
    .optional()
    .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
  hasEmployee: z
    .string()
    .optional()
    .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
  hasClient: z
    .string()
    .optional()
    .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
});

export const userIdParamSchema = z.object({
  id: uuidSchema,
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export const updateUserEmailSchema = z.object({
  email: z.email('Invalid email address'),
});

export const resetUserPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  sendEmail: z.boolean().default(true),
});

export const invalidateUserSessionsSchema = z.object({
  reason: z.string().optional(),
});

export const bulkUpdateUsersSchema = z.object({
  userIds: z.array(uuidSchema).min(1, 'At least one user ID is required'),
  updates: z.object({
    isActive: z.boolean().optional(),
    role: z.enum(UserRole).optional(),
  }),
});

export const userStatsQuerySchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

// Export types
export type UserQueryInput = z.infer<typeof userQuerySchema>;
export type UserIdParam = z.infer<typeof userIdParamSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type UpdateUserEmailInput = z.infer<typeof updateUserEmailSchema>;
export type ResetUserPasswordInput = z.infer<typeof resetUserPasswordSchema>;
export type InvalidateUserSessionsInput = z.infer<typeof invalidateUserSessionsSchema>;
export type BulkUpdateUsersInput = z.infer<typeof bulkUpdateUsersSchema>;
export type UserStatsQueryInput = z.infer<typeof userStatsQuerySchema>;
