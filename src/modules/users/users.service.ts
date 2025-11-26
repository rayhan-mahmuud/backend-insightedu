import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import { UserQueryInput } from './users.schema';

export class UsersService {
  constructor(private prisma: PrismaClient) {}

  async getAllUsers(filters: UserQueryInput) {
    const {
      page = 1,
      limit = 10,
      role,
      isActive,
      hasEmployee,
      hasClient,
      search,
    } = filters;

    const skip = (page - 1) * limit;

    const where: any = {};

    if (role) {
      where.role = role;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    if (hasEmployee !== undefined) {
      where.employeeId = hasEmployee ? { not: null } : null;
    }

    if (hasClient !== undefined) {
      where.clientId = hasClient ? { not: null } : null;
    }

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { employee: { name: { contains: search, mode: 'insensitive' } } },
        { client: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
          lastLogin: true,
          createdAt: true,
          updatedAt: true,
          employee: {
            select: {
              id: true,
              name: true,
              email: true,
              isActive: true,
              joiningDate: true,
            },
          },
          client: {
            select: {
              id: true,
              name: true,
              type: true,
              email: true,
              country: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUserById(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        lastLogin: true,
        tokenVersion: true,
        createdAt: true,
        updatedAt: true,
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            rate: true,
            isActive: true,
            dateOfBirth: true,
            joiningDate: true,
          },
        },
        client: {
          select: {
            id: true,
            name: true,
            type: true,
            email: true,
            phone: true,
            country: true,
            timezone: true,
            source: true,
          },
        },
        _count: {
          select: {
            auditLogs: true,
          },
        },
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  async updateUserStatus(userId: string, isActive: boolean) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    return user;
  }

  async updateUserEmail(userId: string, email: string) {
    // Check if email is already taken
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existing && existing.id !== userId) {
      throw new Error('Email is already taken');
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { email },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    return user;
  }

  async resetUserPassword(userId: string, newPassword: string) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 }, // Invalidate all existing tokens
      },
    });
  }

  async invalidateUserSessions(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        tokenVersion: { increment: 1 },
      },
    });
  }

  async bulkUpdateUsers(
    userIds: string[],
    updates: { isActive?: boolean; role?: UserRole }
  ) {
    const result = await this.prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: updates,
    });

    return { updatedCount: result.count };
  }

  async getUserStats(startDate?: Date, endDate?: Date) {
    const where: any = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const [total, byRole, byStatus, recentLogins] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.groupBy({
        by: ['role'],
        where,
        _count: true,
      }),
      this.prisma.user.groupBy({
        by: ['isActive'],
        where,
        _count: true,
      }),
      this.prisma.user.count({
        where: {
          ...where,
          lastLogin: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
          },
        },
      }),
    ]);

    return {
      total,
      byRole: byRole.map((r) => ({ role: r.role, count: r._count })),
      byStatus: byStatus.map((s) => ({ isActive: s.isActive, count: s._count })),
      recentLogins,
    };
  }
}
