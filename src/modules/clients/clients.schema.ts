import { z } from 'zod';
import { ClientType } from '@prisma/client';
import {
  emailSchema,
  uuidSchema,
  paginationSchema,
  passwordSchema,
} from '@/utils/validators';

export const createClientSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  type: z.enum(ClientType),
  email: emailSchema,
  password: passwordSchema,
  phone: z.string().optional(),
  source: z.string().optional(),
  country: z.string().optional(),
  timezone: z.string().default('UTC'),
});

export const updateClientSchema = createClientSchema.partial();

export const clientIdParamSchema = z.object({
  id: uuidSchema,
});

export const clientQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  type: z.enum(ClientType).optional(),
  country: z.string().optional(),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type ClientQueryInput = z.infer<typeof clientQuerySchema>;
