import { PrismaClient, Client, Prisma, UserRole } from '@prisma/client';
import { CreateClientInput, UpdateClientInput, ClientQueryInput } from './clients.schema';
import { ERROR_MESSAGES } from '@/config/constants';
import { calculatePagination, buildWhereClause } from '@/utils/helpers';
import { PaginatedResponse } from '@/types';
import bcrypt from 'bcrypt';

export class ClientsService {
  constructor(private prisma: PrismaClient) {}

  async createClient(data: CreateClientInput): Promise<Client> {
    return this.prisma.$transaction(async (tx) => {
      // 1. Check if client email exists
      const existingClient = await tx.client.findUnique({
        where: { email: data.email },
      });

      if (existingClient) {
        throw new Error('Client with this email already exists');
      }

      // 2. Create Client
      const { password, ...clientData } = data;
      const client = await tx.client.create({
        data: clientData,
      });

      const passwordHash = await bcrypt.hash(password, 12);
      // 3. Create corresponding user
      await tx.user.create({
        data: {
          email: data.email,
          passwordHash: passwordHash,
          role: UserRole.CLIENT,
          clientId: client.id, // link user → client
        },
      });

      return client;
    });
  }

  async getClients(query: ClientQueryInput): Promise<PaginatedResponse<Client>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      ...filters
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ClientWhereInput = buildWhereClause(filters);

    const [clients, total] = await Promise.all([
      this.prisma.client.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: {
            select: {
              tasks: true,
              payments: true,
            },
          },
        },
      }),
      this.prisma.client.count({ where }),
    ]);

    return {
      data: clients,
      pagination: calculatePagination(page, limit, total),
    };
  }

  async getClientById(id: string): Promise<Client> {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: {
        tasks: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        payments: {
          orderBy: { date: 'desc' },
          take: 10,
        },
        invoices: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            tasks: true,
            payments: true,
            invoices: true,
          },
        },
      },
    });

    if (!client) {
      throw new Error(ERROR_MESSAGES.CLIENT_NOT_FOUND);
    }

    return client;
  }

  async updateClient(id: string, data: UpdateClientInput): Promise<Client> {
    // Check if client exists
    const existing = await this.prisma.client.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error(ERROR_MESSAGES.CLIENT_NOT_FOUND);
    }

    // If email is being updated, check uniqueness
    if (data.email && data.email !== existing.email) {
      const emailExists = await this.prisma.client.findUnique({
        where: { email: data.email },
      });

      if (emailExists) {
        throw new Error('Email already in use by another client');
      }
    }

    return this.prisma.client.update({
      where: { id },
      data,
    });
  }

  async deleteClient(id: string): Promise<void> {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    if (!client) {
      throw new Error(ERROR_MESSAGES.CLIENT_NOT_FOUND);
    }

    if (client._count.tasks > 0) {
      throw new Error('Cannot delete client with existing tasks');
    }

    await this.prisma.client.delete({
      where: { id },
    });
  }

  async getClientBalance(id: string): Promise<{
    totalAmount: number;
    totalPaid: number;
    balance: number;
  }> {
    const tasks = await this.prisma.task.findMany({
      where: { clientId: id },
      select: {
        amountTotal: true,
        amountPaid: true,
      },
    });

    const totalAmount = tasks.reduce((sum, task) => sum + Number(task.amountTotal), 0);
    const totalPaid = tasks.reduce((sum, task) => sum + Number(task.amountPaid), 0);
    const balance = totalAmount - totalPaid;

    return {
      totalAmount,
      totalPaid,
      balance,
    };
  }

  async getClientStatements(
    id: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<any[]> {
    const where: Prisma.PaymentWhereInput = {
      clientId: id,
      ...(startDate && endDate
        ? {
            date: {
              gte: startDate,
              lte: endDate,
            },
          }
        : {}),
    };

    const payments = await this.prisma.payment.findMany({
      where,
      include: {
        task: {
          select: {
            taskCode: true,
            title: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    });

    return payments;
  }

  async getClientTasks(
    id: string,
    query: { status?: string; page?: number; limit?: number }
  ): Promise<PaginatedResponse<any>> {
    const { status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.TaskWhereInput = {
      clientId: id,
      ...(status ? { status: status as any } : {}),
    };

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      data: tasks,
      pagination: calculatePagination(page, limit, total),
    };
  }
}
