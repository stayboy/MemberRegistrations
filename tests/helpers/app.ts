import pino from 'pino';
import type { Logger } from 'pino';
import type { Express } from 'express';
import { createApp } from '../../src/create-app.js';
import type { Mailer } from '../../src/authn/mailer.js';
import { NullMailer } from '../../src/authn/mailer.js';
import type { EmailSender, MessageSender, Senders } from '../../src/messaging/senders.js';
import type { AuthConfig } from '../../src/authn/service.js';
import type { PaymentGateway } from '../../src/payments/gateway.js';
import type { FlierStore } from '../../src/storage/flier-store.js';
import { migrate } from '../../src/db/migrate.js';
import { createPgliteDb } from '../../src/db/pglite.js';
import type { Db, ReadDb } from '../../src/db/sql.js';
import type { Queue } from '../../src/queue/port.js';

// The config schema has no in-code default (N-8): a suite that boots the app
// must name the deployed cadence, and tests run the continuous local value.
process.env.NOTIFICATION_TRIGGER_MINUTES ??= '0';

export const TOKEN = 'test-token-please-change';

export interface TestApp {
  app: Express;
  db: Db;
  close(): Promise<void>;
}

export interface TestAppOptions {
  mailer?: Mailer;
  /** A test that inspects a log line injects its own sink; the default is silent. */
  logger?: Logger;
  authConfig?: Partial<AuthConfig>;
  corsOrigins?: string[];
  paymentGateway?: PaymentGateway;
  paymentGatewaySecret?: string;
  paymentsEnabled?: boolean;
  visitorPhonePepper?: string;
  /** Verification delivery: `null` sends nothing, so the default app answers 503. */
  senders?: Senders;
  verification?: {
    otpPepper?: string;
    countryCode?: string;
  };
  ussd?: {
    enabled?: boolean;
    gatewaySecret?: string;
    phonePepper?: string;
    codePepper?: string;
    naloUserId?: string;
    naloMaxMsgChars?: number;
  };
  /** The flier store (N-9); the default app keeps the bytes in the register. */
  flierStore?: FlierStore;
  /** The shortened first-party media-link origin (Q17/Q20). */
  mediaShortBaseUrl?: string;
  /** The queue publish and retry enqueue into; tests inject a double. */
  notificationQueue?: Queue;
  /** The deployed cadence; tests default to continuous. */
  notificationTriggerMinutes?: number;
  /**
   * Read-handle seam for ReadDb routing tests; the factory receives the app's
   * PGlite write handle so a spy can delegate to it. Unset aliases `db`.
   */
  readDb?: (db: Db) => ReadDb;
}

/** A message one of the capturing senders received; the code is in `body`. */
export interface CapturedMessage {
  channel: 'whatsapp' | 'sms';
  to: string;
  body: string;
}

export interface CapturedEmail {
  to: string;
  subject: string;
  body: string;
}

export interface CapturingSenders {
  senders: Senders;
  messages: CapturedMessage[];
  emails: CapturedEmail[];
}

/** Three configured senders that record what they were asked to deliver. */
export function capturingSenders(): CapturingSenders {
  const messages: CapturedMessage[] = [];
  const emails: CapturedEmail[] = [];

  const messageSender = (channel: 'whatsapp' | 'sms'): MessageSender => ({
    async send(to: string, body: string): Promise<void> {
      messages.push({ channel, to, body });
    },
  });
  const emailSender: EmailSender = {
    async send(to: string, subject: string, body: string): Promise<void> {
      emails.push({ to, subject, body });
    },
  };

  return {
    senders: {
      whatsapp: messageSender('whatsapp'),
      sms: messageSender('sms'),
      email: emailSender,
    },
    messages,
    emails,
  };
}

/** Real app, real Postgres semantics (PGlite), no mocking of the database. */
export async function createTestApp(options: TestAppOptions = {}): Promise<TestApp> {
  const db = await createPgliteDb();
  await migrate(db);
  const { ussd, paymentsEnabled, senders, verification, readDb, ...rest } = options;
  const app = createApp({
    db,
    ...(readDb ? { readDb: readDb(db) } : {}),
    bearerToken: TOKEN,
    logger: options.logger ?? pino({ level: 'silent' }),
    mailer: options.mailer ?? new NullMailer(),
    ...rest,
    // The default app has no verification sender at all, so a test that wants a
    // send injects `capturingSenders()` and the 503 is the default behaviour.
    senders: senders ?? { whatsapp: null, email: null, sms: null },
    verification,
    // USSD and the payment callback are on for tests unless a test asks for
    // the disabled wiring.
    ussd: { enabled: true, ...ussd },
    paymentsEnabled: paymentsEnabled ?? true,
    notificationQueue: options.notificationQueue,
    notificationTriggerMinutes: options.notificationTriggerMinutes ?? 0,
  });
  return { app, db, close: () => db.close() };
}

/** The same real app with USSD off, for the 503 gate. */
export async function createDisabledUssdTestApp(db?: Db): Promise<TestApp> {
  if (db) {
    // Reuse an existing PGlite instance; the caller owns its lifetime.
    const app = createApp({
      db,
      bearerToken: TOKEN,
      logger: pino({ level: 'silent' }),
      mailer: new NullMailer(),
      ussd: { enabled: false },
    });
    return { app, db, close: async () => {} };
  }
  return createTestApp({ ussd: { enabled: false } });
}

/** The same real app with the payment callback unmounted, for the 404 gate. */
export async function createDisabledPaymentsTestApp(db?: Db): Promise<TestApp> {
  if (db) {
    // Reuse an existing PGlite instance; the caller owns its lifetime.
    const app = createApp({
      db,
      bearerToken: TOKEN,
      logger: pino({ level: 'silent' }),
      mailer: new NullMailer(),
      paymentsEnabled: false,
    });
    return { app, db, close: async () => {} };
  }
  return createTestApp({ paymentsEnabled: false });
}

export const writeHeaders = {
  Authorization: `Bearer ${TOKEN}`,
  'X-Actor-Id': 'test-admin',
};

export const readHeaders = {
  Authorization: `Bearer ${TOKEN}`,
};

export interface MemoryJob {
  id: string;
  kind: string;
  payload: unknown;
  options?: { singletonKey?: string; startAfter?: Date; attempts?: number };
}

/** A queue double: it records enqueues and can drain a kind through its handler. */
export class MemoryQueue implements Queue {
  readonly jobs: MemoryJob[] = [];
  private readonly handlers = new Map<
    string,
    (job: { id: string; kind: string; payload: unknown }) => Promise<void>
  >();
  private sequence = 0;

  async enqueue(
    kind: string,
    payload: unknown,
    options?: { singletonKey?: string; startAfter?: Date; attempts?: number },
  ): Promise<string | null> {
    this.sequence += 1;
    const id = `job-${this.sequence}`;
    this.jobs.push({ id, kind, payload, options });
    return id;
  }

  work<T = unknown>(
    kind: string,
    handler: (job: { id: string; kind: string; payload: T }) => Promise<void>,
  ): void {
    this.handlers.set(
      kind,
      handler as (job: { id: string; kind: string; payload: unknown }) => Promise<void>,
    );
  }

  async start(): Promise<void> {}
  async stop(): Promise<void> {}

  /** Run every recorded job of a kind, in order, through its handler. */
  async drain(kind: string): Promise<void> {
    const handler = this.handlers.get(kind);
    if (!handler) throw new Error(`MemoryQueue has no handler for ${kind}`);
    const matching = this.jobs.filter((job) => job.kind === kind);
    for (const job of matching) {
      await handler({ id: job.id, kind, payload: job.payload });
    }
  }

  ofKind(kind: string): MemoryJob[] {
    return this.jobs.filter((job) => job.kind === kind);
  }
}
