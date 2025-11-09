import { FastifyReply } from 'fastify';
import { AuthenticatedRequest } from '@/types';
import { EmployeesService } from './employees.service';
import { HTTP_STATUS } from '@/config/constants';
import {
  CreateEmployeeInput,
  UpdateEmployeeInput,
  EmployeeQueryInput,
  CreateLeaveRequestInput,
  ApproveLeaveInput,
  AttendanceInput,
} from './employees.schema';

export class EmployeesController {
  constructor(private employeesService: EmployeesService) {}

  async createEmployee(request: AuthenticatedRequest, reply: FastifyReply) {
    const data = request.body as CreateEmployeeInput;
    const employee = await this.employeesService.createEmployee(data);

    return reply.code(HTTP_STATUS.CREATED).send({
      success: true,
      message: 'Employee created successfully',
      data: employee,
    });
  }

  async getEmployees(request: AuthenticatedRequest, reply: FastifyReply) {
    const query = request.query as EmployeeQueryInput;
    const result = await this.employeesService.getEmployees(query);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  }

  async getEmployeeById(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const employee = await this.employeesService.getEmployeeById(id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: employee,
    });
  }

  async updateEmployee(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const data = request.body as UpdateEmployeeInput;
    const employee = await this.employeesService.updateEmployee(id, data);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      message: 'Employee updated successfully',
      data: employee,
    });
  }

  async deleteEmployee(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    await this.employeesService.deleteEmployee(id);

    return reply.code(HTTP_STATUS.NO_CONTENT).send();
  }

  // Leave Management
  async createLeaveRequest(request: AuthenticatedRequest, reply: FastifyReply) {
    if (!request.user.employeeId) {
      return reply.code(HTTP_STATUS.FORBIDDEN).send({
        success: false,
        error: 'Only employees can request leave',
      });
    }

    const data = request.body as CreateLeaveRequestInput;
    const leave = await this.employeesService.createLeaveRequest(
      request.user.employeeId,
      data
    );

    return reply.code(HTTP_STATUS.CREATED).send({
      success: true,
      message: 'Leave request created successfully',
      data: leave,
    });
  }

  async approveLeaveRequest(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const data = request.body as ApproveLeaveInput;
    const leave = await this.employeesService.approveLeaveRequest(
      id,
      data,
      request.user.id
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      message: 'Leave request processed successfully',
      data: leave,
    });
  }

  async getEmployeeLeaves(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const leaves = await this.employeesService.getEmployeeLeaves(id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: leaves,
    });
  }

  // Attendance Management
  async recordAttendance(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const data = request.body as AttendanceInput;
    const attendance = await this.employeesService.recordAttendance(id, data);

    return reply.code(HTTP_STATUS.CREATED).send({
      success: true,
      message: 'Attendance recorded successfully',
      data: attendance,
    });
  }

  async getEmployeeAttendance(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const { startDate, endDate } = request.query as {
      startDate?: string;
      endDate?: string;
    };

    const attendance = await this.employeesService.getEmployeeAttendance(
      id,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: attendance,
    });
  }

  async getAttendanceStats(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const { month } = request.query as { month: string };

    const stats = await this.employeesService.getAttendanceStats(id, new Date(month));

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: stats,
    });
  }
}
