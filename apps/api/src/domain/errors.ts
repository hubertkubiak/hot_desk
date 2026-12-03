export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const errors = {
  validation: (message: string) => new AppError(400, 'VALIDATION_ERROR', message),
  dateOutOfRange: () =>
    new AppError(400, 'DATE_OUT_OF_RANGE', 'Rezerwować można od dziś do 14 dni naprzód.'),
  dateWeekend: () =>
    new AppError(400, 'DATE_WEEKEND', 'Biurka można rezerwować tylko w dni robocze.'),
  bookingInPast: () =>
    new AppError(400, 'BOOKING_IN_PAST', 'Nie można anulować rezerwacji z przeszłości.'),
  invalidCredentials: () =>
    new AppError(401, 'INVALID_CREDENTIALS', 'Nieprawidłowy e-mail lub hasło.'),
  unauthorized: () => new AppError(401, 'UNAUTHORIZED', 'Zaloguj się, aby kontynuować.'),
  forbidden: () => new AppError(403, 'FORBIDDEN', 'Brak uprawnień.'),
  notFound: (what = 'Zasób') => new AppError(404, 'NOT_FOUND', `${what} nie istnieje.`),
  deskTaken: () => new AppError(409, 'DESK_TAKEN', 'Biurko jest już zarezerwowane na ten dzień.'),
  userHasBooking: () => new AppError(409, 'USER_HAS_BOOKING', 'Masz już rezerwację na ten dzień.'),
  deskCodeTaken: () => new AppError(409, 'DESK_CODE_TAKEN', 'Biurko o tym kodzie już istnieje.'),
};
