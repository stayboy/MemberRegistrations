import express, { Router, type Express, type RequestHandler } from 'express';
import helmet from 'helmet';
import pino, { type Logger } from 'pino';
import { bearerAuth } from './auth.js';
import { createMailer, type Mailer } from './authn/mailer.js';
import { authRouter, corsHeader, corsMiddleware, gatewayAuth } from './authn/router.js';
import { AuthService, DEFAULT_AUTH_CONFIG, type AuthConfig } from './authn/service.js';
import {
  DEFAULT_CORS_ORIGINS,
  DEFAULT_COUNTRY_CODE,
  DEFAULT_OTP_PEPPER,
  DEFAULT_PAYMENT_GATEWAY_SECRET,
  DEFAULT_PUBLIC_BASE_URL,
  DEFAULT_REGISTRATION_PHONE_KEY,
  DEFAULT_USSD_CODE_PEPPER,
  DEFAULT_USSD_GATEWAY_SECRET,
  DEFAULT_USSD_NALO_MAX_MSG_CHARS,
  DEFAULT_USSD_NALO_USER_ID,
  DEFAULT_USSD_PHONE_PEPPER,
  DEFAULT_VERIFICATION_LINK_BASE,
  DEFAULT_VISITOR_PHONE_PEPPER,
} from './config/env.js';
import { errorHandler, notFoundHandler, sendProblem } from './errors/problem.js';
import { publicOrigin } from './domain/notifications/flier-links.js';
import { createSenders, type Senders } from './messaging/senders.js';
import { createPhoneCipher, type PhoneCipher } from './domain/phone-cipher.js';
import { buildOpenApiDocument } from './openapi.js';
import { StubPaymentGateway, type PaymentGateway } from './payments/gateway.js';
import { AttendanceCodeRepository } from './repos/attendance-codes.js';
import { AudienceRepository } from './repos/audiences.js';
import { AuthRepository } from './repos/auth.js';
import { ClockingRepository } from './repos/clocking.js';
import { ContributionRepository } from './repos/contributions.js';
import { EventRepository } from './repos/events.js';
import { HeadcountRepository } from './repos/headcounts.js';
import { ImportRepository } from './repos/imports.js';
import { MemberRepository } from './repos/members.js';
import { RegistrationRequestRepository } from './repos/registration-requests.js';
import { MinistryRepository } from './repos/ministries.js';
import { OfferingCountRepository } from './repos/offering-counts.js';
import { OfferingRepository } from './repos/offerings.js';
import { PaymentGroupRepository } from './repos/payment-groups.js';
import { PledgeRepository } from './repos/pledges.js';
import { PresbyterTitleRepository } from './repos/presbyter-titles.js';
import { SeriesRepository } from './repos/series.js';
import { ShepherdingRepository } from './repos/shepherding.js';
import { SubscriptionProductRepository } from './repos/subscription-products.js';
import { SubscriptionRepository } from './repos/subscriptions.js';
import { UssdRepository } from './repos/ussd.js';
import { VerificationRepository } from './repos/verification.js';
import { attendanceCodesRouter } from './routes/attendance-codes.js';
import { audiencesRouter } from './routes/audiences.js';
import { contributionsRouter } from './routes/contributions.js';
import { eventsRouter } from './routes/events.js';
import { importsRouter } from './routes/imports.js';
import { membersRouter } from './routes/members.js';
import { ministriesRouter } from './routes/ministries.js';
import { offeringsRouter } from './routes/offerings.js';
import { paymentGroupsRouter } from './routes/payment-groups.js';
import { paymentsRouter } from './routes/payments.js';
import { pledgesRouter } from './routes/pledges.js';
import { presbyterTitlesRouter } from './routes/presbyter-titles.js';
import { registrationRequestsRouter } from './routes/registration-requests.js';
import { seriesRouter } from './routes/series.js';
import { memberShepherdingRouter, shepherdingRouter } from './routes/shepherding.js';
import { subscriptionProductsRouter } from './routes/subscription-products.js';
import { subscriptionsRouter } from './routes/subscriptions.js';
import { verificationRouter, publicVerificationRouter } from './routes/verification.js';
import { devUssdRouter } from './routes/dev-ussd.js';
import { ussdRouter } from './routes/ussd.js';
import { ussdMenuRouter } from './routes/ussd-menu.js';
import {
  notificationPlansRouter,
  notificationPlansLandingRouter,
} from './routes/notification-plans.js';
import { publicFliersRouter, publicShortFliersRouter } from './routes/notification-fliers.js';
import { notificationDefaultsRouter } from './routes/notification-defaults.js';
import { notificationPublishRouter } from './routes/notification-publish.js';
import { notificationDeliveriesRouter } from './routes/notification-deliveries.js';
import { notificationSuppressionsRouter } from './routes/notification-suppressions.js';
import { notificationChangeRouter } from './routes/notification-change.js';
import { notificationChangeReasonsRouter } from './routes/notification-change-reasons.js';
import { notificationPlanReadsRouter } from './routes/notification-plan-reads.js';
import { notificationPageRouter } from './routes/notification-page.js';
import { memberNotificationsRouter } from './routes/member-notifications.js';
import { memberRemindersRouter } from './routes/member-reminders.js';
import { notificationTemplatesRouter } from './routes/notification-templates.js';
import { occurrenceMediaRouter } from './routes/occurrence-media.js';
import { memberOccurrenceMediaRouter } from './routes/member-occurrence-media.js';
import { publicMediaRouter, publicShortMediaRouter } from './routes/public-media.js';
import { OccurrenceOpenRepository } from './repos/occurrence-openings.js';
import { OccurrenceSubActivityRepository } from './repos/occurrence-sub-activities.js';
import { OccurrenceMediaRepository } from './repos/occurrence-media.js';
import { OccurrenceAccessCodeRepository } from './repos/occurrence-access-codes.js';
import { loadOccurrenceContext } from './repos/occurrence-shared.js';
import { previewTrigger } from './repos/occurrence-triggers.js';
import { NotificationPlanRepository } from './repos/notification-plans.js';
import { NotificationTemplateRepository } from './repos/notification-templates.js';
import { NotificationInstanceRepository } from './repos/notification-instances.js';
import { NotificationDeliveryRepository } from './repos/notification-deliveries.js';
import { EventNotificationSuppressionRepository } from './repos/event-notification-suppressions.js';
import { NotificationChangeRepository } from './repos/notification-change-notices.js';
import { NotificationPreferenceRepository } from './repos/notification-preferences.js';
import { NotificationDigestRepository } from './repos/notification-digest.js';
import type { Queue } from './queue/port.js';
import { createDbAssetStore, createDbFlierStore } from './storage/db.js';
import { createS3AssetStore, createS3FlierStore } from './storage/s3.js';
import type { FlierStore } from './storage/flier-store.js';
import type { AssetStore } from './storage/asset-store.js';
import { buildUssdAdapters } from './ussd/adapters.js';
import { createUssdServices } from './ussd/services.js';
import { VerificationService } from './verification/service.js';
import type { Db, ReadDb } from './db/sql.js';

export interface AppOptions {
  db: Db;
  /**
   * Optional narrow read handle for declared read-only repository methods.
   * Unset (PGlite tests, dev) aliases `db`; production passes the fallback
   * read handle built from `DATABASE_READ_URL` (single mode when unset).
   */
  readDb?: ReadDb;
  bearerToken?: string;
  logger?: Logger;
  logLevel?: string;
  mailer?: Mailer;
  authConfig?: Partial<AuthConfig>;
  corsOrigins?: string[];
  visitorPhonePepper?: string;
  /** Tests inject a fake; the default is the in-process stub. */
  paymentGateway?: PaymentGateway;
  paymentGatewaySecret?: string;
  /** Mounts the HMAC-only callback; off by default so the path answers 404. */
  paymentsEnabled?: boolean;
  /**
   * The verification delivery ports (MR-35). Production builds them from the
   * environment; tests inject capturing fakes or explicit nulls for the 503.
   */
  senders?: Senders;
  verification?: {
    otpPepper?: string;
    countryCode?: string;
    /** The acceptance page origin; the SMS appends `#t=<token>` (MR-51). */
    linkBase?: string;
  };
  /** AES-256-GCM key material for a pending registration's number (MR-53). */
  registrationPhoneKey?: string;
  ussd?: {
    enabled?: boolean;
    gatewaySecret?: string;
    phonePepper?: string;
    codePepper?: string;
    naloUserId?: string;
    naloMaxMsgChars?: number;
  };
  /** The flier store (N-9); the default follows `FLIER_STORE`, then the register. */
  flierStore?: FlierStore;
  /** The shared asset store for occurrence media; defaults to the same config. */
  assetStore?: AssetStore;
  /**
   * The queue publish and retry enqueue into (N-8). The API never starts
   * pg-boss itself; a test injects a double, and the worker's tick is the
   * crash repair when this is absent.
   */
  notificationQueue?: Queue;
  /** The deployed trigger cadence in minutes; `0` is continuous (FR-42). */
  notificationTriggerMinutes?: number;
  /**
   * The public origin absolute flier links are minted from (N-9). Production
   * reads `PUBLIC_BASE_URL`; development and tests default to the local API.
   */
  publicBaseUrl?: string;
  /**
   * The shortened first-party media-link origin (Q17/Q20); defaults to
   * `publicBaseUrl` in development and tests and is required in production.
   */
  mediaShortBaseUrl?: string;
}

/**
 * The deployed trigger cadence, with no in-code default (N-8, answer 7). `0` means continuous;
 * an unset value is a configuration error rather than a guessed 15, because a guess would make
 * the read-only display and the `cadence_too_coarse` refusal disagree with what is deployed.
 */
function requiredTriggerMinutes(): number {
  const raw = process.env.NOTIFICATION_TRIGGER_MINUTES;
  if (raw === undefined || raw.trim() === '') {
    throw new Error(
      'NOTIFICATION_TRIGGER_MINUTES is required (0 means continuous, 15 for the hosted timer)',
    );
  }
  const minutes = Number(raw);
  if (!Number.isInteger(minutes) || minutes < 0) {
    throw new Error(`NOTIFICATION_TRIGGER_MINUTES must be a non-negative integer, got "${raw}"`);
  }
  return minutes;
}

/**
 * App factory - no listening side effects, so Supertest can exercise the real
 * middleware stack in-process.
 */
export function createApp(options: AppOptions): Express {
  const readDb: ReadDb = options.readDb ?? options.db;
  const logger = options.logger ?? pino({ level: options.logLevel ?? 'info' });
  const app = express();
  const triggerMinutes = options.notificationTriggerMinutes ?? requiredTriggerMinutes();
  // The absolute flier origin (N-9): the same value every repo mints its public
  // poster links from, so no message body carries a relative path.
  const publicBaseUrl = publicOrigin(
    options.publicBaseUrl ?? process.env.PUBLIC_BASE_URL ?? DEFAULT_PUBLIC_BASE_URL,
  );
  const mediaShortBaseUrl = publicOrigin(
    options.mediaShortBaseUrl ??
      process.env.MEDIA_SHORT_BASE_URL ??
      options.publicBaseUrl ??
      process.env.PUBLIC_BASE_URL ??
      DEFAULT_PUBLIC_BASE_URL,
  );

  const ussdPhonePepper =
    options.ussd?.phonePepper ?? process.env.USSD_PHONE_PEPPER ?? DEFAULT_USSD_PHONE_PEPPER;
  const countryCode =
    options.verification?.countryCode ?? process.env.DEFAULT_COUNTRY_CODE ?? DEFAULT_COUNTRY_CODE;
  const registrationPhoneKey =
    options.registrationPhoneKey ??
    process.env.REGISTRATION_PHONE_KEY ??
    DEFAULT_REGISTRATION_PHONE_KEY;
  const phoneCipher: PhoneCipher = createPhoneCipher(registrationPhoneKey);
  const members = new MemberRepository(options.db, countryCode, readDb);
  const ministries = new MinistryRepository(options.db);
  const presbyterTitles = new PresbyterTitleRepository(options.db);
  const audiences = new AudienceRepository(options.db, readDb);
  const imports = new ImportRepository(options.db, readDb);
  const shepherding = new ShepherdingRepository(options.db, readDb);
  const headcounts = new HeadcountRepository(options.db, readDb);
  const offeringCounts = new OfferingCountRepository(options.db);
  const offerings = new OfferingRepository(options.db, readDb);
  const visitorPhonePepper = options.visitorPhonePepper ?? DEFAULT_VISITOR_PHONE_PEPPER;
  const contributions = new ContributionRepository(options.db, visitorPhonePepper, readDb);
  const pledges = new PledgeRepository(options.db, options.notificationQueue, readDb);
  const gateway = options.paymentGateway ?? new StubPaymentGateway();
  const paymentGroups = new PaymentGroupRepository(
    options.db,
    contributions,
    gateway,
    visitorPhonePepper,
  );
  const ussdRepository = new UssdRepository(options.db);
  const subscriptionProducts = new SubscriptionProductRepository(options.db, readDb);
  const subscriptions = new SubscriptionRepository(options.db, readDb);

  /**
   * The flier store follows the deployment's configuration (N-9): `s3` when it
   * names an endpoint and a bucket, the register otherwise, so a clone with no
   * bucket still runs and tests inject either.
   */
  const flierStore: FlierStore =
    options.flierStore ??
    (process.env.FLIER_STORE === 's3' &&
    process.env.S3_ENDPOINT &&
    process.env.S3_BUCKET &&
    process.env.S3_ACCESS_KEY_ID &&
    process.env.S3_SECRET_ACCESS_KEY
      ? createS3FlierStore({
          endpoint: process.env.S3_ENDPOINT,
          bucket: process.env.S3_BUCKET,
          region: process.env.S3_REGION ?? 'us-east-1',
          accessKeyId: process.env.S3_ACCESS_KEY_ID,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
        })
      : createDbFlierStore(options.db));
  const assetStore: AssetStore =
    options.assetStore ??
    (process.env.FLIER_STORE === 's3' &&
    process.env.S3_ENDPOINT &&
    process.env.S3_BUCKET &&
    process.env.S3_ACCESS_KEY_ID &&
    process.env.S3_SECRET_ACCESS_KEY
      ? createS3AssetStore({
          endpoint: process.env.S3_ENDPOINT,
          bucket: process.env.S3_BUCKET,
          region: process.env.S3_REGION ?? 'us-east-1',
          accessKeyId: process.env.S3_ACCESS_KEY_ID,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
        })
      : createDbAssetStore());
  // Built before the notification repositories: the preference write's block
  // notice and the failure digest both deliver through this one port.
  const senders =
    options.senders ??
    createSenders({
      NODE_ENV: process.env.NODE_ENV,
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      MAGIC_LINK_FROM: process.env.MAGIC_LINK_FROM,
      WHATSAPP_SEND_URL: process.env.WHATSAPP_SEND_URL,
      SMS_SEND_URL: process.env.SMS_SEND_URL,
      MESSAGE_SEND_TOKEN: process.env.MESSAGE_SEND_TOKEN,
    });
  const notificationPlans = new NotificationPlanRepository(
    options.db,
    flierStore,
    triggerMinutes,
    publicBaseUrl,
    mediaShortBaseUrl,
  );
  // The events repository publishes through the plan opening (FR-98), so it is
  // built after the plan repository it delegates the opening to. The series
  // unarchive path takes the same seam.
  const events = new EventRepository(options.db, notificationPlans, readDb);
  const series = new SeriesRepository(options.db, notificationPlans, readDb);
  const notificationTemplates = new NotificationTemplateRepository(
    options.db,
    publicBaseUrl,
    mediaShortBaseUrl,
  );
  const notificationInstances = new NotificationInstanceRepository(options.db, {
    queue: options.notificationQueue,
    triggerMinutes,
  });
  const notificationDeliveries = new NotificationDeliveryRepository(
    options.db,
    options.notificationQueue,
    publicBaseUrl,
    mediaShortBaseUrl,
    readDb,
  );
  const notificationSuppressions = new EventNotificationSuppressionRepository(options.db);
  const notificationChange = new NotificationChangeRepository(options.db, {
    queue: options.notificationQueue,
  });
  const notificationPreferences = new NotificationPreferenceRepository(options.db, {
    senders,
    logger,
    readDb,
  });
  // The digest rides the deployment's officer email port: the same `senders`
  // the preference write's notice uses, whose email adapter is the Resend one
  // in production and a capturing double in tests.
  const notificationDigest = new NotificationDigestRepository(options.db, senders.email);
  const occurrenceOpenings = new OccurrenceOpenRepository(options.db, options.notificationQueue);
  const occurrenceSubActivities = new OccurrenceSubActivityRepository(options.db);
  const occurrenceMedia = new OccurrenceMediaRepository(
    options.db,
    assetStore,
    options.notificationQueue,
    { mediaShortBaseUrl, readDb },
  );

  const authConfig: AuthConfig = { ...DEFAULT_AUTH_CONFIG, ...options.authConfig };
  const auth = new AuthService(new AuthRepository(options.db), authConfig);
  const mailer =
    options.mailer ??
    createMailer({
      NODE_ENV: process.env.NODE_ENV,
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      MAGIC_LINK_FROM: process.env.MAGIC_LINK_FROM,
    });
  const corsOrigins =
    options.corsOrigins ??
    (process.env.CORS_ALLOWED_ORIGINS ?? DEFAULT_CORS_ORIGINS)
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  const paymentGatewaySecret =
    options.paymentGatewaySecret ??
    process.env.PAYMENT_GATEWAY_SECRET ??
    DEFAULT_PAYMENT_GATEWAY_SECRET;
  const paymentsEnabled = options.paymentsEnabled ?? process.env.PAYMENTS_ENABLED === 'true';
  const ussd = {
    enabled: options.ussd?.enabled ?? process.env.USSD_ENABLED === 'true',
    gatewaySecret:
      options.ussd?.gatewaySecret ?? process.env.USSD_GATEWAY_SECRET ?? DEFAULT_USSD_GATEWAY_SECRET,
    phonePepper: ussdPhonePepper,
    codePepper:
      options.ussd?.codePepper ?? process.env.USSD_CODE_PEPPER ?? DEFAULT_USSD_CODE_PEPPER,
    naloUserId:
      options.ussd?.naloUserId ?? process.env.USSD_NALO_USER_ID ?? DEFAULT_USSD_NALO_USER_ID,
    naloMaxMsgChars:
      options.ussd?.naloMaxMsgChars ??
      Number(process.env.USSD_NALO_MAX_MSG_CHARS ?? DEFAULT_USSD_NALO_MAX_MSG_CHARS),
  };
  const occurrenceAccessCodes = new OccurrenceAccessCodeRepository(options.db, ussd.codePepper, {
    mediaShortBaseUrl,
  });
  const attendanceCodes = new AttendanceCodeRepository(options.db, ussd.codePepper, readDb);
  const registrationRequests = new RegistrationRequestRepository(
    options.db,
    members,
    phoneCipher,
    countryCode,
    readDb,
  );
  const clocking = new ClockingRepository(options.db, readDb);
  const verification = new VerificationService(
    new VerificationRepository(options.db, countryCode),
    {
      otpPepper: options.verification?.otpPepper ?? process.env.OTP_PEPPER ?? DEFAULT_OTP_PEPPER,
      countryCode,
      linkBase:
        options.verification?.linkBase ??
        process.env.VERIFICATION_LINK_BASE ??
        DEFAULT_VERIFICATION_LINK_BASE,
      senders,
    },
  );
  const ussdServices = createUssdServices({
    db: options.db,
    readDb,
    members,
    offerings,
    pledges,
    paymentGroups,
    events,
    headcounts,
    attendanceCodes,
    clocking,
    subscriptionProducts,
    subscriptions,
    phoneCipher,
    verification,
    preferences: notificationPreferences,
    occurrenceMedia,
    occurrenceAccessCodes,
  });

  app.disable('x-powered-by');
  // Vercel appends the client address to X-Forwarded-For; trust one hop so a
  // client-supplied prefix cannot choose its own rate-limit IP.
  app.set('trust proxy', 1);
  app.use(helmet());

  app.use((req, res, next) => {
    const startedAt = process.hrtime.bigint();
    // Capture before routing: a mounted router trims its prefix from req.url,
    // and the finish callback can run while that trimmed value is still set.
    const path = req.originalUrl.split('?')[0];
    res.on('finish', () => {
      logger.info(
        {
          method: req.method,
          path,
          status: res.statusCode,
          durationMs: Number(process.hrtime.bigint() - startedAt) / 1_000_000,
        },
        'request completed',
      );
    });
    next();
  });

  // The USSD aggregator HMAC covers the exact raw frame. The provider routes
  // are mounted outside the bearer namespace and before the global JSON parser.
  const ussdAdapters = buildUssdAdapters({
    repo: ussdRepository,
    gatewaySecret: ussd.gatewaySecret,
    naloUserId: ussd.naloUserId,
    naloMaxMsgChars: ussd.naloMaxMsgChars,
  });
  const ussdDeps = {
    repo: ussdRepository,
    services: ussdServices,
    phonePepper: ussd.phonePepper,
  };
  app.use('/ussd', express.raw({ type: 'application/json', limit: '64kb' }));
  app.use(ussdRouter(ussdAdapters, ussdDeps, { enabled: ussd.enabled }));

  // The dev-only simulator gateway builds the provider wire server-side. It is
  // registered before the global JSON parser so its production refusal cannot
  // be pre-empted by a body-parse error. CORS is scoped to this dev path only so
  // a browser on the allowed development origin can drive it; the route still
  // refuses in production.
  app.use('/dev', corsMiddleware(corsOrigins));
  app.use(
    devUssdRouter(ussdAdapters, ussdDeps, {
      enabled: ussd.enabled,
      gatewaySecret: ussd.gatewaySecret,
      naloUserId: ussd.naloUserId,
    }),
  );

  // The callback HMAC covers the exact raw body, so this route is mounted
  // before the global JSON parser and before the bearer gate. When payments are
  // disabled the whole surface is skipped: an explicit 404 handler answers the
  // path before the gate, because a provider callback never carries the bearer
  // and a switched-off subsystem must not authenticate anything.
  if (paymentsEnabled) {
    app.use('/v1/payments/callback', express.raw({ type: 'application/json', limit: '256kb' }));
    app.use('/v1/payments', paymentsRouter(paymentGroups, paymentGatewaySecret));
  } else {
    app.all('/v1/payments/callback', notFoundHandler);
  }

  app.use(express.json({ limit: '1mb' }));

  // The operator UI probes /health before sign-in, so an allowlisted origin
  // needs the CORS header to read the result. The endpoint stays public: an
  // unknown origin answers normally without the header rather than a 403.
  app.use('/health', corsHeader(corsOrigins));

  app.get('/health', async (_req, res) => {
    try {
      await options.db.query('select 1');
      res.json({ status: 'ok', uptimeSeconds: Number(process.uptime().toFixed(3)) });
    } catch {
      sendProblem(
        res,
        503,
        'Service Unavailable',
        'The database is unreachable.',
        'database_unavailable',
      );
    }
  });

  app.get('/openapi.json', (_req, res) => {
    res.json(buildOpenApiDocument());
  });

  const gate: RequestHandler = options.bearerToken
    ? bearerAuth(options.bearerToken)
    : (_req, _res, next) => next();

  const contributionsRoutes = contributionsRouter(contributions);
  // Registered before any contribution id route so `groups` is never read as an id.
  contributionsRoutes.use('/groups', paymentGroupsRouter(paymentGroups));

  const v1 = Router();
  // Occurrence-level authoring and the member-scoped occurrence media read
  // (member-registrations-event-occurrence-media.md, build round 1). Registered
  // before the event and member routers so the nested paths reach them.
  v1.use(
    '/events',
    occurrenceMediaRouter({
      openings: occurrenceOpenings,
      subActivities: occurrenceSubActivities,
      media: occurrenceMedia,
      accessCodes: occurrenceAccessCodes,
      preview: async (eventId, occurrenceId, kind) => {
        await loadOccurrenceContext(options.db, eventId, occurrenceId);
        return previewTrigger(options.db, occurrenceId, kind);
      },
    }),
  );
  v1.use('/members', memberOccurrenceMediaRouter(occurrenceMedia));
  // Mounted at the root so it owns both /offerings and the event/series
  // attachment paths without a second router for each parent.
  v1.use(offeringsRouter(offerings));
  v1.use('/contributions', contributionsRoutes);
  v1.use('/pledges', pledgesRouter(pledges));
  v1.use('/members', membersRouter(members, subscriptions));
  v1.use('/members', verificationRouter(verification));
  v1.use('/members', memberShepherdingRouter(shepherding));
  v1.use('/subscriptions', subscriptionsRouter(subscriptions));
  v1.use('/subscription-products', subscriptionProductsRouter(subscriptionProducts));
  v1.use('/ministries', ministriesRouter(ministries));
  v1.use('/presbyter-titles', presbyterTitlesRouter(presbyterTitles));
  v1.use('/audiences', audiencesRouter(audiences));
  v1.use('/series', seriesRouter(series, events));
  v1.use('/imports', importsRouter(imports));
  // The notification plan, its flier and the church defaults. Registered before
  // /events so `/events/{eventId}/notification-plan` never reaches the event
  // router's `/:id` neighbours.
  v1.use('/events', notificationPublishRouter(notificationInstances));
  v1.use('/events', notificationSuppressionsRouter(notificationSuppressions));
  v1.use('/events', notificationChangeRouter(notificationChange));
  // The plan page's own read-only tabs: its delivery log and its change-notice
  // history (AC-92). Before `/events` so the event router's `/:id` neighbours
  // never see these paths.
  v1.use('/events', notificationPlanReadsRouter(notificationDeliveries, notificationChange));
  v1.use('/notification-change-reasons', notificationChangeReasonsRouter(notificationChange));
  v1.use('/events', notificationPlansRouter(notificationPlans));
  v1.use('/notification-plans', notificationPlansLandingRouter(notificationPlans));
  v1.use('/notification-defaults', notificationDefaultsRouter(notificationPlans));
  v1.use('/notification-templates', notificationTemplatesRouter(notificationTemplates));
  v1.use('/notification-deliveries', notificationDeliveriesRouter(notificationDeliveries));
  // Mounted at the root so it owns the page-level reads the divergence sweep
  // found unwired: the summary, the live preference list and the digest send.
  v1.use(
    notificationPageRouter({
      deliveries: notificationDeliveries,
      preferences: notificationPreferences,
      digest: notificationDigest,
    }),
  );
  // The member drawer's reads and lifts. The path shapes, not this mount's
  // order, keep the routes unshadowed: every `/members` route the earlier
  // mounts declare pairs `/:memberNo` with a different literal sub-path (or
  // none), and Express serves the first route whose full path matches, so
  // `/members/{memberNo}/notifications*` is only ever served here.
  v1.use(
    '/members',
    memberNotificationsRouter({
      deliveries: notificationDeliveries,
      preferences: notificationPreferences,
    }),
  );
  v1.use('/members', memberRemindersRouter({ db: options.db, queue: options.notificationQueue }));
  // Registered before /events so /events/:eventId/codes reaches this router.
  v1.use(attendanceCodesRouter(attendanceCodes));
  v1.use('/events', eventsRouter(events, clocking, headcounts, offeringCounts));
  v1.use('/ussd-menu', ussdMenuRouter(options.db, readDb));
  v1.use('/registration-requests', registrationRequestsRouter(registrationRequests));
  v1.use('/shepherding', shepherdingRouter(shepherding));

  app.use('/v1', gate, v1);

  // The member acceptance page is public by design (MR-51): the single-use token
  // and the code are its credential, it answers no member data, and the browser
  // reaches it from the UI origin, so the same allowlist applies.
  app.use('/portal', corsMiddleware(corsOrigins), publicVerificationRouter(verification));

  // A flier is public by design (N-9): the 32-byte token is its only credential
  // and the URL is forwarded with every email. It sits outside `/v1` beside
  // `/ussd/*`, so no bearer is ever required for an image a mail client fetches.
  app.use('/fliers', publicFliersRouter(notificationPlans));
  // N-9's short SMS form: the same public poster, addressed by a 16-hex prefix.
  app.use('/f', publicShortFliersRouter(notificationPlans));
  // The occurrence-media capability route (Q17): outside /v1, token-only, no
  // member data; PDFs stream with attachment/nosniff/no-store, links 302. Both
  // routes share one live resolver and one per-IP fixed-window limiter.
  app.use('/m', publicMediaRouter(occurrenceMedia));
  app.use(publicShortMediaRouter(occurrenceMedia, mediaShortBaseUrl));

  // Browser routes: CORS first, so OPTIONS never reaches a session check.
  app.use('/auth', corsMiddleware(corsOrigins), authRouter(auth, mailer, logger));
  app.use('/gateway', corsMiddleware(corsOrigins));
  app.use('/gateway/v1', gatewayAuth(auth, options.bearerToken), v1);

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.logger = logger;
  app.locals.ussd = ussd;
  app.locals.mediaShortBaseUrl = mediaShortBaseUrl;
  return app;
}
