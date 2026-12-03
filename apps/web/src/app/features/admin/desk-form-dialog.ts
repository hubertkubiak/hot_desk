import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { toApiError } from '../../core/api-error';
import { BookingApi } from '../../core/booking-api';
import { AdminDesk } from '../../core/models';
import { Toast } from '../../core/toast';

@Component({
  selector: 'hd-desk-form-dialog',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form data-cy="desk-form" [formGroup]="form" (ngSubmit)="submit()">
      <h2 mat-dialog-title>Dodaj biurko</h2>
      <mat-dialog-content>
        <mat-form-field appearance="outline">
          <mat-label>Kod</mat-label>
          <input matInput data-cy="desk-form-code" formControlName="code" autocomplete="off" />
          <mat-hint>Na przykład A-109</mat-hint>
          @if (form.controls.code.hasError('taken')) {
            <mat-error data-cy="desk-form-code-error">Biurko o tym kodzie już istnieje</mat-error>
          } @else if (form.controls.code.invalid) {
            <mat-error data-cy="desk-form-code-error">Kod musi mieć format A-101</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Piętro</mat-label>
          <mat-select data-cy="desk-form-floor" formControlName="floor">
            @for (floor of [1, 2, 3]; track floor) {
              <mat-option [value]="floor" [attr.data-cy]="'desk-form-floor-' + floor">
                Piętro {{ floor }}
              </mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-checkbox data-cy="desk-form-monitor" formControlName="hasMonitor"
          >Monitor</mat-checkbox
        >
        <mat-checkbox data-cy="desk-form-window" formControlName="nearWindow">
          Przy oknie
        </mat-checkbox>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" data-cy="desk-form-cancel" mat-dialog-close>Wróć</button>
        <button
          matButton="filled"
          type="submit"
          data-cy="desk-form-submit"
          [disabled]="form.invalid || pending()"
        >
          Dodaj
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-dialog-content {
      display: grid;
      gap: 0.75rem;
      padding-top: 0.5rem !important;
    }
  `,
})
export class DeskFormDialog {
  readonly #api = inject(BookingApi);
  readonly #toast = inject(Toast);
  readonly #ref = inject<MatDialogRef<DeskFormDialog, AdminDesk>>(MatDialogRef);

  protected readonly pending = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Z]-\d{3}$/)]],
    floor: [1, Validators.required],
    hasMonitor: false,
    nearWindow: false,
  });

  protected submit(): void {
    if (this.form.invalid || this.pending()) return;
    this.pending.set(true);
    this.#api.createDesk(this.form.getRawValue()).subscribe({
      next: (desk) => this.#ref.close(desk),
      error: (error: unknown) => {
        this.pending.set(false);
        const { code, message } = toApiError(error);
        // Błąd znika sam, gdy użytkownik zmieni kod, bo walidacja pola liczy się od nowa.
        if (code === 'DESK_CODE_TAKEN') this.form.controls.code.setErrors({ taken: true });
        else this.#toast.error(message);
      },
    });
  }
}
