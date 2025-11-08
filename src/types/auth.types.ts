import { UserRole } from '@prisma/client';

export interface LoginCredentials {
  email: string;
  password: string;
  twoFAToken?: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  role: UserRole;
  name: string;
  clientId?: string;
  employeeId?: string;
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  employeeId?: string;
  clientId?: string;
  type?: 'access' | 'refresh';
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface PasswordResetPayload {
  email: string;
}

export interface PasswordResetConfirmPayload {
  token: string;
  newPassword: string;
}
