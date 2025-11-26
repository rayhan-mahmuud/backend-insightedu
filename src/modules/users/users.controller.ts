import { FastifyRequest, FastifyReply } from 'fastify';
import { UsersService } from './users.service';
import { HTTP_STATUS } from '@/config/constants';
import {
  UserQueryInput,
  UpdateUserStatusInput,
  UpdateUserEmailInput,
  ResetUserPasswordInput,
  BulkUpdateUsersInput,
  UserStatsQueryInput,
} from './users.schema';

export class UsersController {
  constructor(private usersService: UsersService) {}

  async getAllUsers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const query = request.query as UserQueryInput;
      const result = await this.usersService.getAllUsers(query);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        data: result,
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async getUserById(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const user = await this.usersService.getUserById(id);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        data: { user },
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.NOT_FOUND).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async updateUserStatus(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const { isActive } = request.body as UpdateUserStatusInput;

      const user = await this.usersService.updateUserStatus(id, isActive);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'User status updated successfully',
        data: { user },
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async updateUserEmail(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const { email } = request.body as UpdateUserEmailInput;

      const user = await this.usersService.updateUserEmail(id, email);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'User email updated successfully',
        data: { user },
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async resetUserPassword(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const { newPassword } = request.body as ResetUserPasswordInput;

      await this.usersService.resetUserPassword(id, newPassword);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'User password reset successfully',
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async invalidateUserSessions(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };

      await this.usersService.invalidateUserSessions(id);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'All user sessions invalidated successfully',
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async bulkUpdateUsers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { userIds, updates } = request.body as BulkUpdateUsersInput;

      const result = await this.usersService.bulkUpdateUsers(userIds, updates);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: `${result.updatedCount} users updated successfully`,
        data: result,
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async getUserStats(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { startDate, endDate } = request.query as UserStatsQueryInput;
      const stats = await this.usersService.getUserStats(startDate, endDate);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        data: stats,
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }
}
