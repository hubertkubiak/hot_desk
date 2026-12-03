import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { filter, switchMap } from 'rxjs';
import { toApiError } from '../../core/api-error';
import { BookingApi } from '../../core/booking-api';
import { nextWorkday } from '../../core/dates';
import { AdminBooking } from '../../core/models';
import { Toast } from '../../core/toast';
import { Confirm } from '../../shared/confirm-dialog';
import { StateMessage } from '../../shared/state-message';
import { WorkdayPicker } from '../../shared/workday-picker';

@Component({
  selector: 'hd-admin-bookings',
  imports: [MatButtonModule, StateMessage, WorkdayPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="page">
      <div class="page-head">
        <h1>Wszystkie rezerwacje</h1>
        @if (date(); as value) {
          <hd-workday-picker [value]="value" (valueChange)="picked.set($event)" />
        }
      </div>

      @if (failed()) {
        <hd-state-message
          data-cy="admin-bookings-error"
          message="Nie udało się pobrać rezerwacji."
          [error]="true"
        >
          <button matButton="filled" (click)="retry()">Spróbuj ponownie</button>
        </hd-state-message>
      } @else if (!bookings.hasValue()) {
        <p role="status">Ładowanie rezerwacji…</p>
      } @else if (bookings.value().length === 0) {
        <hd-state-message data-cy="admin-bookings-empty" message="Brak rezerwacji w tym dniu" />
      } @else {
        <div class="panel table-wrap" tabindex="0" role="region" aria-label="Lista rezerwacji">
          <table data-cy="admin-bookings-table">
            <thead>
              <tr>
                <th scope="col">Biurko</th>
                <th scope="col">Piętro</th>
                <th scope="col">Pracownik</th>
                <th scope="col">E-mail</th>
                <th scope="col">Akcje</th>
              </tr>
            </thead>
            <tbody>
              @for (booking of bookings.value(); track booking.id) {
                <tr data-cy="admin-booking-row">
                  <td>
                    <strong>{{ booking.deskCode }}</strong>
                  </td>
                  <td>{{ booking.floor }}</td>
                  <td>{{ booking.userName }}</td>
                  <td>{{ booking.userEmail }}</td>
                  <td>
                    @if (canCancel()) {
                      <button
                        matButton="outlined"
                        data-cy="admin-booking-cancel"
                        [attr.aria-label]="'Anuluj rezerwację ' + booking.deskCode"
                        (click)="cancel(booking)"
                      >
                        Anuluj
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </main>
  `,
})
export class AdminBookings {
  readonly #api = inject(BookingApi);
  readonly #confirm = inject(Confirm);
  readonly #toast = inject(Toast);

  protected readonly picked = signal<string | null>(null);
  readonly #today = computed(() =>
    this.#api.meta.hasValue() ? this.#api.meta.value().today : null,
  );
  protected readonly date = computed(() => {
    const today = this.#today();
    return this.picked() ?? (today && nextWorkday(today));
  });
  protected readonly canCancel = computed(() => (this.date() ?? '') >= (this.#today() ?? ''));

  protected readonly bookings = httpResource<AdminBooking[]>(() => {
    const date = this.date();
    return date ? { url: '/api/admin/bookings', params: { date } } : undefined;
  });
  protected readonly failed = computed(() => !!this.#api.meta.error() || !!this.bookings.error());

  protected retry(): void {
    if (this.#api.meta.error()) this.#api.meta.reload();
    else this.bookings.reload();
  }

  protected cancel(booking: AdminBooking): void {
    this.#confirm
      .ask({
        title: 'Anulować rezerwację?',
        message: `Biurko ${booking.deskCode}, ${booking.userName}.`,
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
        error: (error: unknown) => this.#toast.error(toApiError(error).message),
      });
  }
}
