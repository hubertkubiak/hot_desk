import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { toApiError } from '../../core/api-error';
import { BookingApi } from '../../core/booking-api';
import { formatDay } from '../../core/dates';
import { Booking } from '../../core/models';
import { Toast } from '../../core/toast';
import { Confirm } from '../../shared/confirm-dialog';
import { StateMessage } from '../../shared/state-message';

@Component({
  selector: 'hd-bookings',
  imports: [MatButtonModule, RouterLink, StateMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="page">
      <div class="page-head"><h1>Moje rezerwacje</h1></div>

      @if (failed()) {
        <hd-state-message
          data-cy="bookings-error"
          message="Nie udało się pobrać rezerwacji."
          [error]="true"
        >
          <button matButton="filled" data-cy="bookings-retry" (click)="retry()">
            Spróbuj ponownie
          </button>
        </hd-state-message>
      } @else if (sections(); as list) {
        @if (list.upcoming.length + list.past.length === 0) {
          <hd-state-message data-cy="bookings-empty" message="Nie masz jeszcze żadnych rezerwacji">
            <a matButton="filled" routerLink="/desks" data-cy="bookings-empty-link">
              Znajdź biurko
            </a>
          </hd-state-message>
        } @else {
          <section data-cy="bookings-upcoming" aria-labelledby="upcoming">
            <h2 id="upcoming">Nadchodzące</h2>
            @for (booking of list.upcoming; track booking.id) {
              <div class="panel row" data-cy="booking-item">
                <strong data-cy="booking-desk">{{ booking.deskCode }}</strong>
                <span data-cy="booking-date">{{ formatDay(booking.date) }}</span>
                <span class="floor">Piętro {{ booking.floor }}</span>
                <button
                  matButton="outlined"
                  data-cy="booking-cancel"
                  [attr.aria-label]="
                    'Anuluj rezerwację ' + booking.deskCode + ', ' + formatDay(booking.date)
                  "
                  (click)="cancel(booking)"
                >
                  Anuluj
                </button>
              </div>
            } @empty {
              <p data-cy="bookings-upcoming-empty">
                Brak nadchodzących rezerwacji. <a routerLink="/desks">Znajdź biurko</a>
              </p>
            }
          </section>
          @if (list.past.length) {
            <section data-cy="bookings-past" aria-labelledby="past">
              <h2 id="past">Minione</h2>
              @for (booking of list.past; track booking.id) {
                <div class="panel row" data-cy="booking-item">
                  <strong data-cy="booking-desk">{{ booking.deskCode }}</strong>
                  <span data-cy="booking-date">{{ formatDay(booking.date) }}</span>
                  <span class="floor">Piętro {{ booking.floor }}</span>
                </div>
              }
            </section>
          }
        }
      } @else {
        <p role="status" data-cy="bookings-loading">Ładowanie rezerwacji…</p>
      }
    </main>
  `,
  styles: `
    section {
      display: grid;
      gap: 0.75rem;
      margin-bottom: 2rem;
    }
    .row {
      display: grid;
      grid-template-columns: 5rem 1fr auto 7rem;
      align-items: center;
      gap: 1rem;
      min-height: 4.25rem;
      padding: 0.75rem 1.25rem;
    }
    .floor {
      color: var(--hd-muted);
    }
    a:not([matButton]) {
      color: var(--hd-brand);
    }
    @media (max-width: 600px) {
      .row {
        grid-template-columns: 1fr auto;
      }
    }
  `,
})
export class Bookings {
  readonly #api = inject(BookingApi);
  readonly #confirm = inject(Confirm);
  readonly #toast = inject(Toast);

  protected readonly formatDay = formatDay;
  protected readonly bookings = httpResource<Booking[]>(() => '/api/bookings/mine');
  protected readonly failed = computed(() => !!this.#api.meta.error() || !!this.bookings.error());

  protected readonly sections = computed(() => {
    if (!this.bookings.hasValue() || !this.#api.meta.hasValue()) return null;
    const { today } = this.#api.meta.value();
    const all = this.bookings.value();
    return {
      upcoming: all.filter((b) => b.date >= today),
      past: all.filter((b) => b.date < today).reverse(),
    };
  });

  protected retry(): void {
    if (this.#api.meta.error()) this.#api.meta.reload();
    if (this.bookings.error()) this.bookings.reload();
  }

  protected cancel(booking: Booking): void {
    this.#confirm
      .ask({
        title: 'Anulować rezerwację?',
        message: `Biurko ${booking.deskCode}, ${formatDay(booking.date)}.`,
        confirmLabel: 'Anuluj rezerwację',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.#api.cancel(booking.id)),
      )
      .subscribe({
        next: () => {
          this.#toast.success('Rezerwacja anulowana.');
          this.bookings.reload();
        },
        error: (error: unknown) => {
          this.#toast.error(toApiError(error).message);
          this.bookings.reload();
        },
      });
  }
}
