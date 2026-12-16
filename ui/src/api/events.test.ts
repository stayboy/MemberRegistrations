import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_EVENT_LIMIT,
  createEventParent,
  deleteEventAttendance,
  eventAttendancePath,
  eventAttendanceRowPath,
  eventDetailPath,
  eventsListPath,
  getEvent,
  getEventAttendance,
  listEvents,
  updateEventParent,
  writeEventSchedule,
  type EventAttendance,
  type EventItem,
  type EventParentItem,
} from './events';

const BASE = 'https://gateway.test';
const TOKEN = 'session-token';

const EVENT: EventItem = {
  id: 'event-1',
  eventNo: 'E-1',
  name: 'Sunday service',
  seriesId: 'series-1',
  ministry: { code: 'CHOIR', name: 'Choir' },
  timezone: 'UTC',
  startDate: '2026-11-01',
  endDate: '2026-11-01',
  startTime: '09:00',
  endTime: null,
  venueType: 'auditorium',
  venueName: 'Main Auditorium',
  description: null,
  status: 'scheduled',
  source: 'series',
  tracksMembers: true,
  presbyterOnly: false,
  sessions: [
    {
      date: '2026-11-01',
      startTime: '09:00',
      endTime: null,
      status: 'held',
      note: null,
      present: 4,
      expected: 5,
      importedRows: 4,
      capture: null,
      source: 'import',
    },
    {
      date: '2026-11-08',
      startTime: '09:00',
      endTime: null,
      status: 'cancelled',
      note: 'Venue flooded',
      present: 0,
      expected: 5,
      importedRows: 0,
      capture: null,
      source: 'none',
    },
  ],
  offerings: [],
  stats: {
    attachedEvents: 0,
    pledgedMinor: 0,
    paidMinor: 0,
    pendingMinor: 0,
    honorRate: 0,
    contributionCount: 0,
  },
};

const PARENT: EventParentItem = {
  id: 'event-parent-1',
  eventNo: 'EVT-2026-023',
  name: 'Harvest Thanksgiving',
  audienceIds: ['aud-everyone'],
  audiences: [
    {
      id: 'aud-everyone',
      name: 'Everyone',
      system: true,
      summary: 'Everyone - all of membership status active',
    },
  ],
  audienceId: 'aud-everyone',
  audience: {
    id: 'aud-everyone',
    name: 'Everyone',
    system: true,
    summary: 'Everyone - all of membership status active',
  },
  period: null,
  ministry: null,
  presbyterOnly: false,
  timezone: 'Africa/Lagos',
  description: 'Three evenings of thanksgiving',
  venueType: 'hybrid',
  venueName: 'Main Auditorium + Zoom',
  startDate: '2026-11-27',
  endDate: '2026-11-29',
  startTime: '17:00',
  endTime: '19:30',
  tracksMembers: true,
  status: 'draft',
  schedule: { locked: false, reasons: [] },
  recurrence: null,
  occurrences: [],
  offerings: [],
  stats: {
    attachedEvents: 0,
    pledgedMinor: 0,
    paidMinor: 0,
    pendingMinor: 0,
    honorRate: 0,
    contributionCount: 0,
  },
  summary: {
    from: '2026-11-27',
    to: '2026-11-29',
    nextOccurrence: '2026-11-27',
    attendance: {
      memberSessions: { held: 0, expected: 0, present: 0, rate: null },
      lastHeld: null,
      headcountSessions: { held: 0 },
      cancelled: 0,
      upcoming: 2,
    },
    offerings: {
      attachedCount: 0,
      currency: 'GHS',
      paidMinor: 0,
      pledgedMinor: 0,
      outstandingMinor: 0,
      countedMinor: 0,
      visitors: { count: 0, paidMinor: 0 },
    },
  },
};

const ATTENDANCE: EventAttendance = {
  eventId: 'event-1',
  sessionDate: '2026-11-01',
  present: 4,
  expected: 5,
  importedRows: 4,
  rows: [
    {
      id: 'attendance-1',
      memberNo: 'M-1',
      name: 'Ama Mensah',
      gender: 'female',
      age: 32,
      status: 'present',
      source: 'import',
      sessionTime: '09:04',
    },
  ],
};

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function requestOptions(call: number): RequestInit {
  return (fetchMock.mock.calls[call]?.[1] ?? {}) as RequestInit;
}

describe('eventsListPath', () => {
  it('orders from, to and the default limit as the API documents them', () => {
    expect(eventsListPath({ from: '2026-10-02', to: '2026-12-02' })).toBe(
      `/gateway/v1/events?from=2026-10-02&to=2026-12-02&limit=${DEFAULT_EVENT_LIMIT}`,
    );
  });

  it('honours a caller-supplied limit', () => {
    expect(eventsListPath({ from: '2026-10-02', to: '2026-12-02', limit: 25 })).toBe(
      '/gateway/v1/events?from=2026-10-02&to=2026-12-02&limit=25',
    );
  });

  it('appends the page offset after the limit when supplied', () => {
    expect(eventsListPath({ from: '2026-10-02', to: '2026-12-02', limit: 100, offset: 100 })).toBe(
      '/gateway/v1/events?from=2026-10-02&to=2026-12-02&limit=100&offset=100',
    );
  });

  it('adds the series filter between the window and the page size', () => {
    expect(
      eventsListPath({
        from: '2026-10-02',
        to: '2026-12-02',
        seriesId: 'series-1',
        limit: 100,
      }),
    ).toBe('/gateway/v1/events?from=2026-10-02&to=2026-12-02&seriesId=series-1&limit=100');
  });

  it('omits the series filter when it is empty', () => {
    expect(eventsListPath({ from: '2026-10-02', to: '2026-12-02', seriesId: '', limit: 100 })).toBe(
      '/gateway/v1/events?from=2026-10-02&to=2026-12-02&limit=100',
    );
  });

  it('carries view=parent for the parent read', () => {
    expect(
      eventsListPath({ from: '2026-10-02', to: '2026-12-02', view: 'parent', limit: 100 }),
    ).toBe('/gateway/v1/events?from=2026-10-02&to=2026-12-02&view=parent&limit=100');
  });
});

describe('listEvents', () => {
  it('GETs the date window through the gateway with the session bearer', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [EVENT] }));

    const events = await listEvents(BASE, TOKEN, { from: '2026-10-02', to: '2026-12-02' });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `${BASE}/gateway/v1/events?from=2026-10-02&to=2026-12-02&limit=100`,
    );
    expect(requestOptions(0).headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(events).toEqual([EVENT]);
  });

  it('keeps each item’s sessions so the picker needs no second request', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [EVENT] }));

    const [event] = await listEvents(BASE, TOKEN, { from: '2026-10-02', to: '2026-12-02' });

    expect(
      event?.sessions.map((session) => [session.date, session.startTime, session.status]),
    ).toEqual([
      ['2026-11-01', '09:00', 'held'],
      ['2026-11-08', '09:00', 'cancelled'],
    ]);
  });

  it('passes the series filter through to the API query', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [EVENT] }));

    await listEvents(BASE, TOKEN, {
      from: '2026-10-02',
      to: '2026-12-02',
      seriesId: 'series-1',
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `${BASE}/gateway/v1/events?from=2026-10-02&to=2026-12-02&seriesId=series-1&limit=100`,
    );
  });

  it('rejects an empty response body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null));

    await expect(
      listEvents(BASE, TOKEN, { from: '2026-10-02', to: '2026-12-02' }),
    ).rejects.toMatchObject({ status: 500, message: 'The event list response was empty.' });
  });
});

describe('eventDetailPath', () => {
  it('encodes the event id as one path segment', () => {
    expect(eventDetailPath('event/with space')).toBe('/gateway/v1/events/event%2Fwith%20space');
  });

  it('carries view=parent and the window for the parent detail read', () => {
    expect(
      eventDetailPath('event/with space', {
        view: 'parent',
        from: '2026-10-02',
        to: '2026-12-02',
      }),
    ).toBe('/gateway/v1/events/event%2Fwith%20space?view=parent&from=2026-10-02&to=2026-12-02');
  });
});

describe('createEventParent', () => {
  it('POSTs the parent body and returns the created EventParent', async () => {
    fetchMock.mockResolvedValue(jsonResponse(PARENT, 201));

    const created = await createEventParent(BASE, TOKEN, {
      name: 'Harvest Thanksgiving',
      audienceIds: ['aud-everyone'],
      venueType: 'hybrid',
      startTime: '17:00',
      endTime: '19:30',
      tracksMembers: true,
      occurrences: [{ date: '2026-11-27' }, { date: '2026-11-28' }],
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${BASE}/gateway/v1/events`);
    expect(requestOptions(0).method).toBe('POST');
    expect(requestOptions(0).headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(JSON.parse(String(requestOptions(0).body))).toEqual({
      name: 'Harvest Thanksgiving',
      audienceIds: ['aud-everyone'],
      venueType: 'hybrid',
      startTime: '17:00',
      endTime: '19:30',
      tracksMembers: true,
      occurrences: [{ date: '2026-11-27' }, { date: '2026-11-28' }],
    });
    expect(created.id).toBe('event-parent-1');
    expect(created.status).toBe('draft');
  });

  it('rejects an empty response body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null, 201));

    await expect(
      createEventParent(BASE, TOKEN, {
        name: 'Harvest Thanksgiving',
        venueType: 'auditorium',
        startTime: '09:00',
        occurrences: [{ date: '2026-11-27' }],
      }),
    ).rejects.toMatchObject({
      status: 500,
      message: 'The created event response was empty.',
    });
  });
});

describe('updateEventParent', () => {
  it('PATCHes the parent fields and returns the updated EventParent', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ...PARENT, status: 'active' }, 200));

    const updated = await updateEventParent(BASE, TOKEN, 'event/parent 1', {
      name: 'Harvest Thanksgiving',
      venueType: 'hybrid',
      startTime: '17:00',
      description: null,
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${BASE}/gateway/v1/events/event%2Fparent%201`);
    expect(requestOptions(0).method).toBe('PATCH');
    expect(requestOptions(0).headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(JSON.parse(String(requestOptions(0).body))).toEqual({
      name: 'Harvest Thanksgiving',
      venueType: 'hybrid',
      startTime: '17:00',
      description: null,
    });
    expect(updated.status).toBe('active');
  });

  it('sends status alone for the publish move', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ ...PARENT, status: 'active', openedPlan: null }, 200),
    );

    await updateEventParent(BASE, TOKEN, 'event-parent-1', { status: 'active' });

    expect(JSON.parse(String(requestOptions(0).body))).toEqual({ status: 'active' });
  });

  it('carries the pick or the typed acknowledgement, and answers the opened plan', async () => {
    const openedPlan = {
      templateId: 'template-1',
      templateName: 'Sunday announcement',
      templateRevision: 8,
      revision: 1,
      instanceCount: 7,
      smsReach: 128,
    };
    fetchMock.mockResolvedValue(jsonResponse({ ...PARENT, status: 'active', openedPlan }, 200));

    const answered = await updateEventParent(BASE, TOKEN, 'event-parent-1', {
      status: 'active',
      templateId: 'template-2',
      acknowledgement: { note: '128' },
    });

    // FR-98: the door's two carriers ride flat beside the status, and the answer
    // carries the four facts the banner names.
    expect(JSON.parse(String(requestOptions(0).body))).toEqual({
      status: 'active',
      templateId: 'template-2',
      acknowledgement: { note: '128' },
    });
    expect(answered.openedPlan).toEqual(openedPlan);
  });
});

describe('writeEventSchedule', () => {
  it('PUTs one recurrence arm to the schedule path and returns the after-write body', async () => {
    const result = {
      recurrence: {
        schedules: [{ effectiveFrom: '2026-01-04', rrule: 'FREQ=DAILY', endsOn: null }],
        exceptions: [],
      },
      period: null,
      occurrences: [],
      generated: true,
    };
    fetchMock.mockResolvedValue(jsonResponse(result));

    const written = await writeEventSchedule(BASE, TOKEN, 'event/parent 1', {
      recurrence: { rrule: 'FREQ=DAILY', endsOn: '2026-12-31' },
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `${BASE}/gateway/v1/events/event%2Fparent%201/schedule`,
    );
    expect(requestOptions(0).method).toBe('PUT');
    expect(requestOptions(0).headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(JSON.parse(String(requestOptions(0).body))).toEqual({
      recurrence: { rrule: 'FREQ=DAILY', endsOn: '2026-12-31' },
    });
    expect(written).toEqual(result);
  });

  it('PUTs the period arm with the period day vocabulary', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        recurrence: null,
        period: {
          id: 'communion-week',
          name: 'Communion Week',
          frequency: 'monthly',
          days: ['MON'],
        },
        occurrences: [],
        generated: false,
      }),
    );

    const written = await writeEventSchedule(BASE, TOKEN, 'event-1', {
      period: { frequency: 'monthly', days: ['MON'] },
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${BASE}/gateway/v1/events/event-1/schedule`);
    expect(JSON.parse(String(requestOptions(0).body))).toEqual({
      period: { frequency: 'monthly', days: ['MON'] },
    });
    expect(written.generated).toBe(false);
  });

  it('rejects an empty response body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null));

    await expect(
      writeEventSchedule(BASE, TOKEN, 'event-1', { recurrence: { rrule: 'FREQ=DAILY' } }),
    ).rejects.toMatchObject({ status: 500, message: 'The schedule response was empty.' });
  });
});

describe('getEvent', () => {
  it('GETs the event and keeps the ETag header', async () => {
    fetchMock.mockResolvedValue(jsonResponse(EVENT, 200, { ETag: '"e123"' }));

    const detail = await getEvent(BASE, TOKEN, 'event/1');

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${BASE}/gateway/v1/events/event%2F1`);
    expect(requestOptions(0).headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(requestOptions(0).method).toBe('GET');
    expect(detail.event).toEqual(EVENT);
    expect(detail.etag).toBe('"e123"');
  });

  it('rejects an empty response body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null));

    await expect(getEvent(BASE, TOKEN, 'event-1')).rejects.toMatchObject({
      status: 500,
      message: 'The event response was empty.',
    });
  });
});

describe('eventAttendancePath', () => {
  it('encodes the event id and carries the session date as a query', () => {
    expect(eventAttendancePath('event/1', '2026-11-01')).toBe(
      '/gateway/v1/events/event%2F1/attendance?date=2026-11-01',
    );
  });
});

describe('eventAttendanceRowPath', () => {
  it('addresses the attendance id under its event and encodes both ids', () => {
    expect(eventAttendanceRowPath('event/1', 'attendance 1')).toBe(
      '/gateway/v1/events/event%2F1/attendance/attendance%201',
    );
  });
});

describe('deleteEventAttendance', () => {
  it('DELETEs one attendance row through the gateway and accepts 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      deleteEventAttendance(BASE, TOKEN, 'event/1', 'attendance-1'),
    ).resolves.toBeUndefined();

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `${BASE}/gateway/v1/events/event%2F1/attendance/attendance-1`,
    );
    expect(requestOptions(0).method).toBe('DELETE');
    expect(requestOptions(0).headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(requestOptions(0).body).toBeUndefined();
  });

  it('surfaces the API message when the row cannot be removed', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Attendance attendance-1 was not found',
        },
        404,
      ),
    );

    await expect(
      deleteEventAttendance(BASE, TOKEN, 'event-1', 'attendance-1'),
    ).rejects.toMatchObject({ status: 404, message: 'Attendance attendance-1 was not found' });
  });
});

describe('getEventAttendance', () => {
  it('GETs the report for one session with the session bearer', async () => {
    fetchMock.mockResolvedValue(jsonResponse(ATTENDANCE));

    const report = await getEventAttendance(BASE, TOKEN, 'event-1', '2026-11-01');

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `${BASE}/gateway/v1/events/event-1/attendance?date=2026-11-01`,
    );
    expect(requestOptions(0).headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(report).toEqual(ATTENDANCE);
  });

  it('surfaces the API error message for a session with no report', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          type: 'about:blank',
          title: 'Unprocessable Entity',
          status: 422,
          detail: 'Event event-1 has no session on 2026-11-02',
        },
        422,
      ),
    );

    await expect(getEventAttendance(BASE, TOKEN, 'event-1', '2026-11-02')).rejects.toMatchObject({
      status: 422,
      message: 'Event event-1 has no session on 2026-11-02',
    });
  });

  it('rejects an empty response body', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null));

    await expect(getEventAttendance(BASE, TOKEN, 'event-1', '2026-11-01')).rejects.toMatchObject({
      status: 500,
      message: 'The event attendance response was empty.',
    });
  });
});
