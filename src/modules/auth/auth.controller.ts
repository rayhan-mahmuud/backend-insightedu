import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthService } from './auth.service';
import { HTTP_STATUS } from '@/config/constants';
import {
  LoginInput,
  RegisterInput,
  ChangePasswordInput,
  ResetPasswordRequestInput,
  ResetPasswordInput,
  Enable2FAInput,
  RefreshTokenInput,
} from './auth.schema';
import env from '@/config/env';

export class AuthController {
  constructor(private authService: AuthService) {}

  async register(request: FastifyRequest, reply: FastifyReply) {
    try {
      const data = request.body as RegisterInput;
      const user = await this.authService.register(data);

      return reply.code(HTTP_STATUS.CREATED).send({
        success: true,
        message: 'User registered successfully',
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

  async login(request: FastifyRequest, reply: FastifyReply) {
    try {
      const data = request.body as LoginInput;
      const result = await this.authService.login(
        data,
        request.server.jwt.sign.bind(request.server.jwt)
      );

      // --- Set HttpOnly cookies ---
      reply
        .setCookie('access_token', result.accessToken, {
          httpOnly: true,
          secure: env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/',
          maxAge: result.expiresIn, // 15 mins
        })
        .setCookie('refresh_token', result.refreshToken, {
          httpOnly: true,
          secure: env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/auth/refresh',
          maxAge: 7 * 24 * 60 * 60, // 7 days
        });
      console.log('Sanitized User:', result.user);
      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'Login successful',
        data: {
          user: result.user,
        },
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async refreshToken(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { refreshToken } = request.body as RefreshTokenInput;

      if (!refreshToken) {
        return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
          success: false,
          error: 'Refresh token is required',
        });
      }

      const result = await this.authService.refreshToken(
        refreshToken,
        request.server.jwt.verify.bind(request.server.jwt),
        request.server.jwt.sign.bind(request.server.jwt)
      );

      // Replace both tokens with new cookies
      reply
        .setCookie('access_token', result.accessToken, {
          httpOnly: true,
          secure: env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/',
          maxAge: result.expiresIn,
        })
        .setCookie('refresh_token', result.refreshToken, {
          httpOnly: true,
          secure: env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/auth/refresh',
          maxAge: 7 * 24 * 60 * 60,
        });

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'Token refreshed successfully',
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async logout(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = request.user;

      if (user?.id) {
        const { refreshToken } = request.body as RefreshTokenInput;
        if (refreshToken) {
          await this.authService.logout(user.id, refreshToken);
        }
      }
      // Clear both cookies
      reply
        .clearCookie('access_token', { path: '/' })
        .clearCookie('refresh_token', { path: '/auth/refresh' });

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'Logout successful',
      });
    } catch (error) {
      if (error instanceof Error) {
        return reply.code(HTTP_STATUS.INTERNAL_SERVER_ERROR).send({
          success: false,
          error: error.message,
        });
      }
      throw error;
    }
  }

  async getProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = request.user;

      if (!user?.id) {
        return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
          success: false,
          error: 'User not authenticated',
        });
      }

      const profile = await this.authService.getProfile(user.id);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        data: { user: profile },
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

  async updateProfile(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = request.user;

      if (!user?.id) {
        return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
          success: false,
          error: 'User not authenticated',
        });
      }

      const data = request.body as { email?: string };
      const updatedUser = await this.authService.updateProfile(user.id, data);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'Profile updated successfully',
        data: { user: updatedUser },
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

  async changePassword(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = request.user;

      if (!user?.id) {
        return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
          success: false,
          error: 'User not authenticated',
        });
      }

      const data = request.body as ChangePasswordInput;
      await this.authService.changePassword(user.id, data);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'Password changed successfully',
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

  async requestPasswordReset(request: FastifyRequest, reply: FastifyReply) {
    try {
      const data = request.body as ResetPasswordRequestInput;
      await this.authService.requestPasswordReset(data);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message:
          'If an account exists with this email, a password reset link will be sent',
      });
    } catch (error) {
      console.error('Password reset request error:', error);
      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message:
          'If an account exists with this email, a password reset link will be sent',
      });
    }
  }

  async resetPassword(request: FastifyRequest, reply: FastifyReply) {
    try {
      const data = request.body as ResetPasswordInput;
      await this.authService.resetPassword(data);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'Password reset successful. You can now login with your new password.',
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

  async enable2FA(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = request.user;

      if (!user?.id) {
        return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
          success: false,
          error: 'User not authenticated',
        });
      }

      const result = await this.authService.enable2FA(user.id);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: 'Scan the QR code with your authenticator app and verify with a token',
        data: {
          secret: result.secret,
          qrCode: result.qrCode,
        },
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

  async verify2FA(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = request.user;

      if (!user?.id) {
        return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
          success: false,
          error: 'User not authenticated',
        });
      }

      const { token } = request.body as Enable2FAInput;
      const isValid = await this.authService.verify2FA(user.id, token);

      if (!isValid) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: 'Invalid 2FA token',
        });
      }

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: '2FA verified successfully',
        data: { isValid },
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

  async disable2FA(request: FastifyRequest, reply: FastifyReply) {
    try {
      const user = request.user;

      if (!user?.id) {
        return reply.code(HTTP_STATUS.UNAUTHORIZED).send({
          success: false,
          error: 'User not authenticated',
        });
      }

      const { password } = request.body as { password: string };

      if (!password) {
        return reply.code(HTTP_STATUS.BAD_REQUEST).send({
          success: false,
          error: 'Password is required to disable 2FA',
        });
      }

      await this.authService.disable2FA(user.id, password);

      return reply.code(HTTP_STATUS.OK).send({
        success: true,
        message: '2FA disabled successfully',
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

  async healthCheck(request: FastifyRequest, reply: FastifyReply) {
    return reply.code(HTTP_STATUS.OK).send({
      success: true,
      message: 'Auth service is healthy',
      timestamp: new Date().toISOString(),
    });
  }
}
