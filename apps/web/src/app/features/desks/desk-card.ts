import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Desk } from '../../core/models';

@Component({
  selector: 'hd-desk-card',
  imports: [MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="panel" data-cy="desk-card" [class]="status().kind">
      <div class="head">
        <h2 data-cy="desk-code">{{ desk().code }}</h2>
        <span class="status" data-cy="desk-status">{{ status().label }}</span>
      </div>
      <p data-cy="desk-floor">Piętro {{ desk().floor }}</p>
      <ul aria-label="Cechy biurka">
        @if (desk().hasMonitor) {
          <li data-cy="desk-feature-monitor">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 5h18v11H3zM9 20h6M12 16v4" />
            </svg>
            Monitor
          </li>
        }
        @if (desk().nearWindow) {
          <li data-cy="desk-feature-window">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 3h14v18H5zM12 3v18M5 12h14" />
            </svg>
            Przy oknie
          </li>
        }
      </ul>
      @if (desk().isAvailable) {
        <button
          matButton="filled"
          data-cy="desk-book"
          [disabled]="disabled()"
          [attr.aria-label]="'Zarezerwuj biurko ' + desk().code"
          (click)="book.emit(desk())"
        >
          Zarezerwuj
        </button>
      }
    </article>
  `,
  styles: `
    article {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      height: 100%;
      min-height: 12.5rem;
      padding: 1.25rem;
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .status {
      padding: 0.125rem 0.625rem;
      border-radius: 99px;
      font-size: 0.8125rem;
      font-weight: 600;
    }
    .free .status {
      background: var(--hd-brand-soft);
      color: var(--hd-brand);
    }
    .taken .status {
      background: #e9edeb;
      color: var(--hd-muted);
    }
    .mine {
      border-color: var(--hd-brand);
      box-shadow: inset 0 0 0 1px var(--hd-brand);
    }
    .mine .status {
      background: var(--hd-brand);
      color: #fff;
    }
    p {
      margin: 0;
      color: var(--hd-muted);
    }
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1rem;
      margin: 0 0 auto;
      padding: 0;
      list-style: none;
      font-size: 0.875rem;
    }
    li {
      display: flex;
      align-items: center;
      gap: 0.375rem;
    }
    svg {
      width: 1.125rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
  `,
})
export class DeskCard {
  readonly desk = input.required<Desk>();
  readonly disabled = input(false);
  readonly book = output<Desk>();

  protected readonly status = computed(() => {
    const desk = this.desk();
    if (desk.isMine) return { kind: 'mine', label: 'Twoje' };
    return desk.isAvailable ? { kind: 'free', label: 'Wolne' } : { kind: 'taken', label: 'Zajęte' };
  });
}
