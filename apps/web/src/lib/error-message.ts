import { ApiError } from '@rentflow/client';
import { translateApiMessage } from '@/i18n/message.js';

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return translateApiMessage(error.message);
  if (error instanceof Error && error.message) {
    return translateApiMessage(error.message);
  }
  return translateApiMessage('Something went wrong');
}
