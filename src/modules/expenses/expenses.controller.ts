import { FastifyReply } from 'fastify';
import { AuthenticatedRequest } from '@/types';
import { ExpensesService } from './expenses.service';
import { HTTP_STATUS } from '@/config/constants';
import {
  CreateExpenseRequestInput,
  ApproveExpenseInput,
  ExpenseQueryInput,
} from './expenses.schema';

export class ExpensesController {
  constructor(private expensesService: ExpensesService) {}

  async createExpenseRequest(request: AuthenticatedRequest, reply: FastifyReply) {
    const data = request.body as CreateExpenseRequestInput;
    const expenseRequest = await this.expensesService.createExpenseRequest(
      data,
      request.user.id
    );

    return reply.code(HTTP_STATUS.CREATED).send({
      success: true,
      message: 'Expense request created successfully',
      data: expenseRequest,
    });
  }

  async getExpenseRequests(request: AuthenticatedRequest, reply: FastifyReply) {
    const query = request.query as ExpenseQueryInput;
    const result = await this.expensesService.getExpenseRequests(query);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  }

  async getExpenseRequestById(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const expenseRequest = await this.expensesService.getExpenseRequestById(id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: expenseRequest,
    });
  }

  async approveExpenseRequest(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const data = request.body as ApproveExpenseInput;
    const expenseRequest = await this.expensesService.approveExpenseRequest(
      id,
      data,
      request.user.id
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      message: 'Expense request processed successfully',
      data: expenseRequest,
    });
  }

  async getExpenseStats(request: AuthenticatedRequest, reply: FastifyReply) {
    const { startDate, endDate } = request.query as {
      startDate?: string;
      endDate?: string;
    };

    const stats = await this.expensesService.getExpenseStats(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: stats,
    });
  }

  async getMyExpenseRequests(request: AuthenticatedRequest, reply: FastifyReply) {
    const { status } = request.query as { status?: string };
    const requests = await this.expensesService.getMyExpenseRequests(
      request.user.id,
      status as any
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: requests,
    });
  }
}
