import { PrismaClient, Prisma } from '@prisma/client';
import { getDateRange } from '@/utils/helpers';

export class ReportsService {
  constructor(private prisma: PrismaClient) {}

  async getDashboardStats(period: 'today' | 'week' | 'month' | 'year' = 'month') {
    const { start, end } = getDateRange(period);

    const [
      totalClients,
      totalTasks,
      totalRevenue,
      totalExpenses,
      activeTasks,
      completedTasks,
      pendingPayments,
    ] = await Promise.all([
      // Total clients
      this.prisma.client.count(),

      // Total tasks
      this.prisma.task.count({
        where: {
          createdAt: { gte: start, lte: end },
        },
      }),

      // Total revenue
      this.prisma.payment.aggregate({
        where: {
          date: { gte: start, lte: end },
        },
        _sum: { amount: true },
      }),

      // Total expenses
      this.prisma.expense.aggregate({
        where: {
          date: { gte: start, lte: end },
        },
        _sum: { amount: true },
      }),

      // Active tasks
      this.prisma.task.count({
        where: {
          status: { in: ['PENDING', 'IN_PROGRESS'] },
        },
      }),

      // Completed tasks
      this.prisma.task.count({
        where: {
          status: 'COMPLETED',
          updatedAt: { gte: start, lte: end },
        },
      }),

      // Pending payments
      this.prisma.task.aggregate({
        where: {
          status: { not: 'CANCELLED' },
        },
        _sum: { amountTotal: true, amountPaid: true },
      }),
    ]);

    const revenue = Number(totalRevenue._sum.amount || 0);
    const expenses = Number(totalExpenses._sum.amount || 0);
    const profit = revenue - expenses;
    const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

    const totalAmount = Number(pendingPayments._sum.amountTotal || 0);
    const totalPaid = Number(pendingPayments._sum.amountPaid || 0);
    const pendingAmount = totalAmount - totalPaid;

    return {
      period,
      clients: {
        total: totalClients,
      },
      tasks: {
        total: totalTasks,
        active: activeTasks,
        completed: completedTasks,
      },
      finance: {
        revenue,
        expenses,
        profit,
        profitMargin: profitMargin.toFixed(2),
        pendingPayments: pendingAmount,
      },
    };
  }

  async getRevenueReport(startDate: Date, endDate: Date) {
    const payments = await this.prisma.payment.findMany({
      where: {
        date: { gte: startDate, lte: endDate },
      },
      include: {
        task: {
          select: {
            title: true,
            taskCode: true,
          },
        },
        client: {
          select: {
            name: true,
            type: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    });

    const totalRevenue = payments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const byClient = payments.reduce((acc, payment) => {
      const clientName = payment.client.name;
      acc[clientName] = (acc[clientName] || 0) + Number(payment.amount);
      return acc;
    }, {} as Record<string, number>);

    const byMonth = payments.reduce((acc, payment) => {
      const month = payment.date.toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + Number(payment.amount);
      return acc;
    }, {} as Record<string, number>);

    return {
      totalRevenue,
      payments,
      byClient,
      byMonth,
    };
  }

  async getTasksReport(startDate?: Date, endDate?: Date) {
    const where: Prisma.TaskWhereInput = {};

    if (startDate && endDate) {
      where.createdAt = { gte: startDate, lte: endDate };
    }

    const tasks = await this.prisma.task.findMany({
      where,
      include: {
        client: {
          select: {
            name: true,
            type: true,
          },
        },
        assignee: {
          select: {
            name: true,
          },
        },
      },
    });

    const byStatus = tasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byType = tasks.reduce((acc, task) => {
      acc[task.type] = (acc[task.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byClient = tasks.reduce((acc, task) => {
      const clientName = task.client.name;
      acc[clientName] = (acc[clientName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total: tasks.length,
      tasks,
      byStatus,
      byType,
      byClient,
    };
  }

  async getClientReport(clientId: string, startDate?: Date, endDate?: Date) {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
      include: {
        tasks: {
          where:
            startDate && endDate ? { createdAt: { gte: startDate, lte: endDate } } : {},
          include: {
            payments: true,
          },
        },
        payments: {
          where: startDate && endDate ? { date: { gte: startDate, lte: endDate } } : {},
        },
      },
    });

    if (!client) {
      throw new Error('Client not found');
    }

    const totalTasks = client.tasks.length;
    const completedTasks = client.tasks.filter((t) => t.status === 'COMPLETED').length;

    const totalAmount = client.tasks.reduce(
      (sum, task) => sum + Number(task.amountTotal),
      0
    );

    const totalPaid = client.payments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0
    );

    const balance = totalAmount - totalPaid;

    return {
      client: {
        id: client.id,
        name: client.name,
        type: client.type,
        email: client.email,
      },
      tasks: {
        total: totalTasks,
        completed: completedTasks,
        completionRate:
          totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(2) : 0,
      },
      finance: {
        totalAmount,
        totalPaid,
        balance,
      },
      recentTasks: client.tasks.slice(0, 10),
      recentPayments: client.payments.slice(0, 10),
    };
  }

  async getEmployeeReport(employeeId: string, month: Date) {
    const startOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
    const endOfMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0);

    const employee = await this.prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        assignedTasks: {
          where: {
            createdAt: { gte: startOfMonth, lte: endOfMonth },
          },
        },
        attendance: {
          where: {
            date: { gte: startOfMonth, lte: endOfMonth },
          },
        },
        leaves: {
          where: {
            startDate: { lte: endOfMonth },
            endDate: { gte: startOfMonth },
          },
        },
      },
    });

    if (!employee) {
      throw new Error('Employee not found');
    }

    const totalTasks = employee.assignedTasks.length;
    const completedTasks = employee.assignedTasks.filter(
      (t) => t.status === 'COMPLETED'
    ).length;

    const totalAttendance = employee.attendance.length;
    const totalHours = employee.attendance.reduce(
      (sum, att) => sum + (att.hours ? Number(att.hours) : 0),
      0
    );

    const approvedLeaves = employee.leaves.filter((l) => l.status === 'APPROVED').length;

    return {
      employee: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
      },
      tasks: {
        total: totalTasks,
        completed: completedTasks,
        completionRate:
          totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(2) : 0,
      },
      attendance: {
        daysPresent: totalAttendance,
        totalHours: totalHours.toFixed(2),
        averageHours: totalAttendance > 0 ? (totalHours / totalAttendance).toFixed(2) : 0,
      },
      leaves: {
        approved: approvedLeaves,
      },
    };
  }

  async getProfitLossReport(startDate: Date, endDate: Date) {
    const [payments, expenses] = await Promise.all([
      this.prisma.payment.findMany({
        where: {
          date: { gte: startDate, lte: endDate },
        },
      }),
      this.prisma.expense.findMany({
        where: {
          date: { gte: startDate, lte: endDate },
        },
      }),
    ]);

    const revenue = payments.reduce((sum, payment) => sum + Number(payment.amount), 0);

    const totalExpenses = expenses.reduce(
      (sum, expense) => sum + Number(expense.amount),
      0
    );

    const profit = revenue - totalExpenses;
    const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

    const expensesByCategory = expenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount);
      return acc;
    }, {} as Record<string, number>);

    const monthlyBreakdown: Record<string, any> = {};

    payments.forEach((payment) => {
      const month = payment.date.toISOString().slice(0, 7);
      if (!monthlyBreakdown[month]) {
        monthlyBreakdown[month] = { revenue: 0, expenses: 0, profit: 0 };
      }
      monthlyBreakdown[month].revenue += Number(payment.amount);
    });

    expenses.forEach((expense) => {
      const month = expense.date.toISOString().slice(0, 7);
      if (!monthlyBreakdown[month]) {
        monthlyBreakdown[month] = { revenue: 0, expenses: 0, profit: 0 };
      }
      monthlyBreakdown[month].expenses += Number(expense.amount);
    });

    Object.keys(monthlyBreakdown).forEach((month) => {
      monthlyBreakdown[month].profit =
        monthlyBreakdown[month].revenue - monthlyBreakdown[month].expenses;
    });

    return {
      period: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      summary: {
        revenue,
        expenses: totalExpenses,
        profit,
        profitMargin: profitMargin.toFixed(2),
      },
      expensesByCategory,
      monthlyBreakdown,
    };
  }

  async getMarketingReport(startDate?: Date, endDate?: Date) {
    const where: Prisma.MarketingCampaignWhereInput = {};

    if (startDate && endDate) {
      where.startDate = { gte: startDate, lte: endDate };
    }

    const campaigns = await this.prisma.marketingCampaign.findMany({
      where,
      include: {
        stats: true,
      },
    });

    const totalSpend = campaigns.reduce((sum, campaign) => {
      return sum + campaign.stats.reduce((s, stat) => s + Number(stat.spend), 0);
    }, 0);

    const totalLeads = campaigns.reduce((sum, campaign) => {
      return sum + campaign.stats.reduce((s, stat) => s + stat.leads, 0);
    }, 0);

    const totalConversions = campaigns.reduce((sum, campaign) => {
      return sum + campaign.stats.reduce((s, stat) => s + stat.conversions, 0);
    }, 0);

    const totalRevenue = campaigns.reduce((sum, campaign) => {
      return sum + campaign.stats.reduce((s, stat) => s + Number(stat.revenue), 0);
    }, 0);

    const roi = totalSpend > 0 ? ((totalRevenue - totalSpend) / totalSpend) * 100 : 0;
    const conversionRate = totalLeads > 0 ? (totalConversions / totalLeads) * 100 : 0;

    const byChannel = campaigns.reduce((acc, campaign) => {
      if (!acc[campaign.channel]) {
        acc[campaign.channel] = {
          spend: 0,
          leads: 0,
          conversions: 0,
          revenue: 0,
        };
      }
      campaign.stats.forEach((stat) => {
        acc[campaign.channel].spend += Number(stat.spend);
        acc[campaign.channel].leads += stat.leads;
        acc[campaign.channel].conversions += stat.conversions;
        acc[campaign.channel].revenue += Number(stat.revenue);
      });
      return acc;
    }, {} as Record<string, any>);

    return {
      summary: {
        totalCampaigns: campaigns.length,
        totalSpend,
        totalLeads,
        totalConversions,
        totalRevenue,
        roi: roi.toFixed(2),
        conversionRate: conversionRate.toFixed(2),
      },
      campaigns,
      byChannel,
    };
  }
}
