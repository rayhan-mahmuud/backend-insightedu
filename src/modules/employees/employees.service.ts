import { PrismaClient, Employee, Leave, Attendance, Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import {
  CreateEmployeeInput,
  UpdateEmployeeInput,
  EmployeeQueryInput,
  CreateLeaveRequestInput,
  ApproveLeaveInput,
  AttendanceInput,
} from './employees.schema';
import { ERROR_MESSAGES } from '@/config/constants';
import { calculatePagination, buildWhereClause } from '@/utils/helpers';
import { PaginatedResponse } from '@/types';
import emailService from '@/utils/email';
import { Decimal } from '@prisma/client/runtime/library';

export class EmployeesService {
  constructor(private prisma: PrismaClient) {}

  async createEmployee(data: CreateEmployeeInput): Promise<Employee> {
    // Check if email already exists
    const existing = await this.prisma.employee.findUnique({
      where: { email: data.email },
    });

    if (existing) {
      throw new Error('Employee with this email already exists');
    }

    // Create employee
    const employee = await this.prisma.employee.create({
      data: {
        ...data,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
      },
    });

    // Create user account
    const tempPassword = Math.random().toString(36).slice(-8);
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: data.role,
        employeeId: employee.id,
      },
    });

    // Send welcome email with temporary password
    await emailService.sendEmail(
      data.email,
      'Welcome to NSIGHT ERP',
      `
        <h2>Welcome to NSIGHT ERP!</h2>
        <p>Your account has been created.</p>
        <p><strong>Email:</strong> ${data.email}</p>
        <p><strong>Temporary Password:</strong> ${tempPassword}</p>
        <p>Please change your password after first login.</p>
      `
    );

    return employee;
  }

  async getEmployees(query: EmployeeQueryInput): Promise<PaginatedResponse<Employee>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      ...filters
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.EmployeeWhereInput = buildWhereClause(filters);

    const [employees, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: {
            select: {
              assignedTasks: true,
              attendance: true,
              leaves: true,
            },
          },
        },
      }),
      this.prisma.employee.count({ where }),
    ]);

    return {
      data: employees,
      pagination: calculatePagination(page, limit, total),
    };
  }

  async getEmployeeById(id: string): Promise<Employee> {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        assignedTasks: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        attendance: {
          orderBy: { date: 'desc' },
          take: 30,
        },
        leaves: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        payrolls: {
          orderBy: { month: 'desc' },
          take: 12,
        },
      },
    });

    if (!employee) {
      throw new Error(ERROR_MESSAGES.EMPLOYEE_NOT_FOUND);
    }

    return employee;
  }

  async updateEmployee(id: string, data: UpdateEmployeeInput): Promise<Employee> {
    const existing = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error(ERROR_MESSAGES.EMPLOYEE_NOT_FOUND);
    }

    // If email is being updated, check uniqueness
    if (data.email && data.email !== existing.email) {
      const emailExists = await this.prisma.employee.findUnique({
        where: { email: data.email },
      });

      if (emailExists) {
        throw new Error('Email already in use');
      }

      // Update user email as well
      await this.prisma.user.updateMany({
        where: { employeeId: id },
        data: { email: data.email },
      });
    }

    return this.prisma.employee.update({
      where: { id },
      data: {
        ...data,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
      },
    });
  }

  async deleteEmployee(id: string): Promise<void> {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        _count: {
          select: { assignedTasks: true },
        },
      },
    });

    if (!employee) {
      throw new Error(ERROR_MESSAGES.EMPLOYEE_NOT_FOUND);
    }

    if (employee._count.assignedTasks > 0) {
      // Soft delete - deactivate instead
      await this.prisma.employee.update({
        where: { id },
        data: { isActive: false },
      });

      await this.prisma.user.updateMany({
        where: { employeeId: id },
        data: { isActive: false },
      });
    } else {
      // Hard delete if no tasks assigned
      await this.prisma.employee.delete({
        where: { id },
      });
    }
  }

  // Leave Management
  async createLeaveRequest(
    employeeId: string,
    data: CreateLeaveRequestInput
  ): Promise<Leave> {
    const employee = await this.prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new Error(ERROR_MESSAGES.EMPLOYEE_NOT_FOUND);
    }

    const leave = await this.prisma.leave.create({
      data: {
        employeeId,
        type: data.type,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        reason: data.reason,
      },
    });

    // Notify admins
    const admins = await this.prisma.user.findMany({
      where: {
        role: { in: ['SUPER_ADMIN', 'ADMIN'] },
        isActive: true,
      },
    });

    for (const admin of admins) {
      await emailService.sendEmail(
        admin.email,
        'New Leave Request',
        `
          <h2>New Leave Request</h2>
          <p><strong>Employee:</strong> ${employee.name}</p>
          <p><strong>Type:</strong> ${data.type}</p>
          <p><strong>From:</strong> ${data.startDate}</p>
          <p><strong>To:</strong> ${data.endDate}</p>
          <p><strong>Reason:</strong> ${data.reason}</p>
        `
      );
    }

    return leave;
  }

  async approveLeaveRequest(
    leaveId: string,
    data: ApproveLeaveInput,
    approvedBy: string
  ): Promise<Leave> {
    const leave = await this.prisma.leave.findUnique({
      where: { id: leaveId },
      include: { employee: true },
    });

    if (!leave) {
      throw new Error('Leave request not found');
    }

    const updatedLeave = await this.prisma.leave.update({
      where: { id: leaveId },
      data: {
        status: data.approved ? 'APPROVED' : 'REJECTED',
        approvedBy,
        approvedAt: new Date(),
      },
    });

    // Send email to employee
    await emailService.sendLeaveDecisionEmail(leave.employee.email, {
      type: leave.type,
      startDate: leave.startDate,
      endDate: leave.endDate,
      status: data.approved ? 'APPROVED' : 'REJECTED',
    });

    return updatedLeave;
  }

  async getEmployeeLeaves(employeeId: string): Promise<Leave[]> {
    return this.prisma.leave.findMany({
      where: { employeeId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Attendance Management
  async recordAttendance(employeeId: string, data: AttendanceInput): Promise<Attendance> {
    const date = new Date(data.date);
    date.setHours(0, 0, 0, 0);

    // Check if attendance already exists for this date
    const existing = await this.prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId,
          date,
        },
      },
    });

    if (existing) {
      throw new Error('Attendance already recorded for this date');
    }

    const checkIn = new Date(data.checkIn);
    const checkOut = data.checkOut ? new Date(data.checkOut) : null;

    let hours = null;
    if (checkOut) {
      hours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
    }

    return this.prisma.attendance.create({
      data: {
        employeeId,
        date,
        checkIn,
        checkOut,
        hours,
        notes: data.notes,
      },
    });
  }

  async updateAttendance(
    attendanceId: string,
    data: Partial<AttendanceInput>
  ): Promise<Attendance> {
    const attendance = await this.prisma.attendance.findUnique({
      where: { id: attendanceId },
    });

    if (!attendance) {
      throw new Error('Attendance record not found');
    }

    let hours = attendance.hours;
    if (data.checkOut && attendance.checkIn) {
      const checkOut = new Date(data.checkOut);
      hours = new Decimal(
        (checkOut.getTime() - attendance.checkIn.getTime()) / (1000 * 60 * 60)
      );
    }

    return this.prisma.attendance.update({
      where: { id: attendanceId },
      data: {
        ...(data.checkOut ? { checkOut: new Date(data.checkOut) } : {}),
        hours,
        notes: data.notes,
      },
    });
  }

  async getEmployeeAttendance(
    employeeId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<Attendance[]> {
    const where: Prisma.AttendanceWhereInput = {
      employeeId,
      ...(startDate && endDate
        ? {
            date: {
              gte: startDate,
              lte: endDate,
            },
          }
        : {}),
    };

    return this.prisma.attendance.findMany({
      where,
      orderBy: { date: 'desc' },
    });
  }

  async getAttendanceStats(
    employeeId: string,
    month: Date
  ): Promise<{
    totalDays: number;
    presentDays: number;
    totalHours: number;
    averageHours: number;
  }> {
    const startOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
    const endOfMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0);

    const attendance = await this.prisma.attendance.findMany({
      where: {
        employeeId,
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const totalDays = endOfMonth.getDate();
    const presentDays = attendance.length;
    const totalHours = attendance.reduce(
      (sum, att) => sum + (att.hours ? Number(att.hours) : 0),
      0
    );
    const averageHours = presentDays > 0 ? totalHours / presentDays : 0;

    return {
      totalDays,
      presentDays,
      totalHours,
      averageHours,
    };
  }
}
