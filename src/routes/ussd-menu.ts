import { Router } from 'express';
import { actorOf } from '../actor.js';
import type { Db, ReadDb } from '../db/sql.js';
import { ussdMenuBlockInputSchema, ussdMenuUnblockInputSchema } from '../schemas/ussd-menu.js';
import { blockUssdScreens, readUssdMenu, unblockUssdScreen } from '../repos/ussd-feature-blocks.js';

/** Admin USSD menu feature blocks: landing read and the two officer writes. */
export function ussdMenuRouter(db: Db, readDb: ReadDb = db): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    const landing = await readUssdMenu(readDb);
    res.setHeader('Cache-Control', 'no-store');
    res.json(landing);
  });

  router.post('/block', async (req, res) => {
    const input = ussdMenuBlockInputSchema.parse(req.body);
    const result = await blockUssdScreens(db, input, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  router.post('/unblock', async (req, res) => {
    const input = ussdMenuUnblockInputSchema.parse(req.body);
    const result = await unblockUssdScreen(db, input, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  return router;
}
