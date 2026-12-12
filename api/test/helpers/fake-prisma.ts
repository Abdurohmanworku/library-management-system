import { Prisma } from '@prisma/client';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

function matchValue(actual: any, expected: any): boolean {
  if (expected === undefined) return true;
  if (expected instanceof Date) return actual instanceof Date && actual.getTime() === expected.getTime();
  if (expected !== null && typeof expected === 'object') {
    if ('in' in expected) return expected.in.includes(actual);
    if ('gt' in expected && !(actual > expected.gt)) return false;
    if ('lt' in expected && !(actual < expected.lt)) return false;
    if ('contains' in expected) {
      return String(actual).toLowerCase().includes(String(expected.contains).toLowerCase());
    }
    return true;
  }
  return actual === expected;
}

function matches(row: Row, where: Row = {}): boolean {
  return Object.entries(where).every(([key, value]) =>
    key === 'OR' ? (value as Row[]).some((w) => matches(row, w)) : matchValue(row[key], value),
  );
}

const pick = (row: Row, select: Record<string, boolean>) =>
  Object.fromEntries(Object.keys(select).filter((k) => select[k]).map((k) => [k, row[k]]));

class Table {
  rows: Row[] = [];
  private nextId = 1;

  constructor(
    private readonly db: FakePrisma,
    private readonly options: { unique?: string[]; defaults?: () => Row } = {},
  ) {}

  /** Test helper: insert a row directly, bypassing validation. */
  insert(data: Row): Row {
    const row = { id: this.nextId++, ...(this.options.defaults?.() ?? {}), ...data };
    this.rows.push(row);
    return row;
  }

  private shape(row: Row | undefined, args: { include?: Row; select?: Record<string, boolean> } = {}) {
    if (!row) return null;
    if (args.select) return pick(row, args.select);
    const out: Row = { ...row };
    for (const [relation, spec] of Object.entries(args.include ?? {})) {
      const related = this.db.tables[relation]?.rows.find((r) => r.id === row[`${relation}Id`]);
      out[relation] = related ? (spec?.select ? pick(related, spec.select) : { ...related }) : null;
    }
    return out;
  }

  async findUnique(args: { where: Row; include?: Row; select?: Record<string, boolean> }) {
    return this.shape(this.rows.find((r) => matches(r, args.where)), args);
  }
  async findFirst(args: { where?: Row; include?: Row } = {}) {
    return this.shape(this.rows.find((r) => matches(r, args.where)), args);
  }
  async findMany(args: { where?: Row; skip?: number; take?: number; include?: Row } = {}) {
    const found = this.rows.filter((r) => matches(r, args.where));
    const start = args.skip ?? 0;
    return found.slice(start, args.take === undefined ? undefined : start + args.take).map((r) => this.shape(r, args));
  }
  async count(args: { where?: Row } = {}) {
    return this.rows.filter((r) => matches(r, args.where)).length;
  }
  async create(args: { data: Row; include?: Row; select?: Record<string, boolean> }) {
    for (const field of this.options.unique ?? []) {
      if (this.rows.some((r) => r[field] === args.data[field])) {
        throw new Prisma.PrismaClientKnownRequestError(`Unique constraint failed on ${field}`, {
          code: 'P2002',
          clientVersion: 'test',
        });
      }
    }
    const clean = Object.fromEntries(Object.entries(args.data).filter(([, v]) => v !== undefined));
    return this.shape(this.insert(clean), args);
  }

  private apply(row: Row, data: Row) {
    for (const [key, value] of Object.entries(data)) {
      if (value && typeof value === 'object' && !(value instanceof Date) && ('increment' in value || 'decrement' in value)) {
        row[key] += (value.increment ?? 0) - (value.decrement ?? 0);
      } else if (value !== undefined) {
        row[key] = value;
      }
    }
  }
  async update(args: { where: Row; data: Row; include?: Row }) {
    const row = this.rows.find((r) => matches(r, args.where));
    if (!row) {
      throw new Prisma.PrismaClientKnownRequestError('Record not found', { code: 'P2025', clientVersion: 'test' });
    }
    this.apply(row, args.data);
    return this.shape(row, args);
  }
  async updateMany(args: { where: Row; data: Row }) {
    const found = this.rows.filter((r) => matches(r, args.where));
    found.forEach((r) => this.apply(r, args.data));
    return { count: found.length };
  }
  async delete(args: { where: Row }) {
    const index = this.rows.findIndex((r) => matches(r, args.where));
    if (index === -1) {
      throw new Prisma.PrismaClientKnownRequestError('Record not found', { code: 'P2025', clientVersion: 'test' });
    }
    return this.rows.splice(index, 1)[0];
  }
}

/**
 * A tiny in-memory stand-in for PrismaService, so e2e tests exercise the real
 * controllers, guards, pipes and services without needing a database.
 */
export class FakePrisma {
  user = new Table(this, { unique: ['email'], defaults: () => ({ role: 'PATRON', createdAt: new Date() }) });
  genre = new Table(this, { unique: ['name'] });
  book = new Table(this, {
    unique: ['isbn'],
    defaults: () => ({ totalCopies: 1, availableCopies: 1, description: null, publishedYear: null }),
  });
  space = new Table(this, { unique: ['name'], defaults: () => ({ isActive: true }) });
  booking = new Table(this, { defaults: () => ({ status: 'CONFIRMED', purpose: null, createdAt: new Date() }) });
  borrowRequest = new Table(this, {
    defaults: () => ({
      status: 'PENDING', requestedAt: new Date(), approvedAt: null, dueDate: null, returnedAt: null, fineAmount: 0,
    }),
  });

  tables: Record<string, Table> = {
    user: this.user, genre: this.genre, book: this.book,
    space: this.space, booking: this.booking, borrowRequest: this.borrowRequest,
  };

  async $connect() {}
  async $disconnect() {}
  $transaction = async (arg: unknown) =>
    Array.isArray(arg) ? Promise.all(arg) : (arg as (tx: FakePrisma) => Promise<unknown>)(this);
}