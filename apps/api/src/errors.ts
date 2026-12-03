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

function sqliteDetails(error: unknown): {
  code?: string;
  errcode?: number;
  message: string;
} {
  const messages: string[] = [];
  let code: string | undefined;
  let errcode: number | undefined;
  let current: unknown = error;

  for (
    let depth = 0;
    depth < 5 && current && typeof current === 'object';
    depth += 1
  ) {
    if ('message' in current && typeof current.message === 'string')
      messages.push(current.message);
    if ('errstr' in current && typeof current.errstr === 'string')
      messages.push(current.errstr);
    if (
      code === undefined &&
      'code' in current &&
      typeof current.code === 'string'
    ) {
      code = current.code;
    }
    if (
      errcode === undefined &&
      'errcode' in current &&
      typeof current.errcode === 'number'
    ) {
      errcode = current.errcode;
    }
    current = 'cause' in current ? current.cause : undefined;
  }

  return { code, errcode, message: messages.join(' ') };
}

export function isUniqueViolation(error: unknown): boolean {
  const details = sqliteDetails(error);
  return (
    details.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
    details.errcode === 2067 ||
    details.errcode === 1555 ||
    details.message.includes('UNIQUE constraint failed')
  );
}

export function isForeignKeyViolation(error: unknown): boolean {
  const details = sqliteDetails(error);
  return (
    details.code === 'SQLITE_CONSTRAINT_FOREIGNKEY' ||
    details.code === 'SQLITE_CONSTRAINT_FOREIGN_KEY' ||
    details.errcode === 787 ||
    details.message.includes('FOREIGN KEY constraint failed')
  );
}

export function isCheckViolation(error: unknown): boolean {
  const details = sqliteDetails(error);
  return (
    details.code === 'SQLITE_CONSTRAINT_CHECK' ||
    details.errcode === 275 ||
    details.message.includes('CHECK constraint failed')
  );
}
