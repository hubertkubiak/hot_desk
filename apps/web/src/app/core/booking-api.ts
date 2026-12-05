import { HttpClient, httpResource } from '@angular/common/http';
import { DOCUMENT, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AdminDesk, Booking, DeskInput, Meta } from './models';

/** Mutacje i metadane. Listy pobierają komponenty przez httpResource. */
@Injectable({ providedIn: 'root' })
export class BookingApi {
  readonly #http = inject(HttpClient);

  readonly meta = httpResource<Meta>(() => '/api/meta');

  constructor() {
    // Serwis żyje tyle co karta przeglądarki, a „dziś” zmienia się o północy. Odświeżamy datę
    // przy każdej nawigacji i po powrocie do karty. Ta sama data nie pobiera list ponownie.
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.meta.reload());

    const document = inject(DOCUMENT);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.meta.reload();
    });
  }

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
