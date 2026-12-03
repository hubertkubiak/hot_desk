import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AdminDesk, Booking, DeskInput, Meta } from './models';

/** Mutacje i metadane. Listy pobierają komponenty przez httpResource. */
@Injectable({ providedIn: 'root' })
export class BookingApi {
  readonly #http = inject(HttpClient);

  readonly meta = httpResource<Meta>(() => '/api/meta');

  book(deskId: number, date: string) {
    return this.#http.post<Booking>('/api/bookings', { deskId, date });
  }

  cancel(bookingId: number) {
    return this.#http.delete<void>(`/api/bookings/${bookingId}`);
  }

  createDesk(desk: DeskInput) {
    return this.#http.post<AdminDesk>('/api/admin/desks', desk);
  }

  setDeskActive(deskId: number, isActive: boolean) {
    return this.#http.patch<AdminDesk & { cancelledBookings: number }>(
      `/api/admin/desks/${deskId}`,
      { isActive },
    );
  }
}
