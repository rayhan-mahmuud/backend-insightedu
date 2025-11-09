import { FastifyReply } from 'fastify';
import { AuthenticatedRequest } from '@/types';
import { TasksService } from './tasks.service';
import { HTTP_STATUS } from '@/config/constants';
import {
  CreateTaskInput,
  UpdateTaskInput,
  TaskQueryInput,
  AddRemarkInput,
  UpdateTaskStatusInput,
} from './tasks.schema';

export class TasksController {
  constructor(private tasksService: TasksService) {}

  async createTask(request: AuthenticatedRequest, reply: FastifyReply) {
    const data = request.body as CreateTaskInput;
    const task = await this.tasksService.createTask(data, request.user.id);

    return reply.code(HTTP_STATUS.CREATED).send({
      success: true,
      message: 'Task created successfully',
      data: task,
    });
  }

  async getTasks(request: AuthenticatedRequest, reply: FastifyReply) {
    const query = request.query as TaskQueryInput;
    const result = await this.tasksService.getTasks(query);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  }

  async getTaskById(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const task = await this.tasksService.getTaskById(id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: task,
    });
  }

  async updateTask(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const data = request.body as UpdateTaskInput;
    const task = await this.tasksService.updateTask(id, data, request.user.id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      message: 'Task updated successfully',
      data: task,
    });
  }

  async updateTaskStatus(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const data = request.body as UpdateTaskStatusInput;
    const task = await this.tasksService.updateTaskStatus(id, data, request.user.id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      message: 'Task status updated successfully',
      data: task,
    });
  }

  async deleteTask(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    await this.tasksService.deleteTask(id, request.user.id);

    return reply.code(HTTP_STATUS.NO_CONTENT).send();
  }

  async addRemark(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const data = request.body as AddRemarkInput;
    const remark = await this.tasksService.addRemark(id, data, request.user.id);

    return reply.code(HTTP_STATUS.CREATED).send({
      success: true,
      message: 'Remark added successfully',
      data: remark,
    });
  }

  async getTaskRemarks(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const remarks = await this.tasksService.getTaskRemarks(id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: remarks,
    });
  }

  async getTaskFiles(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const files = await this.tasksService.getTaskFiles(id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: files,
    });
  }

  async assignTask(request: AuthenticatedRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const { employeeId } = request.body as { employeeId: string };
    const task = await this.tasksService.assignTask(id, employeeId, request.user.id);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      message: 'Task assigned successfully',
      data: task,
    });
  }

  async getMyTasks(request: AuthenticatedRequest, reply: FastifyReply) {
    if (!request.user.employeeId) {
      return reply.code(HTTP_STATUS.FORBIDDEN).send({
        success: false,
        error: 'Only employees can access this endpoint',
      });
    }

    const query = request.query as any;
    const result = await this.tasksService.getMyTasks(request.user.employeeId, query);

    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  }
}
