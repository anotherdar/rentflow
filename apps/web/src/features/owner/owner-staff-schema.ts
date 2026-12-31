import { z } from 'zod';
import { zMsg } from '@/i18n/message.js';

export const ownerStaffSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, zMsg('validation.fullNameRequired'))
    .max(200),
  email: z.string().trim().email(zMsg('validation.email')).max(254),
  phone: z.string().trim().max(32, zMsg('validation.phoneTooLong')),
  password: z.string().min(8, zMsg('validation.passwordLength')).max(128),
});

export type OwnerStaffValues = z.infer<typeof ownerStaffSchema>;

export function toOwnerStaffWrite(values: OwnerStaffValues): {
  fullName: string;
  email: string;
  password: string;
  phone: string | null;
} {
  return {
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    password: values.password,
    phone: values.phone.trim() || null,
  };
}
