/**
 * Print every USSD machine state at both declared budgets (182, the reference, and 120, Nalo), and
 * assert the console's profile frame.
 *
 *   npx tsx scripts/mock/dump-ussd.ts
 *
 * The fixtures are the ones `tests/unit/ussd-budget.test.ts` measures, so a length printed here is
 * the length the guard sees. The last line reproduces `mockups/ussd/console.html`'s handset: the
 * console draws the player's own `render()` for a synthetic Ama Mensah, and the profile must be 103
 * characters on Nalo. That is the one assertion this round makes against the console's drawing.
 */
import { isGsm7 } from '../../src/domain/gsm7.js';
import {
  STATES,
  render,
  type UssdContext,
  type UssdProfile,
  type UssdServices,
} from '../../src/ussd/machine.js';
import { contextFor, sessionFor } from '../../tests/helpers/ussd-context.js';

const services = {} as UssdServices;
const failures: string[] = [];

for (const state of STATES) {
  for (const budget of [182, 120]) {
    const rendered = render(state, contextFor(state), sessionFor(budget), services);
    const flag = rendered.text.length > budget ? ' OVER BUDGET' : '';
    console.log(
      `${budget}  ${state.padEnd(28)} ${String(rendered.text.length).padStart(3)}${flag}`,
    );
    if (rendered.text.length > budget)
      failures.push(`${state} at ${budget}: ${rendered.text.length}`);
    if (!isGsm7(rendered.text)) failures.push(`${state} at ${budget}: not basic GSM 03.38`);
  }
}

// `mockups/ussd/console.html` frame #2: the synthetic member the console draws (MEM-0001, 34,
// Choir and Ushering), reached by the `6` keypress after the Notifications entry.
const consoleProfile: UssdProfile = {
  memberNo: 'MEM-0001',
  name: 'Ama Mensah',
  gender: 'female',
  age: 34,
  ministries: ['Choir', 'Ushering'],
  shepherd: { memberNo: 'M-1003', name: 'Yaw Owusu', gender: 'male', age: 41 },
  attendance: {
    status: 'regular',
    attended: 5,
    expected: 5,
    window: 5,
    lastAttendedOn: '2026-11-09',
  },
};
const consoleContext: UssdContext = { ...contextFor('profile'), profile: consoleProfile };
const consoleFrame = render('profile', consoleContext, sessionFor(120), services);
const consoleLength = consoleFrame.text.length;
console.log('');
console.log(consoleFrame.text);
console.log('');
console.log(`console profile (Nalo, 120): ${consoleLength} characters`);
if (consoleLength !== 103) {
  failures.push(`console profile at 120: ${consoleLength}, expected 103`);
}

if (failures.length > 0) {
  console.error('');
  for (const failure of failures) console.error(`FAIL ${failure}`);
  process.exit(1);
}
