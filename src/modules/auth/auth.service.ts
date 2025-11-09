import { PrismaClient, User } from '@prisma/client';
import bcrypt from 'bcrypt';
import { authenticator } from 'otplib';
import crypto from 'crypto';
import { JWTPayload, TokenResponse } from '@/types/auth.types';
import {
  LoginInput,
  RegisterInput,
  ChangePasswordInput,
  ResetPasswordRequestInput,
  ResetPasswordInput,
} from './auth.schema';
import { ERROR_MESSAGES } from '@/config/constants';
import env from '@/config/env';
import emailService from '@/utils/email';

// Type for user without sensitive fields
type SafeUser = Omit<User, 'passwordHash' | 'twoFASecret' | 'tokenVersion'>;

// Type for user with relations
type UserWithRelations = User & {
  employee?: any | null;
  client?: any | null;
};

export class AuthService {
  private readonly SALT_ROUNDS = 12;
  private readonly RESET_TOKEN_EXPIRY = 60 * 60 * 1000; // 1 hour in ms
  private readonly ACCESS_TOKEN_EXPIRY = 15 * 60; // 15 minutes in seconds
  private readonly REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60; // 7 days in seconds

  constructor(private prisma: PrismaClient) {}

  /**
   * Register a new user
   */
  async register(data: RegisterInput): Promise<SafeUser> {
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new Error(ERROR_MESSAGES.EMAIL_ALREADY_EXISTS);
    }

    // Validate employee or client ID based on role
    if (data.employeeId) {
      const employee = await this.prisma.employee.findUnique({
        where: { id: data.employeeId },
      });
      if (!employee) {
        throw new Error('Invalid employee ID');
      }
    }

    if (data.clientId) {
      const client = await this.prisma.client.findUnique({
        where: { id: data.clientId },
      });
      if (!client) {
        throw new Error('Invalid client ID');
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, this.SALT_ROUNDS);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: data.role,
        employeeId: data.employeeId,
        clientId: data.clientId,
      },
    });

    // Send welcome email
    await this.sendWelcomeEmail(user.email);

    return this.sanitizeUser(user);
  }

  /**
   * Authenticate user and return tokens
   */
  async login(
    data: LoginInput,
    jwtSign: (payload: JWTPayload) => string
  ): Promise<TokenResponse & { user: SafeUser }> {
    // Find user with relations
    const user = await this.prisma.user.findUnique({
      where: { email: data.email },
      include: {
        employee: true,
        client: true,
      },
    });

    if (!user) {
      throw new Error(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    if (!user.isActive) {
      throw new Error('Account is disabled. Please contact support.');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(data.password, user.passwordHash);

    if (!isValidPassword) {
      // Log failed attempt
      await this.logFailedLoginAttempt(user.id);
      throw new Error(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    // Check 2FA if enabled
    if (user.twoFASecret) {
      if (!data.twoFAToken) {
        throw new Error('2FA token is required');
      }

      const isValid2FA = authenticator.verify({
        token: data.twoFAToken,
        secret: user.twoFASecret,
      });

      if (!isValid2FA) {
        throw new Error('Invalid 2FA token');
      }
    }

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    // Generate tokens
    const tokens = await this.generateTokens(user, jwtSign);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Generate access and refresh tokens
   */
  private async generateTokens(
    user: User,
    jwtSign: (payload: JWTPayload) => string
  ): Promise<TokenResponse> {
    const basePayload: JWTPayload = {
      userId: user.id,
      id: user.id,
      email: user.email,
      role: user.role,
      employeeId: user.employeeId || undefined,
      clientId: user.clientId || undefined,
      tokenVersion: user.tokenVersion,
    };

    const accessToken = jwtSign({
      ...basePayload,
      type: 'access',
    });

    const refreshToken = jwtSign({
      ...basePayload,
      type: 'refresh',
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: this.ACCESS_TOKEN_EXPIRY,
    };
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(
    refreshToken: string,
    jwtVerify: (token: string) => JWTPayload,
    jwtSign: (payload: JWTPayload) => string
  ): Promise<TokenResponse> {
    try {
      const payload = jwtVerify(refreshToken);

      if (payload.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.userId },
      });

      if (!user || !user.isActive) {
        throw new Error('Invalid refresh token');
      }

      // Verify token version
      if (payload.tokenVersion !== user.tokenVersion) {
        throw new Error('Token has been invalidated');
      }

      // Increment token version to invalidate old tokens
      const updatedUser = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          tokenVersion: user.tokenVersion + 1,
        },
      });

      // Generate new tokens with new version
      return await this.generateTokens(updatedUser, jwtSign);
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId: string, data: ChangePasswordInput): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(data.currentPassword, user.passwordHash);

    if (!isValidPassword) {
      throw new Error('Current password is incorrect');
    }

    // Check if new password is same as old password
    const isSamePassword = await bcrypt.compare(data.newPassword, user.passwordHash);
    if (isSamePassword) {
      throw new Error('New password must be different from current password');
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(data.newPassword, this.SALT_ROUNDS);

    // Update password AND increment token version
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: newPasswordHash,
        tokenVersion: { increment: 1 }, // Invalidate all tokens
        updatedAt: new Date(),
      },
    });

    // Send confirmation email
    await emailService.sendEmail(
      user.email,
      'Password Changed',
      `
        <h2>Password Changed Successfully</h2>
        <p>Your password has been changed successfully.</p>
        <p>All active sessions have been logged out for security.</p>
        <p>If you did not make this change, please contact support immediately.</p>
      `
    );
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(data: ResetPasswordRequestInput): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      // Don't reveal if user exists (security best practice)
      return;
    }

    // Generate secure reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = await bcrypt.hash(resetToken, this.SALT_ROUNDS);
    const resetTokenExpiry = new Date(Date.now() + this.RESET_TOKEN_EXPIRY);

    // Store reset token in database
    await this.prisma.passwordReset.create({
      data: {
        userId: user.id,
        token: resetTokenHash,
        expiresAt: resetTokenExpiry,
      },
    });

    // Generate reset URL
    const resetUrl = `${
      env.FRONTEND_URL
    }/reset-password?token=${resetToken}&email=${encodeURIComponent(user.email)}`;

    // Send email
    await emailService.sendEmail(
      user.email,
      'Password Reset Request',
      `
        <h2>Password Reset</h2>
        <p>You requested a password reset. Click the link below to reset your password:</p>
        <p><a href="${resetUrl}">Reset Password</a></p>
        <p>This link expires in 1 hour.</p>
        <p>If you did not request this, please ignore this email.</p>
      `
    );
  }

  /**
   * Reset password using token
   */
  async resetPassword(data: ResetPasswordInput): Promise<void> {
    // Find valid reset token
    const resetRequest = await this.prisma.passwordReset.findFirst({
      where: {
        expiresAt: { gte: new Date() },
        usedAt: null,
      },
      include: {
        user: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!resetRequest) {
      throw new Error('Invalid or expired reset token');
    }

    // Verify token
    const isValidToken = await bcrypt.compare(data.token, resetRequest.token);
    if (!isValidToken) {
      throw new Error('Invalid reset token');
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(data.newPassword, this.SALT_ROUNDS);

    // Update password, mark token as used, and increment token version
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetRequest.userId },
        data: {
          passwordHash: newPasswordHash,
          tokenVersion: { increment: 1 }, // Invalidate all existing tokens
          updatedAt: new Date(),
        },
      }),
      this.prisma.passwordReset.update({
        where: { id: resetRequest.id },
        data: { usedAt: new Date() },
      }),
    ]);

    // Send confirmation email
    await emailService.sendEmail(
      resetRequest.user.email,
      'Password Reset Successful',
      `
        <h2>Password Reset Successful</h2>
        <p>Your password has been reset successfully.</p>
        <p>All active sessions have been logged out for security.</p>
        <p>If you did not make this change, please contact support immediately.</p>
      `
    );
  }

  /**
   * Enable 2FA for user
   */
  async enable2FA(userId: string): Promise<{ secret: string; qrCode: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    if (user.twoFASecret) {
      throw new Error('2FA is already enabled');
    }

    const secret = authenticator.generateSecret();

    // Store secret (will be confirmed after verification)
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFASecret: secret },
    });

    const qrCode = authenticator.keyuri(user.email, 'NSIGHT ERP', secret);

    return { secret, qrCode };
  }

  /**
   * Verify and confirm 2FA setup
   */
  async verify2FA(userId: string, token: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.twoFASecret) {
      throw new Error('2FA not enabled');
    }

    const isValid = authenticator.verify({
      token,
      secret: user.twoFASecret,
    });

    if (!isValid) {
      throw new Error('Invalid 2FA token');
    }

    return true;
  }

  /**
   * Disable 2FA for user
   */
  async disable2FA(userId: string, password: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    // Verify password before disabling 2FA
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new Error('Invalid password');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFASecret: null },
    });

    // Send notification email
    await emailService.sendEmail(
      user.email,
      '2FA Disabled',
      `
        <h2>Two-Factor Authentication Disabled</h2>
        <p>2FA has been disabled for your account.</p>
        <p>If you did not make this change, please contact support immediately.</p>
      `
    );
  }

  /**
   * Get user profile
   */
  async getProfile(userId: string): Promise<SafeUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        employee: true,
        client: true,
      },
    });

    if (!user) {
      throw new Error(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    return this.sanitizeUser(user);
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, data: { email?: string }): Promise<SafeUser> {
    // Check if email is already taken
    if (data.email) {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser && existingUser.id !== userId) {
        throw new Error('Email already in use');
      }
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        employee: true,
        client: true,
      },
    });

    return this.sanitizeUser(user);
  }

  /**
   * Logout user (invalidate refresh token)
   */
  async logout(userId: string, refreshToken?: string): Promise<void> {
    // Increment token version to invalidate ALL tokens
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        tokenVersion: { increment: 1 },
      },
    });
  }

  /**
   * Logout from all devices
   */
  async logoutAllDevices(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        tokenVersion: { increment: 1 },
      },
    });
  }

  // Helper methods

  /**
   * Remove sensitive fields from user object
   */
  private sanitizeUser(user: UserWithRelations): SafeUser {
    const { passwordHash, twoFASecret, tokenVersion, ...safeUser } = user;
    return safeUser as SafeUser;
  }

  /**
   * Send welcome email to new user
   */
  private async sendWelcomeEmail(email: string): Promise<void> {
    try {
      await emailService.sendEmail(
        email,
        'Welcome to NSIGHT ERP',
        `
          <h2>Welcome to NSIGHT ERP</h2>
          <p>Your account has been created successfully.</p>
          <p>You can now login and start using the platform.</p>
        `
      );
    } catch (error) {
      console.error('Failed to send welcome email:', error);
      // Don't throw error - email failure shouldn't break registration
    }
  }

  /**
   * Log failed login attempt
   */
  private async logFailedLoginAttempt(userId: string): Promise<void> {
    try {
      // In production, implement rate limiting and account lockout
      // after multiple failed attempts
      console.warn(`Failed login attempt for user: ${userId}`);
    } catch (error) {
      console.error('Failed to log login attempt:', error);
    }
  }
}
