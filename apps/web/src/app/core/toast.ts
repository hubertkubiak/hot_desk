import { ChangeDetectionStrategy, Component, inject, Injectable } from '@angular/core';
import { MAT_SNACK_BAR_DATA, MatSnackBar, MatSnackBarRef } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';

interface ToastData {
  kind: 'success' | 'error';
  message: string;
  link?: { label: string; path: string };
}

@Component({
  selector: 'hd-toast',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast" [attr.data-cy]="'toast-' + data.kind">
      <span>{{ data.message }}</span>
      @if (data.link; as link) {
        <a data-cy="toast-link" [routerLink]="link.path" (click)="ref.dismiss()">{{
          link.label
        }}</a>
      }
    </div>
  `,
  styles: `
    .toast {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1rem;
      justify-content: space-between;
    }
    a {
      color: #9fe8cf;
      font-weight: 600;
    }
  `,
})
export class ToastMessage {
  protected readonly data = inject<ToastData>(MAT_SNACK_BAR_DATA);
  protected readonly ref = inject(MatSnackBarRef);
}

@Injectable({ providedIn: 'root' })
export class Toast {
  readonly #snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.#open({ kind: 'success', message });
  }

  error(message: string, link?: ToastData['link']): void {
    this.#open(link ? { kind: 'error', message, link } : { kind: 'error', message });
  }

  #open(data: ToastData): void {
    this.#snackBar.openFromComponent(ToastMessage, {
      data,
      duration: 6000,
      politeness: data.kind === 'error' ? 'assertive' : 'polite',
    });
  }
}
