import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';

/**
 * Decision 27 / API AC-41 (2026-12-19): `POST /v1/members` requires `dob` (a
 * real calendar date, not in the future), `gender` (an explicit choice) and
 * `placeOfResidence` (non-empty text). The update contract stays partial, while
 * the member import and the documented visitor/USSD exceptions keep their own
 * optional-field rules.
 */
let harness: TestApp;
let app: TestApp['app'];

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;
});

afterAll(async () => {
  await harness.close();
});

const base = {
  memberNo: 'RF-1001',
  firstName: 'Required',
  lastName: 'Fields',
  gender: 'female',
  dob: '1990-01-01',
  placeOfResidence: 'Accra',
  contacts: [{ kind: 'phone', value: '0801 555 7001' }],
};

async function create(body: Record<string, unknown>) {
  return request(app).post('/v1/members').set(writeHeaders).send(body);
}

describe('required create-member fields', () => {
  it('refuses a missing or blank field with 422 naming it and writes no member', async () => {
    for (const [field, value] of [
      ['dob', undefined],
      ['gender', undefined],
      ['placeOfResidence', undefined],
    ] as const) {
      const body: Record<string, unknown> = { ...base, memberNo: `RF-MISS-${field}` };
      if (value === undefined) delete body[field];
      else body[field] = value;

      const response = await create(body);
      expect(response.status).toBe(422);
      expect(response.body.code).toBe('validation_error');
      expect(String(response.body.detail)).toContain(field);

      const [row] = await harness.db.query('select member_no from members where member_no = $1', [
        `RF-MISS-${field}`,
      ]);
      expect(row).toBeUndefined();
    }
  });

  it('refuses an unreal or future date, an unknown gender and a blank residence', async () => {
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ dob: '1985-02-31' }, 'dob'],
      [{ dob: '2999-01-01' }, 'dob'],
      [{ gender: 'unknown' }, 'gender'],
      [{ placeOfResidence: '   ' }, 'placeOfResidence'],
    ];

    for (const [patch, field] of cases) {
      const response = await create({ ...base, memberNo: `RF-BAD-${field}`, ...patch });
      expect(response.status).toBe(422);
      expect(response.body.code).toBe('validation_error');
      expect(String(response.body.detail)).toContain(field);
    }
  });

  it('accepts and stores a complete payload', async () => {
    const response = await create({ ...base, memberNo: 'RF-1002', placeOfResidence: '  Tema  ' });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      memberNo: 'RF-1002',
      dob: '1990-01-01',
      gender: 'female',
    });

    const [row] = await harness.db.query<{ place_of_residence: string }>(
      'select place_of_residence from members where member_no = $1',
      ['RF-1002'],
    );
    expect(row!.place_of_residence).toBe('Tema');
  });

  it('keeps the update contract partial', async () => {
    const created = await create({
      ...base,
      memberNo: 'RF-1003',
      contacts: [{ kind: 'phone', value: '0801 555 7003' }],
    });
    expect(created.status).toBe(201);
    const etag = created.headers.etag as string;

    const response = await request(app)
      .put('/v1/members/RF-1003')
      .set({ ...writeHeaders, 'If-Match': etag })
      .send({ firstName: 'Still' });
    expect(response.status).toBe(200);

    const read = await request(app).get('/v1/members/RF-1003').set(readHeaders);
    expect(read.body).toMatchObject({
      firstName: 'Still',
      dob: '1990-01-01',
      gender: 'female',
      placeOfResidence: 'Accra',
    });
  });

  it('keeps the member import exception: rows without the three fields still import', async () => {
    const response = await request(app)
      .post('/v1/imports/members')
      .set(writeHeaders)
      .send({
        rows: [{ memberNo: 'RF-IMP-1', firstName: 'Imported', lastName: 'Legacy' }],
      });
    expect(response.status).toBeLessThan(400);
  });
});
