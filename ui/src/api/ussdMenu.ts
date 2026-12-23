import { ApiError } from './errors';
import { gatewayRequest } from './gateway';

/** The admin USSD menu landing's wire shapes (`src/schemas/ussd-menu.ts`). */
export type UssdMenuState = 'open' | 'partial' | 'blocked';

export interface UssdMenuScreen {
  readonly key: string;
  readonly label: string;
  readonly blocked: boolean;
}

export interface UssdMenuDomain {
  readonly key: string;
  readonly label: string;
  readonly state: UssdMenuState;
  readonly childCount: number;
  readonly blockedCount: number;
  readonly screens: readonly UssdMenuScreen[];
}

export interface UssdMenuAuditEntry {
  readonly id: string;
  readonly batchId: string;
  readonly domain: string;
  readonly domainLabel: string;
  readonly screenKey: string;
  readonly screenLabel: string;
  readonly blocked: boolean;
  readonly actor: string;
  readonly reason: string | null;
  readonly at: string;
}

export interface UssdMenuLanding {
  readonly domains: readonly UssdMenuDomain[];
  readonly audit: readonly UssdMenuAuditEntry[];
  readonly auditTotal: number;
}

export interface UssdMenuBlockInput {
  readonly screenKeys: readonly string[];
  readonly reason: string;
}

export interface UssdMenuBlockResult {
  readonly blocked: readonly string[];
  readonly batchId: string;
}

export interface UssdMenuUnblockInput {
  readonly screenKey: string;
}

export interface UssdMenuUnblockResult {
  readonly unblocked: readonly string[];
  readonly batchId: string;
}

export const USSD_MENU_PATH = '/gateway/v1/ussd-menu';

export async function getUssdMenu(
  baseUrl: string,
  sessionToken: string,
  signal?: AbortSignal,
): Promise<UssdMenuLanding> {
  const result = await gatewayRequest<UssdMenuLanding>(baseUrl, USSD_MENU_PATH, {
    sessionToken,
    signal,
  });
  if (!result) throw new ApiError(500, 'The USSD menu response was empty.');
  return {
    domains: [...(result.domains ?? [])],
    audit: [...(result.audit ?? [])],
    auditTotal: result.auditTotal ?? 0,
  };
}

export async function blockUssdScreens(
  baseUrl: string,
  sessionToken: string,
  input: UssdMenuBlockInput,
): Promise<UssdMenuBlockResult> {
  const result = await gatewayRequest<UssdMenuBlockResult>(baseUrl, `${USSD_MENU_PATH}/block`, {
    method: 'POST',
    sessionToken,
    body: { screenKeys: [...input.screenKeys], reason: input.reason },
  });
  if (!result) throw new ApiError(500, 'The USSD menu block response was empty.');
  return { blocked: [...(result.blocked ?? [])], batchId: result.batchId };
}

export async function unblockUssdScreen(
  baseUrl: string,
  sessionToken: string,
  input: UssdMenuUnblockInput,
): Promise<UssdMenuUnblockResult> {
  const result = await gatewayRequest<UssdMenuUnblockResult>(baseUrl, `${USSD_MENU_PATH}/unblock`, {
    method: 'POST',
    sessionToken,
    body: { screenKey: input.screenKey },
  });
  if (!result) throw new ApiError(500, 'The USSD menu unblock response was empty.');
  return { unblocked: [...(result.unblocked ?? [])], batchId: result.batchId };
}
