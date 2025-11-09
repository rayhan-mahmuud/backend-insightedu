import { FastifyReply } from 'fastify';
import { AuthenticatedRequest } from '@/types';
import { ReportsService } from './reports.service';
import { HTTP_STATUS } from '@/config/constants';

export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  async getDashboardStats(request: AuthenticatedRequest, reply: FastifyReply) {
    const { period } = request.query as { period?: 'today' | 'week' | 'month' | 'year' };
    const stats = await this.reportsService.getDashboardStats(period);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: stats,
    });
  }

  async getRevenueReport(request: AuthenticatedRequest, reply: FastifyReply) {
    const { startDate, endDate } = request.query as {
      startDate: string;
      endDate: string;
    };

    const report = await this.reportsService.getRevenueReport(
      new Date(startDate),
      new Date(endDate)
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: report,
    });
  }

  async getTasksReport(request: AuthenticatedRequest, reply: FastifyReply) {
    const { startDate, endDate } = request.query as {
      startDate?: string;
      endDate?: string;
    };

    const report = await this.reportsService.getTasksReport(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: report,
    });
  }

  async getClientReport(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const { startDate, endDate } = request.query as {
      startDate?: string;
      endDate?: string;
    };

    const report = await this.reportsService.getClientReport(
      id,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: report,
    });
  }

  async getEmployeeReport(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const { month } = request.query as { month: string };

    const report = await this.reportsService.getEmployeeReport(id, new Date(month));

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: report,
    });
  }

  async getProfitLossReport(request: AuthenticatedRequest, reply: FastifyReply) {
    const { startDate, endDate } = request.query as {
      startDate: string;
      endDate: string;
    };

    const report = await this.reportsService.getProfitLossReport(
      new Date(startDate),
      new Date(endDate)
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: report,
    });
  }

  async getMarketingReport(request: AuthenticatedRequest, reply: FastifyReply) {
    const { startDate, endDate } = request.query as {
      startDate?: string;
      endDate?: string;
    };

    const report = await this.reportsService.getMarketingReport(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: report,
    });
  }
}
