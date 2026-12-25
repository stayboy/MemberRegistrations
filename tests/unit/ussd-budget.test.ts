import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { isGsm7 } from '../../src/domain/gsm7.js';
import type { UssdRepository, UssdSessionRow } from '../../src/repos/ussd.js';
import type { UssdAdapter, UssdAdapterRequest } from '../../src/ussd/adapters.js';
import { STATES, render, type UssdContext, type UssdServices } from '../../src/ussd/machine.js';
import { type UssdFrame } from '../../src/ussd/pipeline.js';
import { money, parseAmount } from '../../src/ussd/format.js';
import { t, type GlossaryKey } from '../../src/ussd/glossary.js';
import { executeUssdAdapter } from '../../src/routes/ussd.js';
import {
  contextFor,
  emptyInboxContext,
  emptyMutedContext,
  member,
  sessionFor,
} from '../helpers/ussd-context.js';

/**
 * The budget guard: every state the menu tree can reach is rendered at both
 * declared budgets (182, the reference, and 120, Nalo). Three things are
 * asserted: the text fits the budget, every action the state accepts — every
 * key in the rendered `options`, navigation included — is named on a line, and
 * every character is in the basic GSM 03.38 table. A state with no options
 * passes the action half vacuously. The test that pinned the 2026-11-22 defect
 * (a Nalo frame cutting `1 Verify contact` off the profile) is the profile case
 * below.
 */

const services = {} as UssdServices;

function acceptedKeys(text: string, options: ReadonlyArray<{ key: string }>): string[] {
  const lines = text.split('\n');
  return options
    .map((option) => option.key)
    .filter((key) => !lines.some((line) => line === key || line.startsWith(`${key} `)));
}

describe('USSD screen budget (182 and 120)', () => {
  for (const budget of [182, 120]) {
    it(`fits every state and names every accepted action at ${budget}`, () => {
      const failures: string[] = [];
      for (const state of STATES) {
        const rendered = render(state, contextFor(state), sessionFor(budget), services);
        if (rendered.state !== state) failures.push(`${state}: rendered ${rendered.state}`);
        if (rendered.text.length > budget) {
          failures.push(`${state}: ${rendered.text.length} > ${budget} (${rendered.text})`);
        }
        const missing = acceptedKeys(rendered.text, rendered.options);
        if (missing.length > 0) {
          failures.push(`${state}: missing actions ${missing.join(', ')} (${rendered.text})`);
        }
        if (!isGsm7(rendered.text)) {
          failures.push(`${state}: not basic GSM-7 (${rendered.text})`);
        }
      }
      expect(failures).toEqual([]);
    });
  }

  it('keeps the profile action and fits Nalo 120 for a fully populated member', () => {
    const rendered = render('profile', contextFor('profile'), sessionFor(120), services);
    expect(rendered.text.length).toBeLessThanOrEqual(120);
    expect(rendered.text).toContain('1 Verify contact');
    expect(rendered.text.endsWith('...')).toBe(false);
    // The identity and the action survive; the data lines drop whole from the end.
    expect(rendered.text.split('\n')[0]).toBe('Ama Mensah (Female, 32y)');
    expect(rendered.text.split('\n')[1]).toBe('1 Verify contact');
    expect(rendered.text).toContain('Member no. M-1001');
    expect(rendered.text.split('\n').some((line) => line.includes('Shepherd'))).toBe(false);
  });

  it('lays the same profile frame out differently at 182 and 120', () => {
    const wide = render('profile', contextFor('profile'), sessionFor(182), services);
    const narrow = render('profile', contextFor('profile'), sessionFor(120), services);
    expect(wide.text).not.toBe(narrow.text);
    expect(wide.text).toContain('2 Muted notifications');
    expect(wide.text).toContain('Ministries Welfare, Music');
    expect(narrow.text.length).toBeLessThanOrEqual(120);
  });
});

describe('the notification empty states', () => {
  const cases: Array<[string, () => UssdContext, GlossaryKey, string[]]> = [
    [
      'notifications',
      emptyInboxContext,
      'notifications.empty',
      ['7 Upcoming', '8 Profile', '9 Back'],
    ],
    ['notifications.muted_items', emptyMutedContext, 'notifications.no_mutes', ['9 Back']],
  ];

  for (const budget of [182, 120]) {
    it(`fits the empty inbox and the empty muted list at ${budget}`, () => {
      for (const [state, context, key, lines] of cases) {
        const rendered = render(
          state as (typeof STATES)[number],
          context(),
          sessionFor(budget),
          services,
        );
        expect(rendered.state, state).toBe(state);
        expect(rendered.text.length, `${state}: ${rendered.text}`).toBeLessThanOrEqual(budget);
        expect(isGsm7(rendered.text), `${state}: not basic GSM-7`).toBe(true);
        expect(rendered.text, state).toContain(t(key));
        for (const line of lines) expect(rendered.text, `${state}: ${line}`).toContain(line);
      }
    });
  }
});

/**
 * §24d's fourth protected section: a confirm screen never shows its actions
 * without its subject. The two money confirmations keep every amount and the
 * total even when the full sentence does not fit; the welfare and headcount
 * confirmations keep their full subject.
 */
describe('confirm screens keep their subject at 120', () => {
  it('keeps every selected amount and the total on a gift confirm', () => {
    const context = contextFor('offerings.confirm');
    const amounts = context.split ?? [];
    const currency = context.currency ?? 'GHS';
    const total = amounts.reduce((sum, amount) => sum + amount, 0);

    const rendered = render('offerings.confirm', context, sessionFor(120), services);

    expect(rendered.text.length).toBeLessThanOrEqual(120);
    for (const amount of amounts) {
      expect(rendered.text, `amount ${amount}`).toContain(money(amount, currency));
    }
    expect(rendered.text).toContain(`${t('label.total')} ${money(total, currency)}`);
    expect(rendered.text).toContain(`1 ${t('action.accept')}`);
  });

  it('keeps the pledge amount and its total', () => {
    const context = contextFor('offerings.pledge_confirm');
    const amount = context.amountMinor ?? 0;
    const currency = context.currency ?? 'GHS';

    const rendered = render('offerings.pledge_confirm', context, sessionFor(120), services);

    expect(rendered.text.length).toBeLessThanOrEqual(120);
    // One amount is its own total; both the compact and the full form carry it.
    expect(rendered.text).toContain(money(amount, currency));
    expect(rendered.text).toContain(`1 ${t('action.accept')}`);
  });

  it('keeps the welfare product and its premium', () => {
    const context = contextFor('welfare.confirm');
    const product = context.welfareProduct!;

    const rendered = render('welfare.confirm', context, sessionFor(120), services);

    expect(rendered.text.length).toBeLessThanOrEqual(120);
    expect(rendered.text).toContain(product.name);
    expect(rendered.text).toContain(money(product.premiumMinor, product.currency));
    expect(rendered.text).toContain(`1 ${t('action.accept')}`);
  });

  it('keeps the headcount bucket total', () => {
    const context = contextFor('attendance.headcount.confirm');
    const pending = context.headcountPending!;
    const total = pending.counts.reduce((sum, count) => sum + count, 0);

    const rendered = render('attendance.headcount.confirm', context, sessionFor(120), services);

    expect(rendered.text.length).toBeLessThanOrEqual(120);
    expect(rendered.text).toContain(`${t('label.total')} ${total}`);
    expect(rendered.text).toContain(`1 ${t('action.save')}`);
  });
});

/**
 * The three-offering confirm exercises the subject at 120 with one more amount
 * than the guard's two-offering fixture. At three offerings the full form fits
 * 120, so only the presence-and-fit assertion is meaningful here: the screen
 * does not overflow, so it cannot exercise the drop-to-`data` proof. That proof
 * stays on the two-offering case above, where the screen genuinely overflows.
 */
describe('three-offering confirm subject at 120', () => {
  function giftConfirm(amounts: number[]): {
    context: UssdContext;
    currency: string;
    total: number;
  } {
    const context: UssdContext = {
      ...contextFor('offerings.confirm'),
      selected: ['o1', 'o2', 'o3'],
      split: amounts,
      amountMinor: amounts.reduce((sum, amount) => sum + amount, 0),
    };
    return {
      context,
      currency: context.currency ?? 'GHS',
      total: amounts.reduce((sum, amount) => sum + amount, 0),
    };
  }

  it('keeps all three amounts and the total at 120', () => {
    const amounts = [2000, 3000, 4000];
    const { context, currency, total } = giftConfirm(amounts);

    const rendered = render('offerings.confirm', context, sessionFor(120), services);

    expect(rendered.text.length).toBeLessThanOrEqual(120);
    for (const amount of amounts) {
      expect(rendered.text, `amount ${amount}`).toContain(money(amount, currency));
    }
    expect(rendered.text).toContain(`${t('label.total')} ${money(total, currency)}`);
    expect(rendered.text).toContain(`1 ${t('action.accept')}`);
    expect(rendered.text).toContain(`2 ${t('action.change')}`);
  });

  it('keeps three of the widest amounts money() can render at 120', () => {
    const widest = parseAmount('1000000');
    expect(widest).not.toBeNull();
    const amounts = [widest!, widest!, widest!];
    const { context, currency, total } = giftConfirm(amounts);

    const rendered = render('offerings.confirm', context, sessionFor(120), services);

    expect(rendered.text.length).toBeLessThanOrEqual(120);
    for (const amount of amounts) {
      expect(rendered.text, `amount ${money(amount, currency)}`).toContain(money(amount, currency));
    }
    expect(rendered.text).toContain(`${t('label.total')} ${money(total, currency)}`);
    expect(rendered.text).toContain(`1 ${t('action.accept')}`);
  });
});

describe('the adapter budget and page size reach the machine', () => {
  function sessionRow(
    state: UssdSessionRow['state'] = 'profile',
    context: UssdContext = contextFor('profile'),
  ): UssdSessionRow {
    return {
      id: '00000000-0000-0000-0000-000000000001',
      phoneHash: createHmac('sha256', 'test-phone-pepper-16').update('8012345678').digest('hex'),
      memberId: 'm1',
      anonymous: false,
      state,
      context,
      lastInputSeq: 0,
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    };
  }

  function stubRepo(row: UssdSessionRow): UssdRepository {
    return {
      consumeRateLimit: async () => true,
      findOwnedMember: async () => member(),
      loadSession: async () => row,
      createSession: async () => row.id,
      touchSession: async () => {},
      resetSession: async () => {},
    } as unknown as UssdRepository;
  }

  function stubAdapter(maxMsgChars: number): UssdAdapter {
    return {
      id: `stub-${maxMsgChars}`,
      route: `/ussd/stub-${maxMsgChars}`,
      authenticator() {},
      toFrame(): UssdFrame {
        return {
          phone: '8012345678',
          sessionId: '00000000-0000-0000-0000-000000000001',
          input: '',
          seq: 0,
        };
      },
      toWire(render) {
        return { text: render.text };
      },
      maxMsgChars,
      pageSize:
        maxMsgChars >= 182
          ? { events: 3, offerings: 5, notifications: 3, media: 2 }
          : { events: 2, offerings: 3, notifications: 2, media: 1 },
    };
  }

  async function renderThroughSeam(
    maxMsgChars: number,
    state: UssdSessionRow['state'] = 'profile',
  ): Promise<string> {
    const result = await executeUssdAdapter(
      stubAdapter(maxMsgChars),
      { raw: Buffer.from('{}'), headers: {} } satisfies UssdAdapterRequest,
      {
        repo: stubRepo(sessionRow(state, contextFor(state as (typeof STATES)[number]))),
        services,
        phonePepper: 'test-phone-pepper-16',
      },
    );
    return result.render.text;
  }

  it('renders the frame to the adapter maxMsgChars rather than a fixed 182', async () => {
    const wide = await renderThroughSeam(182);
    const narrow = await renderThroughSeam(120);
    expect(narrow.length).toBeLessThanOrEqual(120);
    expect(narrow).not.toBe(wide);
    expect(narrow).toContain('1 Verify contact');
    expect(wide).toContain('2 Muted notifications');
  });

  it('carries the adapter page size beside the budget, unread as a cap', async () => {
    const wide = await renderThroughSeam(182, 'activities');
    const narrow = await renderThroughSeam(120, 'activities');
    expect(wide.split('\n').filter((line) => /^[1-7] \S/.test(line))).toHaveLength(3);
    expect(narrow.split('\n').filter((line) => /^[1-7] \S/.test(line))).toHaveLength(2);
    expect(narrow.length).toBeLessThanOrEqual(120);
  });

  it('defaults a frame that declares no budget to 182', () => {
    const rendered = render(
      'profile',
      contextFor('profile'),
      { ...sessionFor(182), budget: undefined },
      services,
    );
    expect(rendered.text).toContain('2 Muted notifications');
  });
});
