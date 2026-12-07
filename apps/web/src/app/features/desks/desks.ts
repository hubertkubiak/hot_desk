import { httpResource } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { Params, Router } from '@angular/router';
import { filter, finalize, switchMap, tap } from 'rxjs';
import { toApiError } from '../../core/api-error';
import { BookingApi } from '../../core/booking-api';
import { formatDay, isBookable, nextWorkday } from '../../core/dates';
import { Desk, Page } from '../../core/models';
import { Toast } from '../../core/toast';
import { Confirm } from '../../shared/confirm-dialog';
import { StateMessage } from '../../shared/state-message';
import { WorkdayPicker } from '../../shared/workday-picker';
import { DeskCard } from './desk-card';

const PAGE_SIZE = 8;

@Component({
  selector: 'hd-desks',
  imports: [
    DeskCard,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatSelectModule,
    StateMessage,
    WorkdayPicker,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './desks.html',
  styleUrl: './desks.scss',
})
export class Desks {
  readonly #api = inject(BookingApi);
  readonly #router = inject(Router);
  readonly #confirm = inject(Confirm);
  readonly #toast = inject(Toast);

  // Adres URL jest jedynym źródłem stanu filtrów, więc odświeżenie niczego nie gubi.
  readonly date = input<string>();
  readonly floor = input<string>();
  readonly monitor = input<string>();
  readonly window = input<string>();
  readonly page = input<string>();

  protected readonly meta = this.#api.meta;
  protected readonly skeletons = Array.from({ length: PAGE_SIZE }, (_, i) => i);
  protected readonly pending = signal(false);

  protected readonly selectedDate = computed(() => {
    if (!this.meta.hasValue()) return null;
    const { today, maxDate } = this.meta.value();
    const date = this.date();
    return isBookable(date, today, maxDate) ? date : nextWorkday(today);
  });
  protected readonly dayLabel = computed(() => formatDay(this.selectedDate() ?? ''));
  protected readonly selectedFloor = computed(() =>
    ['1', '2', '3'].includes(this.floor() ?? '') ? this.floor()! : '',
  );
  protected readonly pageNumber = computed(() => {
    const page = Number(this.page());
    return Number.isInteger(page) && page > 0 ? page : 1;
  });

  protected readonly desks = httpResource<Page<Desk>>(() => {
    const date = this.selectedDate();
    if (!date) return undefined;
    const params: Record<string, string | number> = {
      date,
      page: this.pageNumber(),
      pageSize: PAGE_SIZE,
    };
    if (this.selectedFloor()) params['floor'] = this.selectedFloor();
    if (this.monitor() === 'true') params['monitor'] = 'true';
    if (this.window() === 'true') params['window'] = 'true';
    return { url: '/api/desks', params };
  });

  protected readonly failed = computed(() => !!this.meta.error() || !!this.desks.error());
  protected readonly pageCount = computed(() =>
    this.desks.hasValue() ? Math.max(1, Math.ceil(this.desks.value().total / PAGE_SIZE)) : 1,
  );
  /** Strona spoza zakresu (np. `?page=99`) – są biurka, ale nie na tej stronie. */
  protected readonly outOfRange = computed(
    () => this.desks.hasValue() && this.pageNumber() > this.pageCount(),
  );

  constructor() {
    // Zamiast pustej listy wracamy na ostatnią istniejącą stronę, bez nowego wpisu w historii.
    effect(() => {
      if (this.outOfRange()) this.goToPage(this.pageCount(), true);
    });
  }

  /** Każda zmiana filtra wraca na pierwszą stronę. `null` usuwa parametr z adresu. */
  protected setFilter(params: Params): void {
    this.#navigate({ page: null, ...params });
  }

  protected clearFilters(): void {
    this.#navigate({ floor: null, monitor: null, window: null, page: null });
  }

  protected goToPage(page: number, replaceUrl = false): void {
    this.#navigate({ page: page === 1 ? null : page }, replaceUrl);
  }

  protected retry(): void {
    if (this.meta.error()) this.meta.reload();
    else this.desks.reload();
  }

  protected book(desk: Desk): void {
    const date = this.selectedDate();
    if (!date) return;

    this.#confirm
      .ask({
        title: `Zarezerwować biurko ${desk.code}?`,
        message: `Termin: ${formatDay(date)}.`,
        confirmLabel: 'Zarezerwuj',
      })
      .pipe(
        filter(Boolean),
        tap(() => this.pending.set(true)),
        switchMap(() => this.#api.book(desk.id, date)),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: () => {
          this.#toast.success(`Biurko ${desk.code} jest Twoje.`);
          this.desks.reload();
        },
        error: (error: unknown) => {
          const { code, message } = toApiError(error);
          if (code === 'USER_HAS_BOOKING') {
            this.#toast.error(message, { label: 'Moje rezerwacje', path: '/bookings' });
          } else {
            this.#toast.error(message);
          }
          if (code === 'DESK_TAKEN') this.desks.reload();
        },
      });
  }

  #navigate(queryParams: Params, replaceUrl = false): void {
    void this.#router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl });
  }
}
