import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { memberNoParamSchema } from '../schemas/common.js';
import {
  addMemberEventReminderSchema,
  cancelMemberEventReminderSchema,
  editMemberEventReminderSchema,
} from '../schemas/pledges.js';
import type { Db } from '../db/sql.js';
import type { Queue } from '../queue/port.js';
import {
  addMemberEventReminder,
  cancelMemberEventReminder,
  editMemberEventReminder,
  listMemberCalendar,
  listMemberEventReminders,
  retryFailedMemberEventReminder,
} from '../repos/member-reminders.js';

const idSchema = z.string().uuid();

function noStore(res: import('express').Response): void {
  res.setHeader('Cache-Control', 'no-store');
}

/**
 * The member's calendar reads and the officer's member-added event reminder
 * verbs (member-notifications round 2). Every route is personal data and
 * answers `Cache-Control: no-store`; the router is mounted under the bearer
 * gate beside the member notification routes.
 */
export function memberRemindersRouter(dependencies: { db: Db; queue?: Queue }): Router {
  const router = Router();

  router.get('/:memberNo/reminders', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const items = await listMemberCalendar(dependencies.db, memberNo);
    noStore(res);
    res.json({ items });
  });

  router.get('/:memberNo/event-reminders', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const items = await listMemberEventReminders(dependencies.db, memberNo);
    noStore(res);
    res.json({ items });
  });

  router.post('/:memberNo/event-reminders', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const input = addMemberEventReminderSchema.parse(req.body);
    const row = await addMemberEventReminder(
      dependencies.db,
      memberNo,
      input.eventId,
      { scheduledFor: input.scheduledFor, channel: input.channel },
      actorOf(req),
      'admin',
      { authorisedVia: input.authorisedVia, reference: input.reference },
    );
    noStore(res);
    res.status(201).json(row);
  });

  router.post('/:memberNo/event-reminders/:id/move', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const id = idSchema.parse(req.params.id);
    const input = editMemberEventReminderSchema.parse(req.body);
    const row = await editMemberEventReminder(
      dependencies.db,
      memberNo,
      id,
      {
        ...(input.scheduledFor !== undefined ? { scheduledFor: input.scheduledFor } : {}),
        ...(input.channel !== undefined ? { channel: input.channel } : {}),
      },
      actorOf(req),
      'admin',
      { authorisedVia: input.authorisedVia, reference: input.reference },
    );
    noStore(res);
    res.json(row);
  });

  router.patch('/:memberNo/event-reminders/:id', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const id = idSchema.parse(req.params.id);
    const input = editMemberEventReminderSchema.parse(req.body);
    const row = await editMemberEventReminder(
      dependencies.db,
      memberNo,
      id,
      {
        ...(input.scheduledFor !== undefined ? { scheduledFor: input.scheduledFor } : {}),
        ...(input.channel !== undefined ? { channel: input.channel } : {}),
      },
      actorOf(req),
      'admin',
      { authorisedVia: input.authorisedVia, reference: input.reference },
    );
    noStore(res);
    res.json(row);
  });

  router.post('/:memberNo/event-reminders/:id/cancel', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const id = idSchema.parse(req.params.id);
    const input = cancelMemberEventReminderSchema.parse(req.body);
    const row = await cancelMemberEventReminder(
      dependencies.db,
      memberNo,
      id,
      actorOf(req),
      'admin',
      { authorisedVia: input.authorisedVia, reference: input.reference },
    );
    noStore(res);
    res.json(row);
  });

  router.delete('/:memberNo/event-reminders/:id', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const id = idSchema.parse(req.params.id);
    const input = cancelMemberEventReminderSchema.parse(req.body);
    const row = await cancelMemberEventReminder(
      dependencies.db,
      memberNo,
      id,
      actorOf(req),
      'admin',
      { authorisedVia: input.authorisedVia, reference: input.reference },
    );
    noStore(res);
    res.json(row);
  });

  router.post('/:memberNo/event-reminders/:id/retry', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    memberNoParamSchema.parse(req.params.memberNo);
    await retryFailedMemberEventReminder(dependencies.db, id, actorOf(req), dependencies.queue);
    const [row] = await dependencies.db.query<{ id: string }>(
      'select id from member_event_reminders where id = $1',
      [id],
    );
    noStore(res);
    res.json({ id: row?.id ?? id, status: 'pending' });
  });

  return router;
}
