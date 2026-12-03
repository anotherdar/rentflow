import { userRoles, type PublicUser, type UserRole } from '@rentflow/shared';
import { z } from 'zod';

export const userFormSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Full name is required').max(200),
    email: z.string().trim().email('Enter a valid email').max(254),
    phone: z.string().trim().max(32, 'Phone is too long'),
    role: z.enum(userRoles),
    password: z.string().max(128),
    editing: z.boolean(),
  })
  .superRefine((values, context) => {
    const password = values.password;
    if (!values.editing && password.length < 8) {
      context.addIssue({
        code: 'custom',
        path: ['password'],
        message: 'Password must be at least 8 characters',
      });
    }
    if (values.editing && password.length > 0 && password.length < 8) {
      context.addIssue({
        code: 'custom',
        path: ['password'],
        message: 'Password must be at least 8 characters',
      });
    }
  });

export type UserFormValues = z.infer<typeof userFormSchema>;

export function toFormValues(user?: PublicUser | null): UserFormValues {
  return {
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    role: user?.role ?? 'CLIENT',
    password: '',
    editing: Boolean(user),
  };
}

export function toUserWrite(values: UserFormValues): {
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  password?: string;
} {
  return {
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim() || null,
    role: values.role,
    ...(values.password ? { password: values.password } : {}),
  };
}
