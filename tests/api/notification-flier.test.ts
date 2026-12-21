import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import {
  DEFAULT_CONTENT,
  DEFAULT_SCHEDULE,
  revise,
  seedTemplate,
  type TemplateSeed,
} from '../helpers/notification-fixtures.js';
import { createS3FlierStore } from '../../src/storage/s3.js';

/**
 * The plan-owned design set (FR-22, N-9; migration 0043): upload/replace/remove
 * by key on the plan, the own -> marker -> default -> text-only resolution, the
 * explicit upload refusal for an unscheduled slot, the animated sniff, the
 * scheduled-only re-pointing, detach-retained legacy rows, and the retired
 * template flier trio.
 */
function tinyPng(): Buffer {
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(64, 7),
  ]);
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  return Buffer.concat([length, Buffer.from(type, 'ascii'), data, crc]);
}

/** An APNG: an `acTL` chunk before the first `IDAT`. */
function apng(): Buffer {
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', Buffer.alloc(13)),
    pngChunk('acTL', Buffer.alloc(8)),
    pngChunk('IDAT', Buffer.from([1, 2, 3])),
  ]);
}

function le32(value: number): Buffer {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(value);
  return bytes;
}

/** An animated WebP: a VP8X chunk whose feature flags carry the animation bit (0x02). */
function animatedWebp(): Buffer {
  const vp8x = Buffer.concat([
    Buffer.from('VP8X', 'ascii'),
    le32(10),
    Buffer.from([0x02, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
  ]);
  return Buffer.concat([
    Buffer.from('RIFF', 'ascii'),
    le32(4 + vp8x.length),
    Buffer.from('WEBP', 'ascii'),
    vp8x,
  ]);
}

/**
 * A tiny S3-compatible double: put/get/delete on path-style keys. It does not
 * verify the signature (a real server would), so it records each request's
 * headers and the suite asserts the shape of the SigV4 the adapter produces.
 */
function fakeS3(): {
  server: Server;
  objects: Map<string, Buffer>;
  requests: Array<{ method: string; url: string; headers: IncomingHttpHeaders }>;
  endpoint: Promise<string>;
} {
  const objects = new Map<string, Buffer>();
  const requests: Array<{ method: string; url: string; headers: IncomingHttpHeaders }> = [];
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      requests.push({ method: req.method ?? '', url: req.url ?? '', headers: req.headers });
      const key = decodeURIComponent((req.url ?? '').replace(/^\/[^/]+\//, ''));
      if (req.method === 'PUT') {
        objects.set(key, Buffer.concat(chunks));
        res.writeHead(200).end();
        return;
      }
      if (req.method === 'GET') {
        const body = objects.get(key);
        if (!body) {
          res.writeHead(404).end();
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
        res.end(body);
        return;
      }
      if (req.method === 'DELETE') {
        objects.delete(key);
        res.writeHead(204).end();
        return;
      }
      res.writeHead(405).end();
    });
  });
  const endpoint = new Promise<string>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    });
  });
  return { server, objects, requests, endpoint };
}

const s3 = fakeS3();

const DAY_MS = 24 * 60 * 60 * 1000;
const today = new Date().toISOString().slice(0, 10);
const futureDate = new Date(Date.parse(`${today}T00:00:00.000Z`) + 14 * DAY_MS)
  .toISOString()
  .slice(0, 10);

interface PlanReadBody {
  revision: number;
  status: string;
  slots: Array<{
    slotId: string;
    kind: string;
    positionInKind: number | null;
    designKey?: string;
    designResolution?: string;
  }>;
  designSets: Array<{
    revision: number;
    designs: Array<{
      key: string;
      state: string;
      contentType: string | null;
      byteSize: number | null;
      sha256: string | null;
      url: string | null;
      uploadedAt: string | null;
    }>;
  }>;
  instances: Array<{ id: string; kind: string }>;
  revisions: Array<{ revision: number; status: string }>;
}

async function activeEvent(harness: TestApp, name: string): Promise<string> {
  return (
    await seedEvent(harness.db, {
      name,
      startDate: futureDate,
      endDate: futureDate,
      startTime: '09:00',
      endTime: '12:00',
      sessions: [{ date: futureDate }],
    })
  ).eventId;
}

function scopedTo(eventId: string, options: TemplateSeed = {}): TemplateSeed {
  return { ...options, scope: { include: [{ type: 'event', id: eventId }], exclude: [] } };
}

async function inForcePlan(
  harness: TestApp,
  name: string,
): Promise<{ eventId: string; templateId: string }> {
  const eventId = await activeEvent(harness, name);
  const template = await seedTemplate(harness.db, scopedTo(eventId, { name: `${name} template` }));
  const made = await revise(harness.app, eventId, template.templateId);
  expect(made.status).toBe(201);
  return { eventId, templateId: template.templateId };
}

async function planRead(harness: TestApp, eventId: string): Promise<PlanReadBody> {
  const response = await request(harness.app)
    .get(`/v1/events/${eventId}/notification-plan`)
    .set(readHeaders);
  expect(response.status).toBe(200);
  return response.body as PlanReadBody;
}

function latestSet(plan: PlanReadBody) {
  return plan.designSets[plan.designSets.length - 1]!;
}

function designOf(plan: PlanReadBody, key: string) {
  return latestSet(plan).designs.find((design) => design.key === key);
}

function resolutionOf(plan: PlanReadBody, kind: string, positionInKind = 1): string | undefined {
  return plan.slots.find((slot) => slot.kind === kind && slot.positionInKind === positionInKind)
    ?.designResolution;
}

function putDesign(
  harness: TestApp,
  eventId: string,
  key: string,
  bytes: Buffer,
  type = 'image/png',
) {
  return request(harness.app)
    .put(`/v1/events/${eventId}/notification-plan/designs/${key}`)
    .set(writeHeaders)
    .set('Content-Type', type)
    .send(bytes);
}

function putMarker(harness: TestApp, eventId: string, key: string) {
  return request(harness.app)
    .put(`/v1/events/${eventId}/notification-plan/designs/${key}`)
    .set(writeHeaders)
    .set('Content-Type', 'application/json')
    .send({ none: true });
}

function deleteDesign(harness: TestApp, eventId: string, key: string) {
  return request(harness.app)
    .delete(`/v1/events/${eventId}/notification-plan/designs/${key}`)
    .set(writeHeaders)
    .send({});
}

async function servedBytes(harness: TestApp, url: string): Promise<Buffer> {
  const image = await request(harness.app).get(url);
  expect(image.status).toBe(200);
  return Buffer.isBuffer(image.body) ? image.body : Buffer.from(image.text, 'binary');
}

describe('plan designs (FR-22, 0043)', () => {
  let harness: TestApp;
  const bytes = tinyPng();

  beforeAll(async () => {
    harness = await createTestApp();
  });

  afterAll(async () => {
    await harness.close();
  });

  it('starts design-less: fresh plans inherit no poster, and the template trio is retired', async () => {
    const { eventId, templateId } = await inForcePlan(harness, 'Designless');
    const plan = await planRead(harness, eventId);
    expect(plan.designSets).toEqual([{ revision: 1, designs: [] }]);
    expect(plan.slots.every((slot) => slot.designResolution === 'text_only')).toBe(true);

    const [row] = await harness.db.query<{ with_flier: number }>(
      `select count(*)::int as with_flier from notification_slot_instances i
         join notification_plans p on p.id = i.plan_id
        where p.event_id = $1 and i.flier_id is not null`,
      [eventId],
    );
    expect(Number(row!.with_flier)).toBe(0);

    const trio = await request(harness.app)
      .get(`/v1/notification-templates/${templateId}/flier`)
      .set(readHeaders);
    expect(trio.status).toBe(404);
    expect(trio.body.code).toBe('route_not_found');
  });

  it('uploads a default design, writes the next revision and serves it immutably', async () => {
    const { eventId } = await inForcePlan(harness, 'Defaulted');
    const upload = await putDesign(harness, eventId, 'default', bytes);
    expect(upload.status).toBe(201);
    expect(upload.body.revision).toBe(2);

    const plan = await planRead(harness, eventId);
    const design = designOf(plan, 'default');
    expect(design).toMatchObject({
      state: 'design',
      contentType: 'image/png',
      byteSize: bytes.length,
    });
    expect(design!.url).toMatch(/^\/fliers\/[a-f0-9]{64}$/);
    expect(resolutionOf(plan, 'announce')).toBe('plan_default');
    expect(resolutionOf(plan, 'starts')).toBe('plan_default');
    expect(resolutionOf(plan, 'last')).toBe('plan_default');

    const served = await servedBytes(harness, design!.url!);
    expect(Buffer.compare(served, bytes)).toBe(0);
  });

  it('resolves own design over marker over default, per slot', async () => {
    const { eventId } = await inForcePlan(harness, 'Resolved');
    expect((await putDesign(harness, eventId, 'default', bytes)).status).toBe(201);
    expect((await putDesign(harness, eventId, 'starts-1', bytes)).status).toBe(201);
    expect((await putMarker(harness, eventId, 'announce-1')).status).toBe(201);

    const plan = await planRead(harness, eventId);
    expect(resolutionOf(plan, 'announce')).toBe('explicit_none');
    expect(resolutionOf(plan, 'starts')).toBe('own');
    expect(resolutionOf(plan, 'last')).toBe('plan_default');
    expect(designOf(plan, 'announce-1')).toEqual({
      key: 'announce-1',
      state: 'explicit_none',
    });
  });

  it('refuses an explicit upload to an unscheduled slot and stores nothing', async () => {
    const { eventId } = await inForcePlan(harness, 'Orphan');
    const before = (await planRead(harness, eventId)).revision;
    const refused = await putDesign(harness, eventId, 'reminder-1', bytes);
    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('design_slot_not_scheduled');
    expect((await planRead(harness, eventId)).revision).toBe(before);

    // A marker is not an upload: recording none for an unscheduled slot stands.
    const marker = await putMarker(harness, eventId, 'reminder-1');
    expect(marker.status).toBe(201);
    expect(designOf(await planRead(harness, eventId), 'reminder-1')?.state).toBe('explicit_none');
  });

  it('refuses animated WebP and APNG, an oversize body and a wrong type, storing nothing', async () => {
    const { eventId } = await inForcePlan(harness, 'Still only');
    const before = (await planRead(harness, eventId)).revision;

    const animated = await putDesign(harness, eventId, 'default', animatedWebp(), 'image/webp');
    expect(animated.status).toBe(400);
    expect(animated.body.code).toBe('unsupported_flier');

    const apngUpload = await putDesign(harness, eventId, 'default', apng(), 'image/png');
    expect(apngUpload.status).toBe(400);
    expect(apngUpload.body.code).toBe('unsupported_flier');

    const notImage = await putDesign(harness, eventId, 'default', Buffer.from('not an image'));
    expect(notImage.status).toBe(400);
    expect(notImage.body.code).toBe('unsupported_flier');

    const oversized = await putDesign(
      harness,
      eventId,
      'default',
      Buffer.concat([tinyPng(), Buffer.alloc(2 * 1024 * 1024, 1)]),
    );
    expect(oversized.status).toBe(413);
    expect(oversized.body.code).toBe('flier_too_large');

    const plan = await planRead(harness, eventId);
    expect(plan.revision).toBe(before);
    expect(latestSet(plan).designs).toEqual([]);
  });

  it('deleting an entry returns the slot to inheritance and the removed token still serves', async () => {
    const { eventId } = await inForcePlan(harness, 'Deletable');
    await putDesign(harness, eventId, 'default', bytes);
    await putDesign(harness, eventId, 'starts-1', bytes);
    const ownUrl = designOf(await planRead(harness, eventId), 'starts-1')!.url!;
    const defaultUrl = designOf(await planRead(harness, eventId), 'default')!.url!;

    const removedOwn = await deleteDesign(harness, eventId, 'starts-1');
    expect(removedOwn.status).toBe(201);
    let plan = await planRead(harness, eventId);
    expect(resolutionOf(plan, 'starts')).toBe('plan_default');
    expect(Buffer.compare(await servedBytes(harness, ownUrl), bytes)).toBe(0);

    const removedDefault = await deleteDesign(harness, eventId, 'default');
    expect(removedDefault.status).toBe(201);
    plan = await planRead(harness, eventId);
    expect(resolutionOf(plan, 'last')).toBe('text_only');
    expect(Buffer.compare(await servedBytes(harness, defaultUrl), bytes)).toBe(0);
  });

  it('reach counts the scheduled future sends a key would re-point', async () => {
    const { eventId } = await inForcePlan(harness, 'Reachable');
    await putDesign(harness, eventId, 'default', bytes);

    const [all] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_slot_instances i
         join notification_plans p on p.id = i.plan_id
        where p.event_id = $1 and i.status = 'scheduled' and i.send_at > now()`,
      [eventId],
    );
    const [starts] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_slot_instances i
         join notification_plans p on p.id = i.plan_id
         join notification_plan_slots s on s.id = i.slot_id
        where p.event_id = $1 and i.status = 'scheduled' and i.send_at > now() and s.kind = 'starts'`,
      [eventId],
    );

    const reachDefault = await request(harness.app)
      .get(`/v1/events/${eventId}/notification-plan/designs/default/reach`)
      .set(readHeaders);
    expect(reachDefault.status).toBe(200);
    expect(reachDefault.body.futureSendCount).toBe(Number(all!.n));

    const reachStarts = await request(harness.app)
      .get(`/v1/events/${eventId}/notification-plan/designs/starts-1/reach`)
      .set(readHeaders);
    expect(reachStarts.status).toBe(200);
    expect(reachStarts.body.futureSendCount).toBe(Number(starts!.n));
  });

  it('re-points scheduled instances only; a sent instance keeps its frozen design', async () => {
    const { eventId } = await inForcePlan(harness, 'Repointed');
    await putDesign(harness, eventId, 'default', bytes);

    const rows = await harness.db.query<{ id: string; flier_id: string | null }>(
      `select i.id, i.flier_id from notification_slot_instances i
         join notification_plans p on p.id = i.plan_id
        where p.event_id = $1 and i.status = 'scheduled' and i.send_at > now()
        order by i.send_at`,
      [eventId],
    );
    expect(rows.length).toBeGreaterThanOrEqual(2);
    const [first, second] = rows;
    const firstFlier = first!.flier_id;
    expect(firstFlier).not.toBeNull();
    await harness.db.query(`update notification_slot_instances set status = 'sent' where id = $1`, [
      first!.id,
    ]);

    await putDesign(harness, eventId, 'default', bytes);

    const [sentRow] = await harness.db.query<{ flier_id: string | null }>(
      `select flier_id from notification_slot_instances where id = $1`,
      [first!.id],
    );
    expect(sentRow!.flier_id).toBe(firstFlier);
    const [scheduledRow] = await harness.db.query<{ flier_id: string | null }>(
      `select flier_id from notification_slot_instances where id = $1`,
      [second!.id],
    );
    expect(scheduledRow!.flier_id).not.toBeNull();
    expect(scheduledRow!.flier_id).not.toBe(firstFlier);
  });

  it('carries designs to a re-armed revision as new tokens, and the old token still serves', async () => {
    const { eventId, templateId } = await inForcePlan(harness, 'Rearmed');
    await putDesign(harness, eventId, 'default', bytes);
    const oldUrl = designOf(await planRead(harness, eventId), 'default')!.url!;

    const cancelled = await request(harness.app)
      .post(`/v1/events/${eventId}/notification-plan/cancel`)
      .set(writeHeaders)
      .send({ reason: 'rearm check' });
    expect(cancelled.status).toBe(200);

    const rearmed = await revise(harness.app, eventId, templateId);
    expect(rearmed.status).toBe(201);
    const plan = await planRead(harness, eventId);
    const carried = designOf(plan, 'default');
    expect(carried?.state).toBe('design');
    expect(carried!.url).not.toBe(oldUrl);
    expect(resolutionOf(plan, 'starts')).toBe('plan_default');
    expect(Buffer.compare(await servedBytes(harness, oldUrl), bytes)).toBe(0);
    expect(Buffer.compare(await servedBytes(harness, carried!.url!), bytes)).toBe(0);
  });

  it('serves a detached legacy template row at its token and never attaches it to a plan', async () => {
    const { eventId, templateId } = await inForcePlan(harness, 'Legacy');
    const token = 'b'.repeat(64);
    await harness.db.query(
      `insert into event_fliers
         (template_id, template_revision, token, storage, storage_key, bytes,
          content_type, byte_size, sha256, uploaded_by)
       values ($1, 1, $2, 'db', null, $3, 'image/png', $4, $5, 'seed')`,
      [templateId, token, bytes, bytes.length, 'c'.repeat(64)],
    );
    expect(Buffer.compare(await servedBytes(harness, `/fliers/${token}`), bytes)).toBe(0);

    const plan = await planRead(harness, eventId);
    expect(latestSet(plan).designs).toEqual([]);
    expect(plan.slots.every((slot) => slot.designResolution === 'text_only')).toBe(true);
  });

  it('previews the in-force revision with each block naming its resolved design', async () => {
    const { eventId } = await inForcePlan(harness, 'Previewed');
    await putDesign(harness, eventId, 'default', bytes);
    await putDesign(harness, eventId, 'starts-1', bytes);

    const preview = await request(harness.app)
      .get(`/v1/events/${eventId}/notification-plan/preview`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    expect(preview.body.revision).toBeGreaterThanOrEqual(3);
    expect(preview.body.blocks.length).toBeGreaterThan(0);
    for (const block of preview.body.blocks) {
      expect(['own', 'default', 'none']).toContain(block.design);
    }
    const emailBlocks = preview.body.blocks.filter(
      (block: { channel: string }) => block.channel === 'email',
    );
    expect(emailBlocks.length).toBeGreaterThan(0);
    for (const block of emailBlocks) {
      expect(block.html).toContain('<');
    }
    expect(preview.body.blocks.some((block: { design: string }) => block.design === 'own')).toBe(
      true,
    );
  });

  it('refuses an unsupported Content-Type with 400, never a 500', async () => {
    const { eventId } = await inForcePlan(harness, 'Gif refusal');
    const refused = await putDesign(
      harness,
      eventId,
      'default',
      Buffer.from('GIF89a01000100800000'),
      'image/gif',
    );
    expect(refused.status).toBe(400);
    expect(refused.body.code).toBe('unsupported_flier');
    const refusedOctet = await putDesign(
      harness,
      eventId,
      'default',
      Buffer.from('whatever'),
      'application/octet-stream',
    );
    expect(refusedOctet.status).toBe(400);
    expect(refusedOctet.body.code).toBe('unsupported_flier');
  });

  it('a Revise after a design write stops the design-era scheduled instances', async () => {
    const { eventId, templateId } = await inForcePlan(harness, 'Superseded designs');
    await putDesign(harness, eventId, 'default', bytes);
    const [oldRow] = await harness.db.query<{ id: string; status: string; revision: number }>(
      `select i.id, i.status, i.revision from notification_slot_instances i
         join notification_plans p on p.id = i.plan_id
         join notification_plan_slots s on s.id = i.slot_id
        where p.event_id = $1 and s.kind = 'starts' and i.status = 'scheduled'
        order by i.send_at limit 1`,
      [eventId],
    );
    expect(oldRow).toBeTruthy();

    // A newer ready template revision with a changed schedule (no `last` slot).
    const detail = await request(harness.app)
      .get(`/v1/notification-templates/${templateId}`)
      .set(readHeaders);
    expect(detail.status).toBe(200);
    const saved = await request(harness.app)
      .put(`/v1/notification-templates/${templateId}`)
      .set(writeHeaders)
      .set('If-Match', detail.headers.etag)
      .send({
        scope: { include: [], exclude: [] },
        schedule: DEFAULT_SCHEDULE.slice(0, 2),
        content: DEFAULT_CONTENT,
      });
    expect(saved.status).toBe(200);
    const published = await request(harness.app)
      .post(`/v1/notification-templates/${templateId}/publish`)
      .set(writeHeaders)
      .set('If-Match', saved.headers.etag)
      .send({ publishReason: 'The template update' });
    expect(published.status).toBe(200);

    const revised = await revise(harness.app, eventId, templateId);
    expect(revised.status).toBe(201);
    const [after] = await harness.db.query<{ status: string }>(
      `select status from notification_slot_instances where id = $1`,
      [oldRow!.id],
    );
    expect(after!.status).toBe('cancelled');
    const [fresh] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_slot_instances i
         join notification_plans p on p.id = i.plan_id
        where p.event_id = $1 and i.revision = $2 and i.status = 'scheduled'`,
      [eventId, revised.body.revision],
    );
    expect(Number(fresh!.n)).toBeGreaterThan(0);
  });

  it('re-freeze carries the design set forward with new tokens', async () => {
    const { eventId, templateId } = await inForcePlan(harness, 'Refrozen designs');
    await putDesign(harness, eventId, 'default', bytes);
    const oldUrl = designOf(await planRead(harness, eventId), 'default')!.url!;

    const detail = await request(harness.app)
      .get(`/v1/notification-templates/${templateId}`)
      .set(readHeaders);
    const saved = await request(harness.app)
      .put(`/v1/notification-templates/${templateId}`)
      .set(writeHeaders)
      .set('If-Match', detail.headers.etag)
      .send({
        scope: { include: [], exclude: [] },
        schedule: DEFAULT_SCHEDULE,
        content: DEFAULT_CONTENT,
      });
    expect(saved.status).toBe(200);
    const published = await request(harness.app)
      .post(`/v1/notification-templates/${templateId}/publish`)
      .set(writeHeaders)
      .set('If-Match', saved.headers.etag)
      .send({ publishReason: 'The template update' });
    expect(published.status).toBe(200);

    const refrozen = await request(harness.app)
      .post(`/v1/events/${eventId}/notification-plan/re-freeze`)
      .set(writeHeaders)
      .send({});
    expect(refrozen.status).toBe(201);
    const plan = await planRead(harness, eventId);
    const carried = designOf(plan, 'default');
    expect(carried?.state).toBe('design');
    expect(carried!.url).not.toBe(oldUrl);
    expect(Buffer.compare(await servedBytes(harness, oldUrl), bytes)).toBe(0);
    expect(Buffer.compare(await servedBytes(harness, carried!.url!), bytes)).toBe(0);
  });

  it('serves the same poster through the short first-party /f/{token} route', async () => {
    const { eventId } = await inForcePlan(harness, 'Short link');
    await putDesign(harness, eventId, 'default', bytes);
    const url = designOf(await planRead(harness, eventId), 'default')!.url!;
    const token = url.split('/').pop()!;

    const short = await request(harness.app).get(`/f/${token.slice(0, 16)}`);
    expect(short.status).toBe(200);
    expect(short.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(short.body as Buffer, bytes)).toBe(0);

    expect((await request(harness.app).get(`/f/${token.slice(0, 15)}`)).status).toBe(404);
    expect((await request(harness.app).get('/f/0000000000000000')).status).toBe(404);
    expect((await request(harness.app).get('/f/not-hex-token-0000')).status).toBe(404);
  });

  it('absolutises the preview poster and shortens the SMS link, with html per block', async () => {
    const eventId = await activeEvent(harness, 'Absolute preview');
    const template = await seedTemplate(
      harness.db,
      scopedTo(eventId, {
        name: 'Absolute preview template',
        schedule: [{ kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 }],
        content: {
          kinds: {
            starts: {
              email: {
                subject: '{{eventName}}',
                body: {
                  type: 'doc',
                  content: [
                    { type: 'paragraph', content: [{ type: 'text', text: '{{flierImage}}' }] },
                  ],
                },
                bodyText: 'See {{flierUrl}}',
              },
              sms: { bodyText: 'Poster {{flierUrl}}' },
            },
          },
        },
      }),
    );
    const made = await revise(harness.app, eventId, template.templateId);
    expect(made.status).toBe(201);
    const uploaded = await putDesign(harness, eventId, 'starts-1', bytes);
    expect(uploaded.status).toBe(201);
    const url = designOf(await planRead(harness, eventId), 'starts-1')!.url!;
    const token = url.split('/').pop()!;

    const preview = await request(harness.app)
      .get(`/v1/notification-templates/${template.templateId}/preview?sampleEventId=${eventId}`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    const email = preview.body.blocks.find(
      (block: { channel: string }) => block.channel === 'email',
    );
    const sms = preview.body.blocks.find((block: { channel: string }) => block.channel === 'sms');
    expect(email.html).toContain(`<img src="http://localhost:3000/fliers/${token}"`);
    expect(email.body).toContain(`http://localhost:3000/fliers/${token}`);
    expect(sms.body).toContain(`http://localhost:3000/f/${token.slice(0, 16)}`);
    expect(sms.html).toBeNull();

    const planPreview = await request(harness.app)
      .get(`/v1/events/${eventId}/notification-plan/preview`)
      .set(readHeaders);
    expect(planPreview.status).toBe(200);
    const planEmail = planPreview.body.blocks.find(
      (block: { channel: string }) => block.channel === 'email',
    );
    expect(planEmail.html).toContain(`<img src="http://localhost:3000/fliers/${token}"`);
  });

  it('the template preview shows the sample plan default except where the plan marks none', async () => {
    const { eventId, templateId } = await inForcePlan(harness, 'Preview marker');
    await putDesign(harness, eventId, 'default', bytes);
    await putMarker(harness, eventId, 'starts-1');
    const defaultUrl = designOf(await planRead(harness, eventId), 'default')!.url!;

    const preview = await request(harness.app)
      .get(`/v1/notification-templates/${templateId}/preview?sampleEventId=${eventId}`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    const announceWa = preview.body.blocks.find(
      (block: { channel: string; kind: string }) =>
        block.channel === 'whatsapp' && block.kind === 'announce',
    );
    const startsWa = preview.body.blocks.find(
      (block: { channel: string; kind: string }) =>
        block.channel === 'whatsapp' && block.kind === 'starts',
    );
    expect(announceWa?.headerMediaUrl).toBe(`http://localhost:3000${defaultUrl}`);
    expect(startsWa?.headerMediaUrl).toBeNull();
  });

  it('cancel stops design-era scheduled instances too', async () => {
    const { eventId } = await inForcePlan(harness, 'Cancelled designs');
    await putDesign(harness, eventId, 'default', bytes);
    const [before] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_slot_instances i
         join notification_plans p on p.id = i.plan_id
        where p.event_id = $1 and i.status = 'scheduled' and i.change_notice_id is null`,
      [eventId],
    );
    expect(Number(before!.n)).toBeGreaterThan(0);

    const cancelled = await request(harness.app)
      .post(`/v1/events/${eventId}/notification-plan/cancel`)
      .set(writeHeaders)
      .send({ reason: 'stop sends' });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.cancelledInstances).toBeGreaterThanOrEqual(Number(before!.n));

    const [after] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_slot_instances i
         join notification_plans p on p.id = i.plan_id
        where p.event_id = $1 and i.status = 'scheduled' and i.change_notice_id is null`,
      [eventId],
    );
    expect(Number(after!.n)).toBe(0);
  });

  it('a crafted oversized WebP chunk length terminates the sniff instead of hanging', async () => {
    const { eventId } = await inForcePlan(harness, 'Crafted chunk');
    const crafted = Buffer.concat([
      Buffer.from('RIFF', 'ascii'),
      le32(20),
      Buffer.from('WEBP', 'ascii'),
      Buffer.from('VP8X', 'ascii'),
      le32(0x80000000),
      Buffer.from([0x00]),
    ]);
    const upload = await putDesign(harness, eventId, 'default', crafted, 'image/webp');
    expect(upload.status).toBe(201);
  });

  it('refuses the verb and the preview with no revision in force; reach reads 0', async () => {
    const eventId = await activeEvent(harness, 'Unrevised');
    const put = await putDesign(harness, eventId, 'default', bytes);
    expect(put.status).toBe(409);
    expect(put.body.code).toBe('plan_not_in_force');

    const preview = await request(harness.app)
      .get(`/v1/events/${eventId}/notification-plan/preview`)
      .set(readHeaders);
    expect(preview.status).toBe(409);
    expect(preview.body.code).toBe('plan_not_in_force');

    const reach = await request(harness.app)
      .get(`/v1/events/${eventId}/notification-plan/designs/default/reach`)
      .set(readHeaders);
    expect(reach.status).toBe(200);
    expect(reach.body.futureSendCount).toBe(0);
  });
});

/**
 * The review's rework of the preview-fidelity renderer leg: the SMS segment
 * range must count the (now legal) short flier link, and a slot whose design
 * set resolves none draws the labelled **Sample flier** placeholder instead of
 * an empty string or the literal token (FR-78, FR-22, N-9).
 */
describe('preview flier fidelity (FR-78, rework)', () => {
  let harness: TestApp;
  const bytes = tinyPng();
  // The sample audience must be non-empty for the segment range to measure.
  const members = [
    { memberNo: 'M-PRV-1', firstName: 'Ada' },
    { memberNo: 'M-PRV-2', firstName: 'Bartholomew' },
  ];

  beforeAll(async () => {
    harness = await createTestApp();
    for (const member of members) {
      const created = await request(harness.app)
        .post('/v1/members')
        .set(writeHeaders)
        .send({
          gender: 'female',
          dob: '1990-01-01',
          placeOfResidence: 'Accra',
          memberNo: member.memberNo,
          firstName: member.firstName,
          lastName: 'Preview',
          joinedOn: '2020-01-01',
          contacts: [{ kind: 'phone', value: testPhone() }],
        });
      expect(created.status).toBe(201);
    }
  });

  afterAll(async () => {
    await harness.close();
  });

  const paragraph = (text: string) => ({
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
  });

  /** One event in force with a poster slot and a design-less sibling slot. */
  async function posterEvent(name: string): Promise<{ eventId: string; templateId: string }> {
    const eventId = await activeEvent(harness, name);
    // 121 GSM characters plus the ~40-character short link crosses the 160-septet
    // single-segment boundary only when the link is actually counted.
    const longBody = `${'a'.repeat(120)} {{flierUrl}}`;
    const content = {
      email: {
        subject: '{{eventName}}',
        body: paragraph('{{flierImage}}'),
        bodyText: 'See {{flierUrl}}',
      },
      sms: { bodyText: longBody },
    };
    const template = await seedTemplate(
      harness.db,
      scopedTo(eventId, {
        name: `${name} template`,
        schedule: [
          { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
          { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
        ],
        content: { kinds: { announce: content, starts: content } },
      }),
    );
    const made = await revise(harness.app, eventId, template.templateId);
    expect(made.status).toBe(201);
    return { eventId, templateId: template.templateId };
  }

  function blocksOf(body: { blocks: Array<Record<string, unknown>> }, kind: string) {
    return body.blocks.filter((block) => block.kind === kind);
  }

  it('measures the short flier link in the template and plan SMS segment ranges', async () => {
    const { eventId, templateId } = await posterEvent('Range with poster');
    const uploaded = await putDesign(harness, eventId, 'announce-1', bytes);
    expect(uploaded.status).toBe(201);

    const templatePreview = await request(harness.app)
      .get(`/v1/notification-templates/${templateId}/preview?sampleEventId=${eventId}`)
      .set(readHeaders);
    expect(templatePreview.status).toBe(200);
    expect(templatePreview.body.counts.audience).toBe(members.length);
    const designedSms = blocksOf(templatePreview.body, 'announce').find(
      (block) => block.channel === 'sms',
    )!;
    expect(String(designedSms.body)).toContain('/f/');
    // 121 characters without the link, 161 with it: one to two segments.
    expect(templatePreview.body.smsSegmentRange).toEqual({ min: 1, max: 2 });

    const planPreview = await request(harness.app)
      .get(`/v1/events/${eventId}/notification-plan/preview`)
      .set(readHeaders);
    expect(planPreview.status).toBe(200);
    expect(planPreview.body.counts.audience).toBe(members.length);
    expect(planPreview.body.smsSegmentRange).toEqual({ min: 1, max: 2 });
  });

  it('draws the labelled Sample flier placeholder where no design resolves', async () => {
    const { eventId, templateId } = await posterEvent('Placeholder preview');
    const uploaded = await putDesign(harness, eventId, 'announce-1', bytes);
    expect(uploaded.status).toBe(201);

    for (const preview of [
      await request(harness.app)
        .get(`/v1/notification-templates/${templateId}/preview?sampleEventId=${eventId}`)
        .set(readHeaders),
      await request(harness.app)
        .get(`/v1/events/${eventId}/notification-plan/preview`)
        .set(readHeaders),
    ]) {
      expect(preview.status).toBe(200);
      const designedEmail = blocksOf(preview.body, 'announce').find(
        (block) => block.channel === 'email',
      )!;
      const posterlessEmail = blocksOf(preview.body, 'starts').find(
        (block) => block.channel === 'email',
      )!;
      expect(String(designedEmail.html)).toContain('<img src="http://localhost:3000/fliers/');
      expect(String(posterlessEmail.html)).toContain('Sample flier');
      expect(String(posterlessEmail.html)).toContain('plan carries no design yet');
      expect(String(posterlessEmail.html)).not.toContain('/fliers/');
      expect(String(posterlessEmail.html)).not.toContain('{{');
      expect(String(posterlessEmail.body)).toContain('Sample flier');
      expect(String(posterlessEmail.body)).not.toContain('{{');

      const posterlessSms = blocksOf(preview.body, 'starts').find(
        (block) => block.channel === 'sms',
      )!;
      expect(String(posterlessSms.body)).toContain('Sample flier');
      expect(String(posterlessSms.body)).not.toContain('{{');

      const derivedInbox = blocksOf(preview.body, 'starts').find(
        (block) => block.channel === 'ussd',
      )!;
      expect(String(derivedInbox.body)).toContain('Sample flier');
      expect(String(derivedInbox.body)).not.toContain('{{');
    }
  });

  it('draws the placeholder for a marker-resolved slot too, not the default', async () => {
    const { eventId, templateId } = await posterEvent('Marker placeholder preview');
    expect((await putDesign(harness, eventId, 'default', bytes)).status).toBe(201);
    expect((await putMarker(harness, eventId, 'starts-1')).status).toBe(201);

    for (const preview of [
      await request(harness.app)
        .get(`/v1/notification-templates/${templateId}/preview?sampleEventId=${eventId}`)
        .set(readHeaders),
      await request(harness.app)
        .get(`/v1/events/${eventId}/notification-plan/preview`)
        .set(readHeaders),
    ]) {
      expect(preview.status).toBe(200);
      const designedEmail = blocksOf(preview.body, 'announce').find(
        (block) => block.channel === 'email',
      )!;
      const markedEmail = blocksOf(preview.body, 'starts').find(
        (block) => block.channel === 'email',
      )!;
      expect(String(designedEmail.html)).toContain('<img src="http://localhost:3000/fliers/');
      expect(String(markedEmail.html)).toContain('Sample flier');
      expect(String(markedEmail.html)).not.toContain('/fliers/');
      expect(String(markedEmail.html)).not.toContain('{{');
    }
  });

  it('keeps the frozen reply-to and church name in both preview emails after live defaults change', async () => {
    const configured = await request(harness.app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ churchName: 'Frozen Assembly', emailReplyTo: 'events@example.org' });
    expect(configured.status).toBe(200);

    const { eventId, templateId } = await posterEvent('Reply-to preview');

    // A later change to the live defaults must not reach a preview of content
    // already in force (FR-78, AC-85): the send renders the revision's frozen
    // `default_snapshot`, so the preview draws the same two values.
    const changed = await request(harness.app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ churchName: 'Changed Assembly', emailReplyTo: 'later@example.org' });
    expect(changed.status).toBe(200);

    for (const preview of [
      await request(harness.app)
        .get(`/v1/notification-templates/${templateId}/preview?sampleEventId=${eventId}`)
        .set(readHeaders),
      await request(harness.app)
        .get(`/v1/events/${eventId}/notification-plan/preview`)
        .set(readHeaders),
    ]) {
      expect(preview.status).toBe(200);
      const email = blocksOf(preview.body, 'announce').find((block) => block.channel === 'email')!;
      expect(String(email.html)).toContain('Frozen Assembly<br>Manage alerts in USSD');
      expect(String(email.html)).not.toContain('Changed Assembly');
      expect(String(email.html)).toContain('mailto:events@example.org');
      expect(String(email.html)).not.toContain('later@example.org');
    }
  });

  it('reads an empty or legacy snapshot as the built-in name and no reply-to, never live defaults', async () => {
    const configured = await request(harness.app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ churchName: 'Live Assembly', emailReplyTo: 'live@example.org' });
    expect(configured.status).toBe(200);

    const { eventId, templateId } = await posterEvent('Legacy snapshot preview');
    // A revision frozen before the key existed carries `{}`; a send renders the
    // built-in name and no reply-to, so the preview must do the same (FR-78).
    await harness.db.query(
      `update notification_plan_revisions set default_snapshot = '{}'::jsonb
        where status = 'in_force'
          and plan_id = (select id from notification_plans where event_id = $1)`,
      [eventId],
    );

    for (const preview of [
      await request(harness.app)
        .get(`/v1/notification-templates/${templateId}/preview?sampleEventId=${eventId}`)
        .set(readHeaders),
      await request(harness.app)
        .get(`/v1/events/${eventId}/notification-plan/preview`)
        .set(readHeaders),
    ]) {
      expect(preview.status).toBe(200);
      const email = blocksOf(preview.body, 'announce').find((block) => block.channel === 'email')!;
      expect(String(email.html)).toContain('The Church<br>Manage alerts in USSD');
      expect(String(email.html)).not.toContain('Live Assembly');
      expect(String(email.html)).not.toContain('mailto:');
    }
  });
});

describe('a store that has lost a design object', () => {
  let harness: TestApp;
  const bytes = tinyPng();

  beforeAll(async () => {
    harness = await createTestApp({
      flierStore: {
        storage: 'db',
        async save(_token, inlineBytes) {
          return { storageKey: null, inlineBytes };
        },
        async load() {
          return null;
        },
        async discard() {},
      },
    });
  });

  afterAll(async () => {
    await harness.close();
  });

  it('fails the design write with delivery_unavailable and writes no revision', async () => {
    const { eventId } = await inForcePlan(harness, 'Lost design');
    const [planRow] = await harness.db.query<{ id: string }>(
      `select id from notification_plans where event_id = $1`,
      [eventId],
    );
    await harness.db.query(
      `insert into event_fliers
         (plan_id, revision, design_key, token, storage, storage_key, bytes,
          content_type, byte_size, sha256, uploaded_by)
       values ($1, 1, 'default', $2, 'db', null, $3, 'image/png', $4, $5, 'seed')`,
      [planRow!.id, 'e'.repeat(64), bytes, bytes.length, 'f'.repeat(64)],
    );
    const before = (await planRead(harness, eventId)).revision;
    const failed = await putDesign(harness, eventId, 'starts-1', bytes);
    expect(failed.status).toBe(503);
    expect(failed.body.code).toBe('delivery_unavailable');
    expect((await planRead(harness, eventId)).revision).toBe(before);
  });
});

describe('plan designs through the s3 store', () => {
  let harness: TestApp;
  const bytes = tinyPng();

  beforeAll(async () => {
    harness = await createTestApp({
      flierStore: createS3FlierStore({
        endpoint: await s3.endpoint,
        bucket: 'fliers',
        region: 'us-east-1',
        accessKeyId: 'minio',
        secretAccessKey: 'minio-secret',
      }),
    });
  });

  afterAll(async () => {
    await harness.close();
  });

  it('stores the design and serves identical bytes, signed SigV4', async () => {
    const { eventId } = await inForcePlan(harness, 'Stored');
    const upload = await putDesign(harness, eventId, 'default', bytes);
    expect(upload.status).toBe(201);
    const plan = await planRead(harness, eventId);
    const design = designOf(plan, 'default');
    expect(Buffer.compare(await servedBytes(harness, design!.url!), bytes)).toBe(0);

    const signed = s3.requests.filter((entry) => entry.headers.authorization !== undefined);
    expect(signed.length).toBeGreaterThan(0);
    expect(String(signed[0]!.headers.authorization)).toMatch(/^AWS4-HMAC-SHA256 Credential=/);
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => s3.server.close(() => resolve()));
});
