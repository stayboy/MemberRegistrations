import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildOpenApiDocument } from '../../src/openapi.js';

describe('OpenAPI contract snapshot', () => {
  it('matches the committed openapi.json', () => {
    const snapshot = JSON.parse(
      readFileSync(new URL('../../openapi.json', import.meta.url), 'utf8'),
    );
    expect(buildOpenApiDocument()).toEqual(snapshot);
  });

  it('names the round endpoints and their success examples', () => {
    const document = buildOpenApiDocument();
    const paths = document.paths as Record<string, unknown>;
    for (const path of [
      '/v1/events',
      '/v1/events/{eventId}',
      '/v1/events/{eventId}/schedule',
      '/v1/events/periods',
      '/v1/events/preview',
      '/v1/series/{id}',
      '/v1/audiences',
      '/v1/audiences/{id}',
      '/v1/notification-summary',
      '/v1/notification-deliveries',
      '/v1/notification-preferences',
      '/v1/notification-digest',
      '/v1/notification-deliveries/{id}/replay',
      '/v1/notification-deliveries/retry',
      '/v1/members/{memberNo}/notifications',
      '/v1/members/{memberNo}/notifications/read-all',
      '/v1/members/{memberNo}/notifications/{id}/read',
      '/v1/members/{memberNo}/notification-deliveries',
      '/v1/members/{memberNo}/notification-settings',
      '/v1/members/{memberNo}/notification-mutes',
      '/v1/members/{memberNo}/notification-mutes/{id}/revoke',
      '/v1/members/{memberNo}/channel-blocks',
      '/v1/members/{memberNo}/channel-blocks/{id}/revoke',
      '/v1/notification-templates',
      '/v1/notification-templates/{id}',
      '/v1/notification-templates/{id}/publish',
      '/v1/notification-templates/{id}/archive',
      '/v1/notification-templates/{id}/events',
      '/v1/notification-templates/{id}/in-force',
      '/v1/notification-templates/{id}/preview',
      '/v1/events/{eventId}/notification-plan/designs/{key}',
      '/v1/events/{eventId}/notification-plan/designs/{key}/reach',
      '/v1/events/{eventId}/notification-plan/preview',
      '/v1/events/{eventId}/occurrences/{occurrenceId}/access-codes',
      '/v1/events/{eventId}/occurrences/{occurrenceId}/access-codes/{codeId}/void',
    ]) {
      expect(paths[path]).toBeDefined();
    }

    const components = document.components as {
      schemas: Record<
        string,
        {
          anyOf?: unknown[];
          required?: string[];
          properties?: Record<string, unknown>;
          items?: unknown;
        }
      >;
    };
    expect(components.schemas.OccurrenceMediaItem!.properties).toHaveProperty(
      'allowVerifiedAnonymous',
    );
    expect(components.schemas.OccurrenceMediaPatch!.properties).toHaveProperty(
      'allowVerifiedAnonymous',
    );
    expect(components.schemas.OccurrenceAccessCode).toBeDefined();
    expect(components.schemas.OccurrenceAccessCode!.properties).toHaveProperty('codeHint');
    expect(components.schemas.OccurrenceAccessCode!.required).toContain('codeHint');
    const codeHintSchema = (
      components.schemas.OccurrenceAccessCode!.properties as Record<
        string,
        { type?: string[]; description?: string }
      >
    ).codeHint;
    expect(codeHintSchema?.type).toEqual(['string', 'null']);
    expect(codeHintSchema?.description).toContain('48***1');
    expect(
      (
        components.schemas.OccurrenceAccessCodeIssueResult as {
          properties?: {
            item?: { properties?: Record<string, unknown>; required?: string[] };
          };
        }
      ).properties?.item?.properties,
    ).toHaveProperty('codeHint');
    expect(
      (
        components.schemas.OccurrenceAccessCodeIssueResult as {
          properties?: { item?: { required?: string[] } };
        }
      ).properties?.item?.required,
    ).toContain('codeHint');
    expect(components.schemas.OccurrenceAccessCodeList).toBeDefined();

    const accessCodes = paths['/v1/events/{eventId}/occurrences/{occurrenceId}/access-codes'] as {
      get: { description?: string };
      post: { description?: string };
    };
    expect(accessCodes.get.description).toContain('codeHint');
    expect(accessCodes.post.description).toContain('codeHint');
    const voidCode = paths[
      '/v1/events/{eventId}/occurrences/{occurrenceId}/access-codes/{codeId}/void'
    ] as { post: { description?: string } };
    expect(voidCode.post.description).toContain('codeHint');

    const events = paths['/v1/events'] as {
      get: { responses: Record<string, { content?: Record<string, { examples?: unknown }> }> };
    };
    expect(events.get.responses['200']!.content!['application/json']!.examples).toBeTruthy();

    const schedule = paths['/v1/events/{eventId}/schedule'] as {
      put: {
        requestBody: { content: Record<string, { schema?: unknown }> };
        responses: Record<string, { content?: Record<string, { schema?: unknown }> }>;
      };
    };
    expect(schedule.put.requestBody.content['application/json']!.schema).toEqual({
      $ref: '#/components/schemas/EventScheduleWrite',
    });
    expect(schedule.put.responses['200']!.content!['application/json']!.schema).toEqual({
      $ref: '#/components/schemas/EventScheduleWriteResult',
    });
    expect(components.schemas.EventScheduleWrite!.anyOf).toHaveLength(3);
    expect(components.schemas.EventParent!.required).toContain('schedule');
  });

  it('pins the public /m and short-host capability contracts unchanged', () => {
    const document = buildOpenApiDocument();
    const paths = document.paths as Record<
      string,
      {
        parameters?: Array<{
          name?: string;
          in?: string;
          schema?: { type?: string; pattern?: string };
        }>;
        get?: { description?: string; responses?: Record<string, { description?: string }> };
      }
    >;
    const legacy = paths['/m/{token}'];
    expect(legacy).toBeDefined();
    expect(legacy!.parameters?.[0]).toMatchObject({
      name: 'token',
      in: 'path',
      schema: { type: 'string', pattern: '^[a-f0-9]{16,64}$' },
    });
    expect(legacy!.get?.description).toContain('the unguessable token');
    expect(legacy!.get?.description).toContain('60 requests/min/IP');
    expect(legacy!.get?.description).toContain('key `m:<ip>`');
    expect(legacy!.get?.responses?.['429']?.description).toContain('rate_limited');

    const short = paths['/{code}'];
    expect(short).toBeDefined();
    expect(short!.parameters?.[0]).toMatchObject({ name: 'code', in: 'path' });
    expect(short!.get?.description).toContain(
      'Served only at the root of the configured `MEDIA_SHORT_BASE_URL` short host (never under `/m`)',
    );
    expect(short!.get?.description).toContain('same per-client-IP limiter');
    expect(short!.get?.responses?.['429']?.description).toContain('rate_limited');
  });
});
