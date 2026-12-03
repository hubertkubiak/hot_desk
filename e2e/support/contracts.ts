import { z } from 'zod';

/**
 * Kontrakt API widziany oczami testów. Ten sam schemat sprawdza prawdziwe odpowiedzi
 * i fixtures, więc stub nie może po cichu rozjechać się z backendem.
 */
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const desk = z.strictObject({
  id: z.number(),
  code: z.string().regex(/^[A-Z]-\d{3}$/),
  floor: z.number().min(1).max(3),
  hasMonitor: z.boolean(),
  nearWindow: z.boolean(),
  isActive: z.boolean(),
});

const booking = z.strictObject({
  id: z.number(),
  deskId: z.number(),
  userId: z.number(),
  date: isoDate,
  status: z.enum(['active', 'cancelled']),
  createdAt: z.iso.datetime(),
  deskCode: z.string(),
  floor: z.number(),
});

const user = z.strictObject({
  id: z.number(),
  email: z.string(),
  name: z.string(),
  role: z.enum(['employee', 'admin']),
});

export const contracts = {
  error: z.strictObject({ code: z.string().regex(/^[A-Z_]+$/), message: z.string().min(1) }),
  meta: z.strictObject({ today: isoDate, maxDate: isoDate }),
  session: z.strictObject({ token: z.string().min(1), user }),
  user,
  booking,
  bookings: z.array(booking),
  desksPage: z.strictObject({
    items: z.array(desk.extend({ isAvailable: z.boolean(), isMine: z.boolean() })),
    total: z.number(),
    page: z.number(),
    pageSize: z.number(),
  }),
  adminDesks: z.array(desk.extend({ futureBookings: z.number() })),
  adminBookings: z.array(booking.extend({ userName: z.string(), userEmail: z.string() })),
};

export type AuthSession = z.infer<typeof contracts.session>;
export type Meta = z.infer<typeof contracts.meta>;
export type Booking = z.infer<typeof contracts.booking>;
export type DesksPage = z.infer<typeof contracts.desksPage>;
export type ApiError = z.infer<typeof contracts.error>;
