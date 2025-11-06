import { UserRole } from "./enums";

export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  linkedId?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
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

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  attachments?: Array<{
    filename: string;
    path: string;
  }>;
}

export interface NotificationPayload {
  userId: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, any>;
}

export interface AuditLogEntry {
  userId: string;
  action: string;
  entity: string;
  entityId: string;
  before?: Record<string, any>;
  after?: Record<string, any>;
}

export interface FileUpload {
  filename: string;
  mimetype: string;
  encoding: string;
  data: Buffer;
}

export interface TaskFilter {
  clientId?: string;
  assignedTo?: string;
  status?: string;
  type?: string;
  startDate?: Date;
  endDate?: Date;
}

export interface FinanceReport {
  totalRevenue: number;
  totalExpenses: number;
  profit: number;
  profitMargin: number;
  pendingPayments: number;
  overdueInvoices: number;
}
