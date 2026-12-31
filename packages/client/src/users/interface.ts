import type { UserRole } from '@rentflow/shared';

export type UserCreate = {
  fullName: string;
  email: string;
  password: string;
  phone?: string | null;
  role?: UserRole;
};

export type UserUpdate = {
  fullName?: string;
  email?: string;
  password?: string;
  phone?: string | null;
  role?: UserRole;
};

export type ProfileUpdate = {
  fullName: string;
};

export type PasswordChange = {
  currentPassword: string;
  newPassword: string;
};
