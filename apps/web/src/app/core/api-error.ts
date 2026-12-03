import { HttpErrorResponse } from '@angular/common/http';

export interface ApiError {
  code: string;
  message: string;
}

const FALLBACK: ApiError = {
  code: 'UNKNOWN',
  message: 'Coś poszło nie tak. Spróbuj ponownie za chwilę.',
};

/** Sprowadza każdy błąd (także brak sieci i HTML z proxy) do formatu błędów API. */
export function toApiError(error: unknown): ApiError {
  const body: unknown = error instanceof HttpErrorResponse ? error.error : null;
  if (body && typeof body === 'object' && 'code' in body && 'message' in body) {
    return { code: String(body.code), message: String(body.message) };
  }
  return FALLBACK;
}
