import { UserRole } from '@prisma/client';
import { FastifyRequest } from 'fastify';

export interface AuthenticatedUser {
  userId: string;
  id: string;
  email: string;
  role: UserRole;
  employeeId?: string;
  clientId?: string;
  type?: 'access' | 'refresh';
  iat?: number;
  exp?: number;
}

// Type alias for convenience
export type AuthenticatedRequest = FastifyRequest;

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface FilterQuery {
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  [key: string]: any;
}
