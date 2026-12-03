import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatDatepickerInputEvent, MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { fromIso, isWorkday, toIso } from '../core/dates';

/** Datepicker, który zna BR-1 (min/max) i BR-2 (bez weekendów). Na zewnątrz mówi w ISO. */
@Component({
  selector: 'hd-workday-picker',
  imports: [MatDatepickerModule, MatFormFieldModule, MatInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic">
      <mat-label>{{ label() }}</mat-label>
      <input
        matInput
        readonly
        data-cy="date-input"
        [matDatepicker]="picker"
        [matDatepickerFilter]="workdaysOnly"
        [min]="minDate()"
        [max]="maxDate()"
        [value]="date()"
        (dateChange)="pick($event)"
        (click)="picker.open()"
      />
      <mat-datepicker-toggle matIconSuffix data-cy="date-toggle" [for]="picker" />
      <mat-datepicker #picker />
    </mat-form-field>
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }
    input {
      cursor: pointer;
    }
  `,
})
export class WorkdayPicker {
  readonly value = input.required<string>();
  readonly min = input<string>();
  readonly max = input<string>();
  readonly label = input('Data');
  readonly valueChange = output<string>();

  protected readonly date = computed(() => fromIso(this.value()));
  protected readonly minDate = computed(() => toDate(this.min()));
  protected readonly maxDate = computed(() => toDate(this.max()));
  protected readonly workdaysOnly = (date: Date | null) => date !== null && isWorkday(date);

  protected pick({ value }: MatDatepickerInputEvent<Date>): void {
    if (value) this.valueChange.emit(toIso(value));
  }
}

function toDate(value: string | undefined): Date | null {
  return value ? fromIso(value) : null;
}
