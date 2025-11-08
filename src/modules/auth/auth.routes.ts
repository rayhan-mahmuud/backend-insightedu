import { FastifyInstance } from 'fastify';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { authenticate } from '@/middlewares/auth.middleware';
import { authorize, checkPermission } from '@/middlewares/rbac.middleware';
import { validateBody } from '@/middlewares/validation.middleware';
import {
  loginSchema,
  registerSchema,
  changePasswordSchema,
  resetPasswordRequestSchema,
  resetPasswordSchema,
  enable2FASchema,
  refreshTokenSchema,
} from './auth.schema';
import { UserRole } from '@prisma/client';

export default async function authRoutes(server: FastifyInstance) {
  const authService = new AuthService(server.prisma);
  const authController = new AuthController(authService);

  // Public routes (no authentication required)

  /**
   * Login user
   */
  server.post(
    '/login',
    {
      preHandler: [validateBody(loginSchema)],
      schema: {
        tags: ['Auth'],
        summary: 'Login user',
        description: 'Authenticate user and return access and refresh tokens',
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' },
            twoFAToken: { type: 'string', minLength: 6, maxLength: 16 },
          },
        },
        response: {
          200: {
            description: 'Login successful',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              data: {
                type: 'object',
                properties: {
                  accessToken: { type: 'string' },
                  refreshToken: { type: 'string' },
                  expiresIn: { type: 'number' },
                  user: { type: 'object' },
                },
              },
            },
          },
          401: {
            description: 'Invalid credentials',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.login.bind(authController)
  );

  /**
   * Refresh access token
   */
  server.post(
    '/refresh',
    {
      preHandler: [validateBody(refreshTokenSchema)],
      schema: {
        tags: ['Auth'],
        summary: 'Refresh access token',
        description: 'Get a new access token using refresh token',
        body: {
          type: 'object',
          required: ['refreshToken'],
          properties: {
            refreshToken: { type: 'string' },
          },
        },
        response: {
          200: {
            description: 'Token refreshed successfully',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              data: {
                type: 'object',
                properties: {
                  accessToken: { type: 'string' },
                  refreshToken: { type: 'string' },
                  expiresIn: { type: 'number' },
                },
              },
            },
          },
          401: {
            description: 'Invalid refresh token',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.refreshToken.bind(authController)
  );

  /**
   * Request password reset
   */
  server.post(
    '/forgot-password',
    {
      preHandler: [validateBody(resetPasswordRequestSchema)],
      schema: {
        tags: ['Auth'],
        summary: 'Request password reset',
        description: 'Send password reset email to user',
        body: {
          type: 'object',
          required: ['email'],
          properties: {
            email: { type: 'string', format: 'email' },
          },
        },
        response: {
          200: {
            description: 'Password reset email sent',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
            },
          },
        },
      },
    },
    authController.requestPasswordReset.bind(authController)
  );

  /**
   * Reset password with token
   */
  server.post(
    '/reset-password',
    {
      preHandler: [validateBody(resetPasswordSchema)],
      schema: {
        tags: ['Auth'],
        summary: 'Reset password',
        description: 'Reset user password using reset token',
        body: {
          type: 'object',
          required: ['token', 'newPassword'],
          properties: {
            token: { type: 'string' },
            newPassword: { type: 'string', minLength: 8 },
          },
        },
        response: {
          200: {
            description: 'Password reset successful',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
            },
          },
          400: {
            description: 'Invalid or expired token',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.resetPassword.bind(authController)
  );

  /**
   * Health check
   */
  server.get(
    '/health',
    {
      schema: {
        tags: ['Auth'],
        summary: 'Health check',
        description: 'Check if auth service is healthy',
        response: {
          200: {
            description: 'Service is healthy',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              timestamp: { type: 'string' },
            },
          },
        },
      },
    },
    authController.healthCheck.bind(authController)
  );

  // Super Admin only routes

  /**
   * Register a new user (Super Admin only)
   */
  server.post(
    '/register',
    {
      preHandler: [
        authenticate,
        authorize(UserRole.SUPER_ADMIN),
        validateBody(registerSchema),
      ],
      schema: {
        tags: ['Auth', 'Admin'],
        summary: 'Register a new user',
        description: 'Create a new user account (Super Admin only)',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['email', 'password', 'role', 'name'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            role: {
              type: 'string',
              enum: ['SUPER_ADMIN', 'ADMIN', 'EMPLOYEE', 'CLIENT'],
              description: 'User role',
            },
            name: { type: 'string', minLength: 2 },
            employeeId: {
              type: 'string',
              format: 'uuid',
              description: 'Required for EMPLOYEE role',
            },
            clientId: {
              type: 'string',
              format: 'uuid',
              description: 'Required for CLIENT role',
            },
          },
        },
        response: {
          201: {
            description: 'User registered successfully',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              data: {
                type: 'object',
                properties: {
                  user: { type: 'object' },
                },
              },
            },
          },
          400: {
            description: 'Bad request',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
          403: {
            description: 'Forbidden - Super Admin access required',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.register.bind(authController)
  );

  // Protected routes (authentication required)

  /**
   * Get current user profile
   */
  server.get(
    '/profile',
    {
      preHandler: [authenticate],
      schema: {
        tags: ['Auth'],
        summary: 'Get user profile',
        description: 'Get current authenticated user profile',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'User profile retrieved',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              data: {
                type: 'object',
                properties: {
                  user: { type: 'object' },
                },
              },
            },
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.getProfile.bind(authController)
  );

  /**
   * Update user profile
   */
  server.patch(
    '/profile',
    {
      preHandler: [authenticate],
      schema: {
        tags: ['Auth'],
        summary: 'Update user profile',
        description: 'Update current user profile information',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          properties: {
            email: { type: 'string', format: 'email' },
          },
        },
        response: {
          200: {
            description: 'Profile updated successfully',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              data: {
                type: 'object',
                properties: {
                  user: { type: 'object' },
                },
              },
            },
          },
          400: {
            description: 'Bad request',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.updateProfile.bind(authController)
  );

  /**
   * Change password
   */
  server.post(
    '/change-password',
    {
      preHandler: [authenticate, validateBody(changePasswordSchema)],
      schema: {
        tags: ['Auth'],
        summary: 'Change password',
        description: 'Change user password (requires current password)',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['currentPassword', 'newPassword'],
          properties: {
            currentPassword: { type: 'string' },
            newPassword: { type: 'string', minLength: 8 },
          },
        },
        response: {
          200: {
            description: 'Password changed successfully',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
            },
          },
          400: {
            description: 'Invalid current password',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.changePassword.bind(authController)
  );

  /**
   * Logout user
   */
  server.post(
    '/logout',
    {
      preHandler: [authenticate],
      schema: {
        tags: ['Auth'],
        summary: 'Logout user',
        description: 'Logout user and invalidate refresh token',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          properties: {
            refreshToken: { type: 'string' },
          },
        },
        response: {
          200: {
            description: 'Logout successful',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
            },
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.logout.bind(authController)
  );

  // 2FA routes

  /**
   * Enable 2FA
   */
  server.post(
    '/2fa/enable',
    {
      preHandler: [authenticate],
      schema: {
        tags: ['Auth', '2FA'],
        summary: 'Enable 2FA',
        description: 'Enable two-factor authentication for user',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: '2FA setup initiated',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              data: {
                type: 'object',
                properties: {
                  secret: { type: 'string' },
                  qrCode: { type: 'string' },
                },
              },
            },
          },
          400: {
            description: 'Bad request',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.enable2FA.bind(authController)
  );

  /**
   * Verify 2FA token
   */
  server.post(
    '/2fa/verify',
    {
      preHandler: [authenticate, validateBody(enable2FASchema)],
      schema: {
        tags: ['Auth', '2FA'],
        summary: 'Verify 2FA token',
        description: 'Verify 2FA token to complete setup or authentication',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['token'],
          properties: {
            token: { type: 'string', minLength: 6, maxLength: 6 },
          },
        },
        response: {
          200: {
            description: '2FA verified successfully',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              data: {
                type: 'object',
                properties: {
                  isValid: { type: 'boolean' },
                },
              },
            },
          },
          400: {
            description: 'Invalid token',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.verify2FA.bind(authController)
  );

  /**
   * Disable 2FA
   */
  server.post(
    '/2fa/disable',
    {
      preHandler: [authenticate],
      schema: {
        tags: ['Auth', '2FA'],
        summary: 'Disable 2FA',
        description: 'Disable two-factor authentication (requires password)',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['password'],
          properties: {
            password: { type: 'string' },
          },
        },
        response: {
          200: {
            description: '2FA disabled successfully',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
            },
          },
          400: {
            description: 'Invalid password',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
          401: {
            description: 'Unauthorized',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              error: { type: 'string' },
            },
          },
        },
      },
    },
    authController.disable2FA.bind(authController)
  );
}
