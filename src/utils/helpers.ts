import { Prisma, TaskType } from '@/generated/prisma/client';
import { TaskQueryInput } from '@/modules/tasks/tasks.schema';
import { Decimal } from '@prisma/client/runtime/library';
import crypto from 'crypto';

export function generateCode(prefix: string): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

export function calculatePagination(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}

export function buildWhereClause(filters: Record<string, any>): any {
  const where: any = {};

  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;

    if (key === 'search') {
      where.OR = [
        { name: { contains: value, mode: 'insensitive' } },
        { email: { contains: value, mode: 'insensitive' } },
        { title: { contains: value, mode: 'insensitive' } },
      ];
    } else if (key === 'startDate' || key === 'endDate') {
      where.createdAt = where.createdAt || {};
      where.createdAt[key === 'startDate' ? 'gte' : 'lte'] = new Date(value);
    } else {
      where[key] = value;
    }
  });

  return where;
}

export function buildTasksWhereClause(filters: TaskQueryInput): Prisma.TaskWhereInput {
  const { search, status, type, clientId, assignedToId, startDate, endDate } = filters;

  const where: Prisma.TaskWhereInput = {};

  // 🔍 Search filter (task fields + relations)
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { taskCode: { contains: search, mode: 'insensitive' } },
      {
        client: {
          name: { contains: search, mode: 'insensitive' },
        },
      },
      {
        assignee: {
          name: { contains: search, mode: 'insensitive' },
        },
      },
    ];
  }

  // 🟦 Status filter
  if (status) {
    where.status = status;
  }

  // 🟩 Type filter
  if (type) {
    // Prisma expects either a TaskType enum value or an EnumTaskTypeFilter object.
    // Use an equals filter to satisfy Prisma's type requirements.
    where.type = { equals: type as TaskType };
  }

  // 🟧 Client filter
  if (clientId) {
    where.clientId = clientId;
  }

  // 🟨 Assigned user filter
  if (assignedToId) {
    where.assignedToId = assignedToId;
  }

  // 🗓 Date range
  if (startDate || endDate) {
    where.createdAt = {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined,
    };
  }

  return where;
}

export function excludeFields<T extends Record<string, any>, K extends keyof T>(
  obj: T,
  keys: K[]
): Omit<T, K> {
  const result = { ...obj };
  keys.forEach((key) => delete result[key]);
  return result;
}

export function calculateROI(revenue: number, spend: number): number {
  if (spend === 0) return 0;
  return ((revenue - spend) / spend) * 100;
}

export function formatCurrency(amount: number | Decimal): string {
  const value = typeof amount === 'number' ? amount : Number(amount);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

export function getDateRange(period: 'today' | 'week' | 'month' | 'year'): {
  start: Date;
  end: Date;
} {
  const now = new Date();
  const start = new Date();
  const end = new Date();

  switch (period) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case 'week':
      start.setDate(now.getDate() - 7);
      break;
    case 'month':
      start.setMonth(now.getMonth() - 1);
      break;
    case 'year':
      start.setFullYear(now.getFullYear() - 1);
      break;
  }

  return { start, end };
}

export async function asyncHandler<T>(
  promise: Promise<T>
): Promise<[T | null, Error | null]> {
  try {
    const data = await promise;
    return [data, null];
  } catch (error) {
    return [null, error as Error];
  }
}
