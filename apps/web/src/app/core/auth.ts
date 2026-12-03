import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, tap } from 'rxjs';
import { User } from './models';

export const TOKEN_KEY = 'hotdesk.token';

@Injectable({ providedIn: 'root' })
export class Auth {
  readonly #http = inject(HttpClient);
  readonly #user = signal<User | null>(null);

  readonly user = this.#user.asReadonly();
  readonly isAdmin = computed(() => this.#user()?.role === 'admin');

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  login(email: string, password: string) {
    return this.#http
      .post<{ token: string; user: User }>('/api/auth/login', { email, password })
      .pipe(
        tap(({ token, user }) => {
          localStorage.setItem(TOKEN_KEY, token);
          this.#user.set(user);
        }),
      );
  }

  /** Po odświeżeniu strony mamy tylko token, więc użytkownika dociągamy z API. */
  async restore(): Promise<User | null> {
    if (!this.token) return null;
    if (!this.#user()) {
      try {
        this.#user.set(await firstValueFrom(this.#http.get<User>('/api/auth/me')));
      } catch {
        return null;
      }
    }
    return this.#user();
  }

  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.#user.set(null);
  }
}
