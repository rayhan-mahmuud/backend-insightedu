import { PrismaClient, ExpenseRequest, ExpenseStatus, Prisma } from '@prisma/client';
import {
  CreateExpenseRequestInput,
  ApproveExpenseInput,
  ExpenseQueryInput,
} from './expenses.schema';
import { ERROR_MESSAGES } from '@/config/constants';
import { calculatePagination, buildWhereClause } from '@/utils/helpers';
import { PaginatedResponse } from '@/types';
import emailService from '@/utils/email';

export class ExpensesService {
  constructor(private prisma: PrismaClient) {}

  async createExpenseRequest(
    data: CreateExpenseRequestInput,
    requestedBy: string
  ): Promise<ExpenseRequest> {
    const expenseRequest = await this.prisma.expenseRequest.create({
      data: {
        ...data,
        requestedBy,
      },
    });

    // Notify Super Admin about new expense request
    const superAdmins = await this.prisma.user.findMany({
      where: { role: 'SUPER_ADMIN', isActive: true },
    });

    for (const admin of superAdmins) {
      await emailService.sendEmail(
        admin.email,
        'New Expense Request',
        `
          <h2>New Expense Request</h2>
          <ul>
            <li><strong>Title:</strong> ${data.title}</li>
            <li><strong>Amount:</strong> $${data.amount}</li>
            <li><strong>Category:</strong> ${data.category}</li>
          </ul>
          <p>Please review and approve/reject this request.</p>
        `
      );
    }

    return expenseRequest;
  }

  async getExpenseRequests(
    query: ExpenseQueryInput
  ): Promise<PaginatedResponse<ExpenseRequest>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      ...filters
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ExpenseRequestWhereInput = buildWhereClause(filters);

    const [requests, total] = await Promise.all([
      this.prisma.expenseRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.expenseRequest.count({ where }),
    ]);

    return {
      data: requests,
      pagination: calculatePagination(page, limit, total),
    };
  }

  async getExpenseRequestById(id: string): Promise<ExpenseRequest> {
    const request = await this.prisma.expenseRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new Error('Expense request not found');
    }

    return request;
  }

  async approveExpenseRequest(
    id: string,
    data: ApproveExpenseInput,
    approvedBy: string
  ): Promise<ExpenseRequest> {
    const request = await this.prisma.expenseRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new Error('Expense request not found');
    }

    if (request.status !== ExpenseStatus.PENDING) {
      throw new Error('Expense request already processed');
    }

    const status = data.approved ? ExpenseStatus.APPROVED : ExpenseStatus.REJECTED;

    const updatedRequest = await this.prisma.expenseRequest.update({
      where: { id },
      data: {
        status,
        approvedBy,
        approvedAt: new Date(),
        rejectionReason: data.rejectionReason,
      },
    });

    // If approved, create expense record
    if (data.approved) {
      await this.prisma.expense.create({
        data: {
          category: request.category,
          amount: request.amount,
          description: request.description || request.title,
          method: 'BANK_TRANSFER', // Default, can be customized
          date: new Date(),
        },
      });
    }

    // Send email notification to requester
    const requester = await this.prisma.user.findUnique({
      where: { id: request.requestedBy },
    });

    if (requester) {
      await emailService.sendExpenseDecisionEmail(requester.email, {
        title: request.title,
        amount: Number(request.amount),
        status: status === ExpenseStatus.APPROVED ? 'APPROVED' : 'REJECTED',
        reason: data.rejectionReason,
      });
    }

    return updatedRequest;
  }

  async getExpenseStats(startDate?: Date, endDate?: Date): Promise<any> {
    const where: Prisma.ExpenseWhereInput = {};

    if (startDate && endDate) {
      where.date = {
        gte: startDate,
        lte: endDate,
      };
    }

    const expenses = await this.prisma.expense.findMany({
      where,
    });

    const totalExpenses = expenses.reduce(
      (sum, expense) => sum + Number(expense.amount),
      0
    );

    const byCategory = expenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount);
      return acc;
    }, {} as Record<string, number>);

    return {
      totalExpenses,
      count: expenses.length,
      byCategory,
    };
  }

  async getMyExpenseRequests(
    userId: string,
    status?: ExpenseStatus
  ): Promise<ExpenseRequest[]> {
    return this.prisma.expenseRequest.findMany({
      where: {
        requestedBy: userId,
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
