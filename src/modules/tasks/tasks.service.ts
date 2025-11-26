import { PrismaClient, Task, TaskStatus, Prisma } from '@prisma/client';
import {
  CreateTaskInput,
  UpdateTaskInput,
  TaskQueryInput,
  AddRemarkInput,
  UpdateTaskStatusInput,
} from './tasks.schema';
import { ERROR_MESSAGES } from '@/config/constants';
import {
  calculatePagination,
  buildWhereClause,
  generateCode,
  buildTasksWhereClause,
} from '@/utils/helpers';
import { PaginatedResponse } from '@/types';
import emailService from '@/utils/email';

export class TasksService {
  constructor(private prisma: PrismaClient) {}

  async createTask(data: CreateTaskInput, createdBy: string): Promise<Task> {
    // Verify client exists
    const client = await this.prisma.client.findUnique({
      where: { id: data.clientId },
    });

    if (!client) {
      throw new Error(ERROR_MESSAGES.CLIENT_NOT_FOUND);
    }

    // Verify assignee exists if provided
    if (data.assignedToId) {
      const employee = await this.prisma.employee.findUnique({
        where: { id: data.assignedToId },
      });

      if (!employee) {
        throw new Error(ERROR_MESSAGES.EMPLOYEE_NOT_FOUND);
      }
    }

    // Generate task code
    const taskCode = generateCode('TSK');

    const task = await this.prisma.task.create({
      data: {
        ...data,
        taskCode,
        amountTotal: data.amountTotal || 0,
      },
      include: {
        client: true,
        assignee: true,
      },
    });

    // Send email notification to assignee
    if (task.assignee) {
      await emailService.sendTaskAssignedEmail(task.assignee.email, {
        title: task.title,
        code: task.taskCode,
        deadline: task.deadline || undefined,
      });
    }

    // Create audit log
    await this.prisma.auditLog.create({
      data: {
        userId: createdBy,
        action: 'CREATE',
        entity: 'Task',
        entityId: task.id,
        after: task as any,
      },
    });

    return task;
  }

  async getTasks(query: TaskQueryInput): Promise<PaginatedResponse<Task>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      status,
      type,
      clientId,
      assignedToId,
      startDate,
      endDate,
    } = query;

    const skip = (page - 1) * limit;

    const where = buildTasksWhereClause({
      search,
      status,
      type,
      clientId,
      assignedToId,
      startDate,
      endDate,
      page,
      limit,
      sortBy,
      sortOrder,
    }) as Prisma.TaskWhereInput;

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          client: {
            select: {
              id: true,
              name: true,
              email: true,
              type: true,
            },
          },
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: {
              payments: true,
              files: true,
              remarks: true,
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

  async getTaskById(id: string): Promise<Task> {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        client: true,
        assignee: true,
        payments: {
          orderBy: { date: 'desc' },
        },
        files: {
          orderBy: { createdAt: 'desc' },
        },
        remarks: {
          orderBy: { createdAt: 'desc' },
        },
        invoice: true,
      },
    });

    if (!task) {
      throw new Error(ERROR_MESSAGES.TASK_NOT_FOUND);
    }

    return task;
  }

  async updateTask(id: string, data: UpdateTaskInput, updatedBy: string): Promise<Task> {
    const existing = await this.prisma.task.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error(ERROR_MESSAGES.TASK_NOT_FOUND);
    }

    // Verify assignee exists if being updated
    if (data.assignedToId) {
      const employee = await this.prisma.employee.findUnique({
        where: { id: data.assignedToId },
      });

      if (!employee) {
        throw new Error(ERROR_MESSAGES.EMPLOYEE_NOT_FOUND);
      }
    }

    const task = await this.prisma.task.update({
      where: { id },
      data,
      include: {
        client: true,
        assignee: true,
      },
    });

    // Create audit log
    await this.prisma.auditLog.create({
      data: {
        userId: updatedBy,
        action: 'UPDATE',
        entity: 'Task',
        entityId: task.id,
        before: existing as any,
        after: task as any,
      },
    });

    return task;
  }

  async updateTaskStatus(
    id: string,
    data: UpdateTaskStatusInput,
    updatedBy: string
  ): Promise<Task> {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        client: true,
        assignee: true,
      },
    });

    if (!task) {
      throw new Error(ERROR_MESSAGES.TASK_NOT_FOUND);
    }

    const oldStatus = task.status;

    // Update task status
    const updatedTask = await this.prisma.task.update({
      where: { id },
      data: { status: data.status },
      include: {
        client: true,
        assignee: true,
      },
    });

    // Add remark if provided
    if (data.remark) {
      await this.prisma.taskRemark.create({
        data: {
          taskId: id,
          remark: data.remark,
          createdBy: updatedBy,
        },
      });
    }

    // Send email notification if task is completed
    if (data.status === TaskStatus.COMPLETED && oldStatus !== TaskStatus.COMPLETED) {
      await emailService.sendTaskCompletedEmail(task.client.email, {
        title: task.title,
        code: task.taskCode,
      });

      // TODO: Generate and send invoice
    }

    // Create audit log
    await this.prisma.auditLog.create({
      data: {
        userId: updatedBy,
        action: 'UPDATE_STATUS',
        entity: 'Task',
        entityId: task.id,
        before: { status: oldStatus } as any,
        after: { status: data.status } as any,
      },
    });

    return updatedTask;
  }

  async deleteTask(id: string, deletedBy: string): Promise<void> {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        _count: {
          select: { payments: true },
        },
      },
    });

    if (!task) {
      throw new Error(ERROR_MESSAGES.TASK_NOT_FOUND);
    }

    if (task._count.payments > 0) {
      throw new Error('Cannot delete task with existing payments');
    }

    await this.prisma.task.delete({
      where: { id },
    });

    // Create audit log
    await this.prisma.auditLog.create({
      data: {
        userId: deletedBy,
        action: 'DELETE',
        entity: 'Task',
        entityId: id,
        before: task as any,
      },
    });
  }

  async addRemark(taskId: string, data: AddRemarkInput, createdBy: string): Promise<any> {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new Error(ERROR_MESSAGES.TASK_NOT_FOUND);
    }

    const remark = await this.prisma.taskRemark.create({
      data: {
        taskId,
        remark: data.remark,
        hoursLogged: data.hoursLogged,
        createdBy,
      },
    });

    return remark;
  }

  async getTaskRemarks(taskId: string): Promise<any[]> {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new Error(ERROR_MESSAGES.TASK_NOT_FOUND);
    }

    return this.prisma.taskRemark.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getTaskFiles(taskId: string): Promise<any[]> {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new Error(ERROR_MESSAGES.TASK_NOT_FOUND);
    }

    return this.prisma.file.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async assignTask(
    taskId: string,
    employeeId: string,
    assignedBy: string
  ): Promise<Task> {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new Error(ERROR_MESSAGES.TASK_NOT_FOUND);
    }

    const employee = await this.prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new Error(ERROR_MESSAGES.EMPLOYEE_NOT_FOUND);
    }

    const updatedTask = await this.prisma.task.update({
      where: { id: taskId },
      data: { assignedToId: employeeId },
      include: {
        client: true,
        assignee: true,
      },
    });

    // Send email notification
    await emailService.sendTaskAssignedEmail(employee.email, {
      title: updatedTask.title,
      code: updatedTask.taskCode,
      deadline: updatedTask.deadline || undefined,
    });

    // Create audit log
    await this.prisma.auditLog.create({
      data: {
        userId: assignedBy,
        action: 'ASSIGN',
        entity: 'Task',
        entityId: taskId,
        before: { assignedToId: task.assignedToId } as any,
        after: { assignedToId: employeeId } as any,
      },
    });

    return updatedTask;
  }

  async getMyTasks(
    employeeId: string,
    query: { status?: TaskStatus; page?: number; limit?: number }
  ): Promise<PaginatedResponse<Task>> {
    const { status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.TaskWhereInput = {
      assignedToId: employeeId,
      ...(status ? { status } : {}),
    };

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          client: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
          _count: {
            select: {
              remarks: true,
              files: true,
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
