import { Injectable, makeEnvironmentProviders } from '@angular/core';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
  MAT_NATIVE_DATE_FORMATS,
  NativeDateAdapter,
} from '@angular/material/core';
import { MatDatepickerIntl } from '@angular/material/datepicker';

@Injectable()
class PolishDateAdapter extends NativeDateAdapter {
  override getFirstDayOfWeek(): number {
    return 1;
  }
}

@Injectable()
class PolishDatepickerIntl extends MatDatepickerIntl {
  override calendarLabel = 'Kalendarz';
  override openCalendarLabel = 'Otwórz kalendarz';
  override closeCalendarLabel = 'Zamknij kalendarz';
  override prevMonthLabel = 'Poprzedni miesiąc';
  override nextMonthLabel = 'Następny miesiąc';
  override prevYearLabel = 'Poprzedni rok';
  override nextYearLabel = 'Następny rok';
  override prevMultiYearLabel = 'Poprzednie 24 lata';
  override nextMultiYearLabel = 'Następne 24 lata';
  override switchToMonthViewLabel = 'Wybierz datę';
  override switchToMultiYearViewLabel = 'Wybierz miesiąc i rok';
}

const formats = {
  ...MAT_NATIVE_DATE_FORMATS,
  display: {
    ...MAT_NATIVE_DATE_FORMATS.display,
    dateInput: { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' },
  },
};

export function providePolishDates() {
  return makeEnvironmentProviders([
    { provide: MAT_DATE_LOCALE, useValue: 'pl-PL' },
    { provide: DateAdapter, useClass: PolishDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: formats },
    { provide: MatDatepickerIntl, useClass: PolishDatepickerIntl },
  ]);
}
