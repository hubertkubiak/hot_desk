import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSlideToggle, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { filter, of, switchMap } from 'rxjs';
import { toApiError } from '../../core/api-error';
import { BookingApi } from '../../core/booking-api';
import { AdminDesk } from '../../core/models';
import { Toast } from '../../core/toast';
import { Confirm } from '../../shared/confirm-dialog';
import { StateMessage } from '../../shared/state-message';
import { DeskFormDialog } from './desk-form-dialog';

@Component({
  selector: 'hd-admin-desks',
  imports: [MatButtonModule, MatSlideToggleModule, StateMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="page">
      <div class="page-head">
        <h1>Zarządzanie biurkami</h1>
        <button matButton="filled" data-cy="desk-add" (click)="add()">Dodaj biurko</button>
      </div>

      @if (desks.error()) {
        <hd-state-message
          data-cy="admin-desks-error"
          message="Nie udało się pobrać biurek."
          [error]="true"
        >
          <button matButton="filled" (click)="desks.reload()">Spróbuj ponownie</button>
        </hd-state-message>
      } @else if (desks.hasValue()) {
        <div class="panel table-wrap" tabindex="0" role="region" aria-label="Lista biurek">
          <table data-cy="admin-desks-table">
            <thead>
              <tr>
                <th scope="col">Kod</th>
                <th scope="col">Piętro</th>
                <th scope="col">Cechy</th>
                <th scope="col">Przyszłe rezerwacje</th>
                <th scope="col">Aktywne</th>
              </tr>
            </thead>
            <tbody>
              @for (desk of desks.value(); track desk.id) {
                <tr data-cy="admin-desk-row">
                  <td data-cy="admin-desk-code">
                    <strong>{{ desk.code }}</strong>
                  </td>
                  <td data-cy="admin-desk-floor">{{ desk.floor }}</td>
                  <td data-cy="admin-desk-features">{{ features(desk) }}</td>
                  <td data-cy="admin-desk-bookings">{{ desk.futureBookings }}</td>
                  <td>
                    <mat-slide-toggle
                      data-cy="admin-desk-active"
                      [aria-label]="'Aktywne: ' + desk.code"
                      [checked]="desk.isActive"
                      (change)="toggle(desk, $event.source)"
                    />
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <p role="status">Ładowanie biurek…</p>
      }
    </main>
  `,
})
export class AdminDesks {
  readonly #api = inject(BookingApi);
  readonly #confirm = inject(Confirm);
  readonly #dialog = inject(MatDialog);
  readonly #toast = inject(Toast);

  protected readonly desks = httpResource<AdminDesk[]>(() => '/api/admin/desks');

  protected features(desk: AdminDesk): string {
    const names = [desk.hasMonitor && 'monitor', desk.nearWindow && 'przy oknie'].filter(Boolean);
    return names.join(', ') || 'brak';
  }

  protected add(): void {
    this.#dialog
      .open<DeskFormDialog, void, AdminDesk>(DeskFormDialog, { width: '26rem' })
      .afterClosed()
      .pipe(filter((desk) => desk !== undefined))
      .subscribe((desk) => {
        this.#toast.success(`Dodano biurko ${desk.code}.`);
        this.desks.reload();
      });
  }

  protected toggle(desk: AdminDesk, control: MatSlideToggle): void {
    const isActive = control.checked;
    const needsConfirm = !isActive && desk.futureBookings > 0;
    const confirmed = needsConfirm
      ? this.#confirm.ask({
          title: `Dezaktywować biurko ${desk.code}?`,
          message: `Dezaktywacja anuluje ${desk.futureBookings} ${plural(desk.futureBookings)}. Kontynuować?`,
          confirmLabel: 'Dezaktywuj',
        })
      : of(true);

    confirmed
      .pipe(
        filter((accepted) => {
          if (!accepted) control.checked = desk.isActive;
          return accepted;
        }),
        switchMap(() => this.#api.setDeskActive(desk.id, isActive)),
      )
      .subscribe({
        next: () => {
          this.#toast.success(`Biurko ${desk.code} jest ${isActive ? 'aktywne' : 'nieaktywne'}.`);
          this.desks.reload();
        },
        error: (error: unknown) => {
          control.checked = desk.isActive;
          this.#toast.error(toApiError(error).message);
        },
      });
  }
}

const rules = new Intl.PluralRules('pl-PL');

/** Biernik: anuluje 1 rezerwację, 2 rezerwacje, 5 rezerwacji. */
export function plural(count: number): string {
  const form = rules.select(count);
  if (form === 'one') return 'rezerwację';
  return form === 'few' ? 'rezerwacje' : 'rezerwacji';
}
