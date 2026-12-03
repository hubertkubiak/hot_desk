import { HttpErrorResponse } from '@angular/common/http';
import { plural } from '../features/admin/admin-desks';
import { toApiError } from './api-error';

describe('toApiError', () => {
  it('przepuszcza błąd w formacie API', () => {
    const error = { code: 'DESK_TAKEN', message: 'Zajęte.' };
    expect(toApiError(new HttpErrorResponse({ status: 409, error }))).toEqual(error);
  });

  it.each(['<html>502</html>', null, { foo: 1 }])('daje komunikat zastępczy dla %j', (error) => {
    expect(toApiError(new HttpErrorResponse({ status: 502, error })).code).toBe('UNKNOWN');
  });
});

describe('plural', () => {
  it.each([
    [1, 'rezerwację'],
    [2, 'rezerwacje'],
    [5, 'rezerwacji'],
    [12, 'rezerwacji'],
    [22, 'rezerwacje'],
  ])('%i %s', (count, expected) => {
    expect(plural(count)).toBe(expected);
  });
});
