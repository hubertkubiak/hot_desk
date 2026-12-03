import { ChangeDetectionStrategy, Component, inject, Injectable } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { map, Observable } from 'rxjs';

export interface ConfirmData {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
}

@Component({
  selector: 'hd-confirm-dialog',
  imports: [MatButtonModule, MatDialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-cy="confirm-dialog">
      <h2 mat-dialog-title>{{ data.title }}</h2>
      <mat-dialog-content data-cy="confirm-message">{{ data.message }}</mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton data-cy="confirm-cancel" [mat-dialog-close]="false">
          {{ data.cancelLabel ?? 'Wróć' }}
        </button>
        <button matButton="filled" data-cy="confirm-accept" [mat-dialog-close]="true">
          {{ data.confirmLabel }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
})
export class ConfirmDialog {
  protected readonly data = inject<ConfirmData>(MAT_DIALOG_DATA);
}

@Injectable({ providedIn: 'root' })
export class Confirm {
  readonly #dialog = inject(MatDialog);

  ask(data: ConfirmData): Observable<boolean> {
    return this.#dialog
      .open<ConfirmDialog, ConfirmData, boolean>(ConfirmDialog, { data, width: '26rem' })
      .afterClosed()
      .pipe(map((accepted) => accepted === true));
  }
}
