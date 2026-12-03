import {
  DatabaseSync,
  type SQLInputValue,
  type StatementSync,
} from 'node:sqlite';

type StatementArgs = SQLInputValue[];

class SqliteStatement {
  constructor(private readonly statement: StatementSync) {}

  run(...params: StatementArgs) {
    const result = this.statement.run(...params);
    return {
      changes: Number(result.changes),
      lastInsertRowid: result.lastInsertRowid,
    };
  }

  all(...params: StatementArgs) {
    return this.statement.all(...params);
  }

  get(...params: StatementArgs) {
    return this.statement.get(...params);
  }

  raw() {
    return {
      get: (...params: StatementArgs) => {
        const row = this.statement.get(...params);
        return row ? Object.values(row) : undefined;
      },
      all: (...params: StatementArgs) => {
        return this.statement.all(...params).map((row) => Object.values(row));
      },
    };
  }
}

export class SqliteDatabase {
  private readonly database: DatabaseSync;

  constructor(filename: string) {
    this.database = new DatabaseSync(filename);
  }

  exec(sql: string): void {
    this.database.exec(sql);
  }

  prepare(sql: string): SqliteStatement {
    return new SqliteStatement(this.database.prepare(sql));
  }

  transaction<TResult>(fn: (...args: never[]) => TResult) {
    const invoke = (sql: string, args: never[]) => {
      this.database.exec(sql);
      try {
        const result = fn(...args);
        this.database.exec('COMMIT');
        return result;
      } catch (error) {
        this.database.exec('ROLLBACK');
        throw error;
      }
    };

    return {
      deferred: (...args: never[]) => invoke('BEGIN', args),
      immediate: (...args: never[]) => invoke('BEGIN IMMEDIATE', args),
      exclusive: (...args: never[]) => invoke('BEGIN EXCLUSIVE', args),
    };
  }

  close(): void {
    this.database.close();
  }
}
