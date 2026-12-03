import { z } from 'zod';
import { isIsoDate } from '../domain/dates.js';

const date = z.string().refine(isIsoDate, 'Data musi mieć format RRRR-MM-DD.');
const queryFlag = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

export const loginBody = z.object({
  email: z.email('Nieprawidłowy format e-maila.'),
  password: z.string().min(1, 'Hasło jest wymagane.'),
});

export const idParam = z.object({ id: z.coerce.number().int().positive() });

export const desksQuery = z.object({
  date: date.optional(),
  floor: z.coerce.number().int().min(1).max(3).optional(),
  monitor: queryFlag,
  window: queryFlag,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(8),
});

export const bookingBody = z.object({ deskId: z.number().int().positive(), date });

export const adminBookingsQuery = z.object({ date });

const deskFields = z.object({
  code: z.string().regex(/^[A-Z]-\d{3}$/, 'Kod musi mieć format A-101.'),
  floor: z.number().int().min(1).max(3),
  hasMonitor: z.boolean(),
  nearWindow: z.boolean(),
  isActive: z.boolean(),
});

export const createDeskBody = deskFields.extend({
  hasMonitor: z.boolean().default(false),
  nearWindow: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateDeskBody = deskFields.partial();

export const testResetBody = z.object({ now: date.optional() }).default({});

export const testSeedBody = z.object({
  desks: z.array(createDeskBody).default([]),
  bookings: z
    .array(
      z.object({
        deskCode: z.string(),
        userEmail: z.string(),
        date,
        status: z.enum(['active', 'cancelled']).optional(),
      }),
    )
    .default([]),
});
