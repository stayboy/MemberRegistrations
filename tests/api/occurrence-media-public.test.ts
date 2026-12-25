import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { mediaShortCode } from '../../src/domain/occurrence-media.js';

/**
 * The shortened first-party route and the shared `/m` + short-host per-IP
 * rate limiter (occurrence-media Q17/Q20): one live resolver, identical
 * statuses/headers, host separation from reserved/SPA paths, and 429 abuse
 * handling that never echoes the token.
 */

const today = new Date().toISOString().slice(0, 10);
const SHORT_HOST = 'bit.ly';

function pdfBytes(): Buffer {
  return Buffer.from('%PDF-1.4\n%short probe\n1 0 obj\n<<>>\nendobj\n');
}

let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let occurrenceId: string;

async function createMedia(
  body: Record<string, unknown> = {},
  event = eventId,
  occurrence = occurrenceId,
) {
  return request(app)
    .post(`/v1/events/${event}/occurrences/${occurrence}/media`)
    .set(writeHeaders)
    .send({
      kind: 'link',
      title: 'Short link probe',
      linkUrl: 'https://example.org/short',
      ...body,
    });
}

async function postMedia(id: string, event = eventId, occurrence = occurrenceId) {
  return request(app)
    .post(`/v1/events/${event}/occurrences/${occurrence}/media/${id}/post`)
    .set(writeHeaders)
    .send({});
}

beforeAll(async () => {
  harness = await createTestApp({ mediaShortBaseUrl: 'https://bit.ly' });
  app = harness.app;
  const seeded = await seedEvent(harness.db, {
    name: 'Short link public probe',
    timezone: 'UTC',
    startDate: today,
    endDate: today,
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: today }],
  });
  eventId = seeded.eventId;
  occurrenceId = seeded.occurrenceIds[today]!;
});

afterAll(async () => {
  await harness.close();
});

describe('the short-host media route', () => {
  it('serves a posted link and PDF with the /m statuses and headers, legacy links live, and normalises input', async () => {
    const created = await createMedia({ title: 'Short link' });
    expect(created.status).toBe(201);
    const item = created.body.item as {
      id: string;
      token: string;
      shortToken: string;
      shortUrl: string;
      url: string;
    };
    expect(item.url).toBe(`/m/${item.token}`);
    expect(item.shortToken).toBe(mediaShortCode(item.token));
    expect(item.shortUrl).toBe(`https://bit.ly/${item.shortToken}`);
    expect((await postMedia(item.id)).status).toBe(200);

    const ip = '203.0.113.10';
    const full = await request(app).get(`/m/${item.token}`).set('X-Forwarded-For', ip);
    expect(full.status).toBe(302);
    expect(full.headers.location).toBe('https://example.org/short');
    expect(full.headers['cache-control']).toBe('no-store');

    const legacy = await request(app)
      .get(`/m/${item.token.slice(0, 16)}`)
      .set('X-Forwarded-For', ip);
    expect(legacy.status).toBe(302);
    expect(legacy.headers.location).toBe('https://example.org/short');

    const short = await request(app)
      .get(`/${item.shortToken}`)
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(short.status).toBe(302);
    expect(short.headers.location).toBe('https://example.org/short');
    expect(short.headers['cache-control']).toBe('no-store');

    const upperHyphen = await request(app)
      .get(`/${item.shortToken.slice(0, 5).toUpperCase()}-${item.shortToken.slice(5)}`)
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(upperHyphen.status).toBe(302);
    expect(upperHyphen.headers.location).toBe('https://example.org/short');

    // Unknown and malformed inputs answer the same 404 media_not_found.
    for (const path of [
      `/m/not-a-token`,
      `/m/${item.shortToken}`,
      '/0000000000',
      '/uuuuuuuuuu',
      '/9c1e4a7b',
      '/9c1e4a7b2dx',
      '/9c1e4a7b2!',
    ]) {
      const response = await request(app)
        .get(path)
        .set('Host', SHORT_HOST)
        .set('X-Forwarded-For', ip);
      expect(response.status, path).toBe(404);
      expect(response.body.code, path).toBe('media_not_found');
      expect(response.headers['cache-control'], path).toBe('no-store');
    }

    // A PDF streams identically on the short host with attachment/nosniff/no-store.
    const bytes = pdfBytes();
    const uploaded = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media?title=Short%20PDF`)
      .set({ ...writeHeaders, 'Content-Type': 'application/pdf' })
      .send(bytes);
    expect(uploaded.status).toBe(201);
    expect((await postMedia(uploaded.body.item.id)).status).toBe(200);
    const pdf = await request(app)
      .get(`/${uploaded.body.item.shortToken}`)
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(pdf.status).toBe(200);
    expect(pdf.headers['content-type']).toMatch(/^application\/pdf/);
    expect(pdf.headers['content-disposition']).toBe('attachment');
    expect(pdf.headers['x-content-type-options']).toBe('nosniff');
    expect(pdf.headers['cache-control']).toBe('private, no-store');
    expect(Buffer.compare(pdf.body as Buffer, bytes)).toBe(0);
  });

  it('answers withdrawn/expired 410 and draft/cancelled/archived 404 on the short host', async () => {
    const ip = '203.0.113.11';
    const created = await createMedia({ title: 'Withdraw short' });
    const item = created.body.item as { id: string; shortToken: string; token: string };
    // Draft (unposted) is 404 on both routes.
    const draft = await request(app)
      .get(`/${item.shortToken}`)
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(draft.status).toBe(404);
    expect(draft.body.code).toBe('media_not_found');

    await postMedia(item.id);
    await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${item.id}`)
      .set(writeHeaders)
      .send({ visibleUntil: '2001-01-01T00:00:00.000Z' })
      .expect(200);
    const expired = await request(app)
      .get(`/${item.shortToken}`)
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(expired.status).toBe(410);
    expect(expired.headers['cache-control']).toBe('no-store');
    expect(expired.body.code).toBe('media_gone');

    await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${item.id}`)
      .set(writeHeaders)
      .send({ visibleUntil: null })
      .expect(200);
    await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${item.id}/withdraw`)
      .set(writeHeaders)
      .send({ reason: 'Short probe' })
      .expect(200);
    const withdrawn = await request(app)
      .get(`/${item.shortToken}`)
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(withdrawn.status).toBe(410);
    expect(withdrawn.headers['cache-control']).toBe('no-store');

    // Cancelled occurrence hides even a published item with a uniform 404.
    const cancelled = await seedEvent(harness.db, {
      name: 'Cancelled short probe',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      sessions: [{ date: today }],
    });
    const occ = cancelled.occurrenceIds[today]!;
    const hidden = await createMedia({ title: 'Cancelled short' }, cancelled.eventId, occ);
    await postMedia(hidden.body.item.id, cancelled.eventId, occ);
    await request(app)
      .post(`/v1/events/${cancelled.eventId}/occurrences/${occ}/cancel`)
      .set(writeHeaders)
      .send({ note: 'Short probe' })
      .expect(200);
    const hiddenProbe = await request(app)
      .get(`/${hidden.body.item.shortToken}`)
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(hiddenProbe.status).toBe(404);
    expect(hiddenProbe.body.code).toBe('media_not_found');

    const archived = await seedEvent(harness.db, {
      name: 'Archived short probe',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      sessions: [{ date: today }],
    });
    const archOcc = archived.occurrenceIds[today]!;
    const archivedItem = await createMedia({ title: 'Archived short' }, archived.eventId, archOcc);
    await postMedia(archivedItem.body.item.id, archived.eventId, archOcc);
    await request(app).post(`/v1/events/${archived.eventId}/archive`).set(writeHeaders).expect(200);
    const archivedProbe = await request(app)
      .get(`/${archivedItem.body.item.shortToken}`)
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(archivedProbe.status).toBe(404);
  });

  it('never swallows /v1, /m, /health, /openapi.json or static paths and stays host-scoped', async () => {
    const ip = '203.0.113.12';
    const health = await request(app)
      .get('/health')
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(health.status).toBe(200);
    const openapi = await request(app)
      .get('/openapi.json')
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(openapi.status).toBe(200);
    const members = await request(app)
      .get('/v1/members')
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(members.status).toBe(401);
    const favicon = await request(app)
      .get('/favicon.ico')
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(favicon.status).toBe(404);
    expect(favicon.body.code).toBe('route_not_found');
    const auth = await request(app)
      .get('/auth/me')
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', ip);
    expect(auth.status).toBe(401);

    // The short route only exists on the configured short host.
    const created = await createMedia({ title: 'Host scoped' });
    await postMedia(created.body.item.id);
    const wrongHost = await request(app)
      .get(`/${created.body.item.shortToken}`)
      .set('X-Forwarded-For', ip);
    expect(wrongHost.status).toBe(404);
    expect(wrongHost.body.code).toBe('route_not_found');
  });

  it('keeps the PUBLIC_BASE_URL fallback working for the short host in development and tests', async () => {
    const fallback = await createTestApp();
    try {
      const seeded = await seedEvent(fallback.db, {
        name: 'Fallback short host probe',
        timezone: 'UTC',
        startDate: today,
        endDate: today,
        sessions: [{ date: today }],
      });
      const occ = seeded.occurrenceIds[today]!;
      const created = await request(fallback.app)
        .post(`/v1/events/${seeded.eventId}/occurrences/${occ}/media`)
        .set(writeHeaders)
        .send({ kind: 'link', title: 'Fallback', linkUrl: 'https://example.org/fallback' });
      expect(created.status).toBe(201);
      await request(fallback.app)
        .post(`/v1/events/${seeded.eventId}/occurrences/${occ}/media/${created.body.item.id}/post`)
        .set(writeHeaders)
        .send({})
        .expect(200);
      expect(created.body.item.shortUrl).toBe(
        `https://localhost:3000/${created.body.item.shortToken}`,
      );
      const served = await request(fallback.app)
        .get(`/${created.body.item.shortToken}`)
        .set('Host', 'localhost:3000')
        .set('X-Forwarded-For', '203.0.113.13');
      expect(served.status).toBe(302);
      expect(served.headers.location).toBe('https://example.org/fallback');
    } finally {
      await fallback.close();
    }
  });
});

describe('the shared public media rate limiter', () => {
  it('counts 200/302/404/410 equally per IP on both routes, answers 429 rate_limited no-store without the token, and isolates IPs', async () => {
    const ip = '203.0.113.77';
    const created = await createMedia({ title: 'Rate probe' });
    const item = created.body.item as { id: string; token: string; shortToken: string };
    await postMedia(item.id);
    const withdrawnCreated = await createMedia({ title: 'Rate gone probe' });
    const withdrawn = withdrawnCreated.body.item as {
      id: string;
      token: string;
      shortToken: string;
    };
    await postMedia(withdrawn.id);
    await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${withdrawn.id}/withdraw`)
      .set(writeHeaders)
      .send({ reason: 'Rate probe' })
      .expect(200);
    const pdfBytes = Buffer.from('%PDF-1.4\n%rate probe\n1 0 obj\n<<>>\nendobj\n');
    const uploaded = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media?title=Rate%20PDF`)
      .set({ ...writeHeaders, 'Content-Type': 'application/pdf' })
      .send(pdfBytes);
    expect(uploaded.status).toBe(201);
    await postMedia(uploaded.body.item.id);
    const pdfItem = uploaded.body.item as { shortToken: string };

    // 60 requests mixing 302 (valid short link), 404 (unknown /m token),
    // 410 (withdrawn short link) and 200 (PDF short link), spread across both
    // public surfaces so one shared window is exercised.
    let lastStatus = 0;
    for (let index = 0; index < 60; index += 1) {
      const response =
        index % 4 === 0
          ? await request(app)
              .get(`/${item.shortToken}`)
              .set('Host', SHORT_HOST)
              .set('X-Forwarded-For', ip)
          : index % 4 === 1
            ? await request(app).get('/m/not-a-token').set('X-Forwarded-For', ip)
            : index % 4 === 2
              ? await request(app)
                  .get(`/${withdrawn.shortToken}`)
                  .set('Host', SHORT_HOST)
                  .set('X-Forwarded-For', ip)
              : await request(app)
                  .get(`/${pdfItem.shortToken}`)
                  .set('Host', SHORT_HOST)
                  .set('X-Forwarded-For', ip);
      lastStatus = response.status;
    }
    expect(lastStatus).toBe(200);

    // The 61st through either route is 429 with no-store and no token echo.
    for (const path of [`/m/${item.token}`, `/${item.shortToken}`]) {
      const limited = await request(app)
        .get(path)
        .set('Host', SHORT_HOST)
        .set('X-Forwarded-For', ip);
      expect(limited.status).toBe(429);
      expect(limited.headers['cache-control']).toBe('no-store');
      expect(limited.headers['content-type']).toMatch(/^application\/problem\+json/);
      expect(limited.body.code).toBe('rate_limited');
      const body = JSON.stringify(limited.body);
      expect(body).not.toContain(item.token);
      expect(body).not.toContain(item.shortToken);
    }

    // A different client address has its own window.
    const other = await request(app)
      .get(`/${item.shortToken}`)
      .set('Host', SHORT_HOST)
      .set('X-Forwarded-For', '203.0.113.78');
    expect(other.status).toBe(302);

    const [row] = await harness.db.query<{ key: string; count: number }>(
      `select key, count from auth_rate_limits where key = $1`,
      [`m:${ip}`],
    );
    expect(row?.key).toBe(`m:${ip}`);
    expect(Number(row?.count)).toBe(62);
  });
});
