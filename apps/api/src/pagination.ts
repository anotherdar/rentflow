import {
  defaultPage,
  defaultPageSize,
  maxPageSize,
  type Page,
} from '@rentflow/shared';
import { Type, type TSchema } from '@sinclair/typebox';
import { AppError } from './errors.js';

export type PageBounds = {
  page: number;
  pageSize: number;
};

export const pageQueryFields = {
  page: Type.Optional(Type.String({ pattern: '^[1-9]\\d*$' })),
  pageSize: Type.Optional(
    Type.String({ pattern: '^(?:[1-9]|[1-9]\\d|100)$' }),
  ),
};

export function listBody<T extends TSchema>(item: T) {
  return Type.Union([
    Type.Array(item),
    Type.Object({
      items: Type.Array(item),
      page: Type.Integer({ minimum: 1 }),
      pageSize: Type.Integer({ minimum: 1, maximum: maxPageSize }),
      total: Type.Integer({ minimum: 0 }),
    }),
  ]);
}

export function readPage(query: {
  page?: string;
  pageSize?: string;
}): PageBounds | undefined {
  if (query.page === undefined && query.pageSize === undefined) return undefined;
  const page = query.page === undefined ? defaultPage : Number(query.page);
  const pageSize =
    query.pageSize === undefined ? defaultPageSize : Number(query.pageSize);
  if (!Number.isInteger(page) || page < defaultPage) {
    throw new AppError(400, 'VALIDATION_ERROR', 'page is invalid');
  }
  if (
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > maxPageSize
  ) {
    throw new AppError(400, 'VALIDATION_ERROR', 'pageSize is invalid');
  }
  return { page, pageSize };
}

export function pageResult<T>(
  items: T[],
  bounds: PageBounds,
  total: number,
): Page<T> {
  return {
    items,
    page: bounds.page,
    pageSize: bounds.pageSize,
    total,
  };
}

export function rowTotal(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
  throw new AppError(500, 'INTERNAL_ERROR', 'Could not count rows');
}
