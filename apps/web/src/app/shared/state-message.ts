import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Pusty stan lub błąd. Przycisk albo link trafia do środka przez projekcję. */
@Component({
  selector: 'hd-state-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="panel state" [attr.role]="error() ? 'alert' : null">
      <p>{{ message() }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    .state {
      display: grid;
      justify-items: center;
      gap: 1rem;
      padding: 3rem 1.5rem;
      text-align: center;
    }
    p {
      margin: 0;
      font-weight: 500;
    }
  `,
})
export class StateMessage {
  readonly message = input.required<string>();
  readonly error = input(false);
}
