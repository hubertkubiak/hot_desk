/**
 * Wspólny kalendarz testów. API ma zamrożone „dziś”, więc te daty nigdy się nie zestarzeją.
 * Poniedziałek wybrany celowo: okno dziś + 14 dni kończy się w dzień roboczy i obejmuje dwa weekendy.
 */
export const DATES = {
  today: '2026-03-02',
  tomorrow: '2026-03-03',
  saturday: '2026-03-07',
  sunday: '2026-03-08',
  lastBookable: '2026-03-16',
  firstTooLate: '2026-03-17',
  lastFriday: '2026-02-27',
} as const;

export const USERS = {
  anna: 'anna@hotdesk.test',
  piotr: 'piotr@hotdesk.test',
  kasia: 'kasia@hotdesk.test',
} as const;

export const TOKEN_KEY = 'hotdesk.token';

export type Role = 'employee' | 'admin';

export const isProduction = () => Cypress.expose('target') === 'production';
