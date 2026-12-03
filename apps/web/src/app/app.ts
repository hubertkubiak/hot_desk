import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './core/auth';

@Component({
  selector: 'hd-root',
  imports: [MatButtonModule, RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (auth.user(); as user) {
      <header data-cy="toolbar">
        <a class="brand" routerLink="/desks">Hot Desk</a>
        <nav aria-label="Główna nawigacja">
          <a routerLink="/desks" routerLinkActive="active" data-cy="nav-desks">Biurka</a>
          <a routerLink="/bookings" routerLinkActive="active" data-cy="nav-bookings">
            Moje rezerwacje
          </a>
          @if (auth.isAdmin()) {
            <a routerLink="/admin/desks" routerLinkActive="active" data-cy="nav-admin-desks">
              Zarządzanie biurkami
            </a>
            <a routerLink="/admin/bookings" routerLinkActive="active" data-cy="nav-admin-bookings">
              Wszystkie rezerwacje
            </a>
          }
        </nav>
        <span class="user" data-cy="user-name">{{ user.name }}</span>
        <button matButton data-cy="logout" (click)="logout()">Wyloguj</button>
      </header>
    }
    <router-outlet />
  `,
  styles: `
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 1.25rem;
      padding: 0.75rem 1.25rem;
      background: var(--hd-card);
      border-bottom: 1px solid var(--hd-line);
    }
    .brand {
      color: var(--hd-brand);
      font-weight: 700;
      text-decoration: none;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
      flex: 1;
    }
    nav a {
      padding: 0.375rem 0.75rem;
      border-radius: 8px;
      color: var(--hd-muted);
      font-weight: 500;
      text-decoration: none;
    }
    nav a:hover {
      color: var(--hd-ink);
    }
    nav a.active {
      background: var(--hd-brand-soft);
      color: var(--hd-brand);
    }
    .user {
      color: var(--hd-muted);
      font-size: 0.9375rem;
    }
  `,
})
export class App {
  readonly #router = inject(Router);
  protected readonly auth = inject(Auth);

  protected logout(): void {
    this.auth.clear();
    void this.#router.navigate(['/login']);
  }
}
