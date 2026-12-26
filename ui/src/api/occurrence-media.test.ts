import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, problemCode } from './errors';
import {
  cancelSubActivity,
  clearOccurrenceScheduledOpen,
  createOccurrenceMediaLink,
  createOccurrenceMediaPdf,
  createSubActivity,
  getOccurrenceOpen,
  issueOccurrenceAccessCode,
  listOccurrenceAccessCodes,
  listOccurrenceMedia,
  listSubActivities,
  markOccurrenceOpened,
  occurrenceAccessCodeVoidPath,
  occurrenceAccessCodesPath,
  occurrenceMediaBasePath,
  occurrenceMediaItemPath,
  occurrenceMediaPath,
  occurrenceOpenPath,
  occurrenceTriggerPreviewPath,
  patchOccurrenceMedia,
  postOccurrenceMedia,
  previewOccurrenceTrigger,
  replaceOccurrenceMediaLink,
  replaceOccurrenceMediaPdf,
  setOccurrenceScheduledOpen,
  updateSubActivity,
  voidOccurrenceAccessCode,
  voidOccurrenceOpen,
  withdrawOccurrenceMedia,
  type AccessCode,
  type OccurrenceMediaItem,
  type TriggerPreview,
} from './occurrence-media';

const BASE = 'https://gateway.test';
const TOKEN = 'session-token';
const EVENT = 'evt-1';
const OCC = 'occ-1';

const fetchMock = vi.fn();

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

function jsonReply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function stub(...replies: Response[]): void {
  for (const reply of replies) fetchMock.mockResolvedValueOnce(reply);
  vi.stubGlobal('fetch', fetchMock);
}

const OPEN_STATE = {
  occurrenceId: OCC,
  opened: null,
  scheduledFor: null,
  voided: null,
};

const SUB = {
  id: 'sub-1',
  occurrenceId: OCC,
  name: 'Bible study',
  startTime: '18:00',
  endTime: '19:00',
  status: 'scheduled',
  venue: 'Main Auditorium',
  createdBy: 'officer-1',
  createdAt: '2026-12-13T17:30:00.000Z',
  updatedBy: 'officer-1',
  updatedAt: '2026-12-13T17:30:00.000Z',
  cancelledAt: null,
  cancelledBy: null,
  cancelReason: null,
};

const ITEM: OccurrenceMediaItem = {
  id: 'media-1',
  occurrenceId: OCC,
  subActivityId: null,
  subActivityName: null,
  kind: 'link',
  title: 'Watch live',
  description: null,
  status: 'draft',
  visibleUntil: null,
  allowVerifiedAnonymous: false,
  token: 'a'.repeat(32),
  shortToken: 'abcdef0123',
  url: '/m/' + 'a'.repeat(32),
  shortUrl: 'https://bit.ly/abcdef0123',
  revision: 1,
  content: {
    linkUrl: 'https://example.test/live',
    contentType: null,
    byteSize: null,
    sha256: null,
  },
  postedAt: null,
  postedBy: null,
  withdrawnAt: null,
  withdrawnBy: null,
  withdrawReason: null,
  copiedFromItemId: null,
  createdBy: 'officer-1',
  createdAt: '2026-12-13T17:30:00.000Z',
  updatedBy: 'officer-1',
  updatedAt: '2026-12-13T17:30:00.000Z',
};

const MUTATION = { item: ITEM, copiedToOccurrenceIds: [], notice: null };

const ACCESS_CODE: AccessCode = {
  id: 'code-1',
  occurrenceId: OCC,
  status: 'active',
  issuedBy: 'officer-1',
  issuedAt: '2026-12-13T17:30:00.000Z',
  expiresAt: '2026-12-13T19:30:00.000Z',
  voidedAt: null,
  voidedBy: null,
  voidReason: null,
  redemptionCount: 37,
  lastRedeemedAt: '2026-12-13T17:41:00.000Z',
  codeHint: '48***1',
};

const PREVIEW: TriggerPreview = {
  kind: 'occurrence_opened',
  occurrenceId: OCC,
  occurrenceDate: '2026-12-13',
  willNotify: true,
  reason: null,
  projected: { recipients: 150, channels: { email: 97, sms: 128, whatsapp: 54 } },
  smsReach: 128,
  smsConfirmThreshold: 100,
  acknowledgementRequired: true,
  smsBodyPresent: true,
  kindSuppressed: false,
  smsSuppressed: false,
  message: '128 members will be notified.',
};

describe('occurrence-media paths', () => {
  it('builds officer occurrence paths under the events gateway', () => {
    expect(occurrenceMediaBasePath(EVENT, OCC)).toBe('/gateway/v1/events/evt-1/occurrences/occ-1');
    expect(occurrenceOpenPath(EVENT, OCC)).toBe('/gateway/v1/events/evt-1/occurrences/occ-1/open');
    expect(occurrenceMediaPath(EVENT, OCC)).toBe(
      '/gateway/v1/events/evt-1/occurrences/occ-1/media',
    );
    expect(occurrenceMediaItemPath(EVENT, OCC, 'media-1')).toBe(
      '/gateway/v1/events/evt-1/occurrences/occ-1/media/media-1',
    );
    expect(
      occurrenceTriggerPreviewPath(EVENT, OCC, {
        kind: 'media_posted',
        mediaId: 'media-1',
        subActivityId: 'sub-1',
      }),
    ).toBe(
      '/gateway/v1/events/evt-1/occurrences/occ-1/trigger-preview?kind=media_posted&subActivityId=sub-1&mediaId=media-1',
    );
    expect(occurrenceAccessCodesPath(EVENT, OCC)).toBe(
      '/gateway/v1/events/evt-1/occurrences/occ-1/access-codes',
    );
    expect(occurrenceAccessCodeVoidPath(EVENT, OCC, 'code-1')).toBe(
      '/gateway/v1/events/evt-1/occurrences/occ-1/access-codes/code-1/void',
    );
  });
});

describe('opened facts', () => {
  it('reads the open state with the session bearer and no actor header', async () => {
    stub(jsonReply(OPEN_STATE));
    await expect(getOccurrenceOpen(BASE, TOKEN, EVENT, OCC)).resolves.toEqual(OPEN_STATE);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/open`);
    expect(init.method).toBe('GET');
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect((init.headers as Record<string, string>)['X-Actor-Id']).toBeUndefined();
  });

  it('marks opened with the acknowledgement carried in the body', async () => {
    stub(jsonReply({ ...OPEN_STATE, created: true, notice: { kind: 'occurrence_opened' } }, 201));
    await markOccurrenceOpened(BASE, TOKEN, EVENT, OCC, { acknowledgement: { note: '128' } });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ acknowledgement: { note: '128' } });
    expect((init.headers as Record<string, string>)['X-Actor-Id']).toBeUndefined();
  });

  it('sets and clears the scheduled open', async () => {
    stub(jsonReply(OPEN_STATE), jsonReply({ ...OPEN_STATE, scheduledFor: null }));
    await setOccurrenceScheduledOpen(BASE, TOKEN, EVENT, OCC, {
      scheduledFor: '2026-12-20T17:30:00.000Z',
    });
    await clearOccurrenceScheduledOpen(BASE, TOKEN, EVENT, OCC);

    const [setUrl, setInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(setUrl).toBe(`${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/open-schedule`);
    expect(setInit.method).toBe('PUT');
    const [, deleteInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(deleteInit.method).toBe('DELETE');
  });

  it('voids the opening with its required reason', async () => {
    stub(jsonReply({ ...OPEN_STATE, created: true, suppressedInstance: false }));
    await voidOccurrenceOpen(BASE, TOKEN, EVENT, OCC, { reason: 'Mistaken tap' });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/open/void`);
    expect(JSON.parse(String(init.body))).toEqual({ reason: 'Mistaken tap' });
  });
});

describe('sub-activities', () => {
  it('lists, creates, updates and cancels sub-activities', async () => {
    stub(
      jsonReply({ items: [SUB] }),
      jsonReply(SUB, 201),
      jsonReply({ ...SUB, name: 'Sermon' }),
      jsonReply({ ...SUB, status: 'cancelled', cancelReason: 'Moved' }),
    );
    await listSubActivities(BASE, TOKEN, EVENT, OCC);
    await createSubActivity(BASE, TOKEN, EVENT, OCC, {
      name: 'Bible study',
      startTime: '18:00',
      endTime: '19:00',
    });
    await updateSubActivity(BASE, TOKEN, EVENT, OCC, 'sub-1', { name: 'Sermon' });
    await cancelSubActivity(BASE, TOKEN, EVENT, OCC, 'sub-1', { reason: 'Moved' });

    expect((fetchMock.mock.calls[0] as [string, RequestInit])[0]).toBe(
      `${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/sub-activities`,
    );
    expect((fetchMock.mock.calls[1] as [string, RequestInit])[1].method).toBe('POST');
    const [patchUrl, patchInit] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(patchUrl).toBe(`${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/sub-activities/sub-1`);
    expect(patchInit.method).toBe('PATCH');
    const [cancelUrl, cancelInit] = fetchMock.mock.calls[3] as [string, RequestInit];
    expect(cancelUrl).toBe(
      `${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/sub-activities/sub-1/cancel`,
    );
    expect(JSON.parse(String(cancelInit.body))).toEqual({ reason: 'Moved' });
  });
});

describe('occurrence media', () => {
  it('creates a link draft as JSON and lists media', async () => {
    stub(jsonReply(MUTATION, 201), jsonReply({ items: [ITEM] }));
    await createOccurrenceMediaLink(BASE, TOKEN, EVENT, OCC, {
      kind: 'link',
      title: 'Watch live',
      linkUrl: 'https://example.test/live',
      copyToFutureOccurrences: true,
    });
    await listOccurrenceMedia(BASE, TOKEN, EVENT, OCC);

    const [, createInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((createInit.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(JSON.parse(String(createInit.body))).toMatchObject({
      kind: 'link',
      title: 'Watch live',
      linkUrl: 'https://example.test/live',
      copyToFutureOccurrences: true,
    });
  });

  it('uploads a PDF as a raw application/pdf body with metadata in the query', async () => {
    const pdf = new Blob(['%PDF-1.7'], { type: 'application/pdf' });
    stub(jsonReply({ ...MUTATION, item: { ...ITEM, kind: 'pdf' } }, 201));
    const result = await createOccurrenceMediaPdf(BASE, TOKEN, EVENT, OCC, pdf, {
      title: 'Order of service',
      description: 'Sunday order',
      subActivityId: 'sub-1',
      visibleUntil: '2026-12-20T17:35:00.000Z',
      copyToFutureOccurrences: true,
    });

    expect(result.item.kind).toBe('pdf');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/gateway/v1/events/evt-1/occurrences/occ-1/media?');
    expect(url).toContain('title=Order+of+service');
    expect(url).toContain('description=Sunday+order');
    expect(url).toContain('subActivityId=sub-1');
    expect(url).toContain('visibleUntil=2026-12-20T17%3A35%3A00.000Z');
    expect(url).toContain('copyToFutureOccurrences=true');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/pdf');
    expect(init.body).toBe(pdf);
    expect((init.headers as Record<string, string>)['X-Actor-Id']).toBeUndefined();
  });

  it('sends allowVerifiedAnonymous on PATCH and carries the flag on items', async () => {
    stub(jsonReply({ ...MUTATION, item: { ...ITEM, allowVerifiedAnonymous: true } }));
    const result = await patchOccurrenceMedia(BASE, TOKEN, EVENT, OCC, 'media-1', {
      allowVerifiedAnonymous: true,
    });

    expect(result.item.allowVerifiedAnonymous).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/media/media-1`);
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(String(init.body))).toEqual({ allowVerifiedAnonymous: true });
    expect((init.headers as Record<string, string>)['X-Actor-Id']).toBeUndefined();
  });

  it('lists, issues and voids occurrence access codes', async () => {
    const voided: AccessCode = {
      ...ACCESS_CODE,
      status: 'voided',
      voidedAt: '2026-12-13T18:10:00.000Z',
      voidedBy: 'officer-2',
      voidReason: 'Shared in the wrong group chat',
    };
    stub(
      jsonReply({ items: [ACCESS_CODE] }),
      jsonReply({ code: '482911', item: ACCESS_CODE }, 201),
      jsonReply(voided),
    );
    const list = await listOccurrenceAccessCodes(BASE, TOKEN, EVENT, OCC);
    expect(list.items).toHaveLength(1);
    const issued = await issueOccurrenceAccessCode(BASE, TOKEN, EVENT, OCC, {
      expiresAt: '2026-12-15T19:30:00.000Z',
    });
    expect(issued.code).toBe('482911');
    expect(issued.item.codeHint).toBe('48***1');
    const voidResult = await voidOccurrenceAccessCode(BASE, TOKEN, EVENT, OCC, 'code-1', {
      reason: 'Shared in the wrong group chat',
    });
    expect(voidResult.status).toBe('voided');

    const calls = fetchMock.mock.calls as [string, RequestInit][];
    expect(calls[0]![0]).toBe(`${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/access-codes`);
    expect(calls[0]![1].method).toBe('GET');
    expect(calls[1]![0]).toBe(`${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/access-codes`);
    expect(calls[1]![1].method).toBe('POST');
    expect(JSON.parse(String(calls[1]![1].body))).toEqual({
      expiresAt: '2026-12-15T19:30:00.000Z',
    });
    expect(calls[2]![0]).toBe(
      `${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/access-codes/code-1/void`,
    );
    expect(calls[2]![1].method).toBe('POST');
    expect(JSON.parse(String(calls[2]![1].body))).toEqual({
      reason: 'Shared in the wrong group chat',
    });
    for (const call of calls) {
      expect((call[1].headers as Record<string, string>)['X-Actor-Id']).toBeUndefined();
    }
  });

  it('patches, replaces link and PDF, posts and withdraws', async () => {
    const pdf = new Blob(['%PDF-1.7'], { type: 'application/pdf' });
    stub(
      jsonReply({ ...MUTATION, item: { ...ITEM, title: 'Updated' } }),
      jsonReply(MUTATION),
      jsonReply(MUTATION),
      jsonReply({ ...MUTATION, item: { ...ITEM, status: 'published' } }),
      jsonReply({
        ...MUTATION,
        item: { ...ITEM, status: 'withdrawn', withdrawReason: 'Stale' },
      }),
    );
    await patchOccurrenceMedia(BASE, TOKEN, EVENT, OCC, 'media-1', {
      title: 'Updated',
      visibleUntil: null,
    });
    await replaceOccurrenceMediaLink(BASE, TOKEN, EVENT, OCC, 'media-1', {
      linkUrl: 'https://example.test/new',
    });
    await replaceOccurrenceMediaPdf(BASE, TOKEN, EVENT, OCC, 'media-1', pdf, {
      title: 'Order of service',
    });
    await postOccurrenceMedia(BASE, TOKEN, EVENT, OCC, 'media-1', {
      acknowledgement: { note: '128' },
      copyToFutureOccurrences: true,
    });
    await withdrawOccurrenceMedia(BASE, TOKEN, EVENT, OCC, 'media-1', { reason: 'Stale' });

    const calls = fetchMock.mock.calls as [string, RequestInit][];
    expect(calls[0]![1].method).toBe('PATCH');
    expect(calls[1]![0]).toBe(
      `${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/media/media-1/replace`,
    );
    expect(calls[1]![1].method).toBe('POST');
    expect(calls[2]![0]).toContain('/media/media-1/replace?title=Order+of+service');
    expect((calls[2]![1].headers as Record<string, string>)['Content-Type']).toBe(
      'application/pdf',
    );
    expect(calls[3]![0]).toBe(
      `${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/media/media-1/post`,
    );
    expect(JSON.parse(String(calls[3]![1].body))).toEqual({
      acknowledgement: { note: '128' },
      copyToFutureOccurrences: true,
    });
    expect(calls[4]![0]).toBe(
      `${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/media/media-1/withdraw`,
    );
    expect(JSON.parse(String(calls[4]![1].body))).toEqual({ reason: 'Stale' });
  });
});

describe('trigger preview and errors', () => {
  it('reads the trigger preview for a kind', async () => {
    stub(jsonReply(PREVIEW));
    await expect(
      previewOccurrenceTrigger(BASE, TOKEN, EVENT, OCC, { kind: 'occurrence_opened' }),
    ).resolves.toEqual(PREVIEW);
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe(
      `${BASE}/gateway/v1/events/evt-1/occurrences/occ-1/trigger-preview?kind=occurrence_opened`,
    );
  });

  it('surfaces problem+json errors through problemCode', async () => {
    stub(
      new Response(
        JSON.stringify({
          type: 'about:blank',
          title: 'Conflict',
          status: 422,
          code: 'acknowledgement_required',
          detail: 'Type 128 to confirm',
        }),
        { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
      ),
    );
    const error = await markOccurrenceOpened(BASE, TOKEN, EVENT, OCC).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(422);
    expect(problemCode(error)).toBe('acknowledgement_required');
    expect((error as ApiError).message).toBe('Type 128 to confirm');
  });
});
