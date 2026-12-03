export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

function errorText(error: unknown): { code?: string; message: string } {
  const messages: string[] = [];
  let code: string | undefined;
  let current: unknown = error;

  for (
    let depth = 0;
    depth < 5 && current && typeof current === 'object';
    depth += 1
  ) {
    if ('message' in current && typeof current.message === 'string') {
      messages.push(current.message);
    }
    if (
      code === undefined &&
      'code' in current &&
      typeof current.code === 'string'
    ) {
      code = current.code;
    }
    current = 'cause' in current ? current.cause : undefined;
  }

  return { code, message: messages.join(' ') };
}

export function isUniqueViolation(error: unknown): boolean {
  const details = errorText(error);
  return (
    details.code === '23505' ||
    details.message.toLowerCase().includes('duplicate key')
  );
}

export function isForeignKeyViolation(error: unknown): boolean {
  const details = errorText(error);
  return (
    details.code === '23503' ||
    details.message.toLowerCase().includes('foreign key')
  );
}

export function isCheckViolation(error: unknown): boolean {
  const details = errorText(error);
  return (
    details.code === '23514' ||
    details.message.toLowerCase().includes('check constraint')
  );
}
