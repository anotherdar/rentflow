import { userRoles, type PublicUser, type UserRole } from '@rentflow/shared';
import { z } from 'zod';
import i18n from '@/i18n/index.js';
import { zMsg } from '@/i18n/message.js';

export const userFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, zMsg('validation.fullNameRequired'))
      .max(200),
    email: z.string().trim().email(zMsg('validation.email')).max(254),
    phone: z.string().trim().max(32, zMsg('validation.phoneTooLong')),
    role: z.enum(userRoles),
    password: z.string().max(128),
    editing: z.boolean(),
  })
  .superRefine((values, context) => {
    const password = values.password;
    const tooShort =
      (!values.editing && password.length < 8) ||
      (values.editing && password.length > 0 && password.length < 8);
    if (!tooShort) return;
    context.addIssue({
      code: 'custom',
      path: ['password'],
      message: i18n.t('validation.passwordLength'),
    });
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
