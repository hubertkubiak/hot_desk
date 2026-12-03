# Hot Desk — specyfikacja

Aplikacja do rezerwacji biurek w biurze hybrydowym. Projekt portfolio, którego głównym celem jest pokazanie **testów E2E w Cypressie wpiętych w CI**. Aplikacja ma być celowo prosta, ale ma zawierać scenariusze, które są ciekawe do testowania: role, walidację, konflikty, stany błędów.

---

## 1. Cele i zakres

### Cele
1. Działająca aplikacja Angular + API Node, uruchamiana jednym poleceniem (`docker compose up`).
2. Zestaw testów E2E pokrywający krytyczne ścieżki i stany brzegowe.
3. Pipeline GitHub Actions: lint → unit → build → E2E (równolegle) → deploy → smoke na środowisku produkcyjnym + nightly.
4. README, które tłumaczy decyzje testowe.

### Poza zakresem
- Rejestracja użytkowników, reset hasła, OAuth (użytkownicy pochodzą z seeda).
- Rezerwacje godzinowe (tylko całe dni).
- Powiadomienia e-mail.
- i18n (UI po polsku).
- Graficzny plan piętra (wystarczy siatka kart; plan piętra to ewentualny bonus).

---

## 2. Stack

| Warstwa | Technologia |
|---|---|
| Front | Angular (aktualna wersja, standalone components, signals), Angular Material, Reactive Forms |
| API | Node.js + Express + TypeScript, SQLite (`better-sqlite3`), JWT |
| Walidacja API | `zod` |
| Unit | Jest lub Vitest (front i API) |
| E2E | Cypress, `@cypress/grep`, `cypress-axe` |
| Component tests | Cypress Component Testing (Angular) |
| Lint/format | ESLint + Prettier |
| Infra lokalna | Docker Compose |
| CI | GitHub Actions |
| Hosting | Front: Netlify/Vercel, API: Render/Fly.io (darmowe plany) |

### Struktura repo (npm workspaces)

```
hot-desk/
├── apps/
│   ├── web/                 # Angular
│   └── api/                 # Express
├── e2e/
│   ├── cypress.config.ts
│   ├── fixtures/
│   ├── support/
│   │   ├── commands.ts
│   │   └── e2e.ts
│   └── specs/
│       ├── auth/
│       ├── desks/
│       ├── bookings/
│       ├── admin/
│       └── a11y/
├── .github/workflows/
│   ├── ci.yml
│   ├── deploy.yml
│   └── nightly.yml
├── docker-compose.yml
├── docker-compose.ci.yml
└── README.md
```

---

## 3. Model danych

### User
| Pole | Typ | Uwagi |
|---|---|---|
| id | integer | PK |
| email | string | unikalny |
| passwordHash | string | bcrypt |
| name | string | |
| role | `'employee' \| 'admin'` | |

### Desk
| Pole | Typ | Uwagi |
|---|---|---|
| id | integer | PK |
| code | string | unikalny, np. `A-101` |
| floor | integer | 1–3 |
| hasMonitor | boolean | |
| nearWindow | boolean | |
| isActive | boolean | nieaktywne biurka nie są widoczne dla pracowników |

### Booking
| Pole | Typ | Uwagi |
|---|---|---|
| id | integer | PK |
| deskId | integer | FK |
| userId | integer | FK |
| date | string | `YYYY-MM-DD` |
| status | `'active' \| 'cancelled'` | |
| createdAt | string | ISO |

Ograniczenia w bazie (unikalny indeks częściowy, tylko dla `status = 'active'`):
- `(deskId, date)`: jedno biurko na dzień,
- `(userId, date)`: jedna rezerwacja użytkownika na dzień.

### Seed
- 2 użytkowników: `anna@hotdesk.test` (employee), `admin@hotdesk.test` (admin), hasło `Test1234!`. To dane testowe, jawne w repo.
- 24 biurka: 3 piętra po 8, różne kombinacje `hasMonitor`/`nearWindow`, jedno nieaktywne.
- Kilka rezerwacji innych użytkowników, żeby były zajęte biurka.

---

## 4. Reguły biznesowe

| ID | Reguła |
|---|---|
| BR-1 | Rezerwować można od **dziś** do **dziś + 14 dni** włącznie. |
| BR-2 | Tylko dni robocze (pon–pt). Weekendy są niedostępne w kalendarzu i odrzucane przez API. |
| BR-3 | Jedno biurko może mieć jedną aktywną rezerwację na dzień. |
| BR-4 | Użytkownik może mieć jedną aktywną rezerwację na dzień. |
| BR-5 | Anulować można tylko własną rezerwację, której data ≥ dziś. Admin może anulować każdą. |
| BR-6 | Dezaktywacja biurka anuluje wszystkie jego przyszłe rezerwacje. Admin widzi przed tym potwierdzenie z liczbą rezerwacji do anulowania. |
| BR-7 | Pracownik nie widzi nieaktywnych biurek ani panelu admina (guard na froncie i 403 z API). |

**„Dziś” jest sterowalne.** API bierze aktualną datę z serwisu `Clock`. W trybie testowym da się ją nadpisać przez `/test/reset` (patrz niżej). Front bierze „dziś” z API (`GET /api/meta` → `{ today }`), dzięki czemu testy dat są deterministyczne niezależnie od dnia uruchomienia.

---

## 5. API

Wszystkie endpointy poza `/auth/login`, `/meta` i `/test/*` wymagają `Authorization: Bearer <jwt>`.

| Metoda | Ścieżka | Rola | Opis |
|---|---|---|---|
| POST | `/api/auth/login` | — | `{ email, password }` → `{ token, user }`; 401 przy złych danych |
| GET | `/api/auth/me` | any | bieżący użytkownik |
| GET | `/api/meta` | — | `{ today, maxDate }` |
| GET | `/api/desks?date=&floor=&monitor=&window=&page=&pageSize=` | any | lista biurek z polem `isAvailable` dla podanej daty; paginacja `{ items, total, page, pageSize }` |
| POST | `/api/bookings` | any | `{ deskId, date }` → 201; 400 walidacja (BR-1, BR-2); 409 `DESK_TAKEN` (BR-3) lub `USER_HAS_BOOKING` (BR-4) |
| GET | `/api/bookings/mine` | any | rezerwacje bieżącego użytkownika (aktywne, przyszłe + 30 dni wstecz) |
| DELETE | `/api/bookings/:id` | any | anulowanie; 403 gdy cudza (dla employee); 400 gdy w przeszłości |
| GET | `/api/admin/desks` | admin | wszystkie biurka z liczbą przyszłych rezerwacji |
| POST | `/api/admin/desks` | admin | dodanie biurka; 409 przy zduplikowanym `code` |
| PATCH | `/api/admin/desks/:id` | admin | zmiana pól, w tym `isActive` (BR-6) |
| GET | `/api/admin/bookings?date=` | admin | wszystkie rezerwacje na dzień |

### Format błędu
```json
{ "code": "DESK_TAKEN", "message": "Biurko jest już zarezerwowane na ten dzień." }
```

### Endpointy testowe
Rejestrowane **tylko** gdy `NODE_ENV=test`. W innym trybie zwracają 404 (to też jest test).

| Metoda | Ścieżka | Opis |
|---|---|---|
| POST | `/test/reset` | `{ now?: 'YYYY-MM-DD' }`: czyści bazę, wgrywa seed, ustawia zegar |
| POST | `/test/seed` | `{ bookings?: [...], desks?: [...] }`: dogrywa dane pod konkretny scenariusz |

---

## 6. Front: ekrany

Każdy element interaktywny i każdy element sprawdzany w testach ma atrybut `data-cy`.

### 6.1 Logowanie `/login`
- Formularz: e-mail, hasło, przycisk „Zaloguj”.
- Walidacja: wymagane pola, format e-mail; przycisk nieaktywny przy błędach.
- 401 → komunikat „Nieprawidłowy e-mail lub hasło”.
- Po zalogowaniu redirect na `/desks` lub na `returnUrl`.

### 6.2 Biurka `/desks`
- Wybór daty (datepicker z wyłączonymi weekendami i datami spoza BR-1). Domyślnie dziś lub najbliższy dzień roboczy.
- Filtry: piętro (select), monitor (checkbox), przy oknie (checkbox). Stan filtrów w query params (odświeżenie zachowuje filtry).
- Siatka kart: kod, piętro, ikony cech, status „Wolne” / „Zajęte”.
- Paginacja po 8.
- Klik „Zarezerwuj” → dialog potwierdzenia → POST.
  - 201 → toast sukcesu, karta zmienia się na „Twoje”.
  - 409 `DESK_TAKEN` → toast błędu, odświeżenie listy.
  - 409 `USER_HAS_BOOKING` → toast z linkiem do „Moich rezerwacji”.
- Stany: ładowanie (skeleton), pusta lista („Brak biurek dla wybranych filtrów” + „Wyczyść filtry”), błąd serwera (komunikat + „Spróbuj ponownie”).

### 6.3 Moje rezerwacje `/bookings`
- Dwie sekcje: „Nadchodzące” i „Minione”.
- Przy nadchodzących przycisk „Anuluj” → dialog → DELETE → element znika, toast.
- Pusty stan z linkiem do `/desks`.

### 6.4 Admin: biurka `/admin/desks`
- Tabela wszystkich biurek: kod, piętro, cechy, aktywne, liczba przyszłych rezerwacji.
- „Dodaj biurko”: formularz (kod w formacie `[A-Z]-\d{3}`, piętro, cechy). Obsługa 409 na zduplikowanym kodzie jako błąd przy polu.
- Przełącznik aktywności. Jeśli są przyszłe rezerwacje, pojawia się dialog: „Dezaktywacja anuluje N rezerwacji. Kontynuować?”.

### 6.5 Admin: rezerwacje `/admin/bookings`
- Wybór daty, tabela rezerwacji, możliwość anulowania.

### 6.6 Wspólne
- Toolbar: nazwa użytkownika, linki zależne od roli, „Wyloguj”.
- Guardy: `authGuard` (redirect na `/login?returnUrl=...`), `adminGuard` (redirect na `/desks` + toast „Brak uprawnień”).
- Interceptor: dokłada token; przy 401 wylogowuje i przekierowuje na login.
- Token w `localStorage`.

---

## 7. Strategia testów

### Piramida
| Poziom | Narzędzie | Co |
|---|---|---|
| Unit (API) | Jest/Vitest | reguły BR-1…BR-6 w serwisach, walidacja dat, Clock |
| Unit (web) | Jest/Vitest | czyste funkcje, np. wyliczanie dni roboczych |
| Component | Cypress CT | datepicker z ograniczeniami, karta biurka w różnych stanach |
| E2E | Cypress | ścieżki użytkownika na prawdziwym API + stany błędów przez `cy.intercept` |

### Zasady E2E (do opisania w README)
1. **Selektory:** wyłącznie `[data-cy=...]`, przez helper `cy.getByCy('...')`.
2. **Izolacja:** `beforeEach` → `cy.resetDb({ now: '2026-03-02' })`. Każdy test startuje z tego samego stanu, kolejność testów nie ma znaczenia.
3. **Stały czas:** zegar API ustawiany przez `/test/reset`. Nie używamy realnej daty.
4. **Logowanie:** `cy.login(role)` = request do API + `cy.session()`. Interfejs logowania testowany tylko w `specs/auth`.
5. **Czekanie:** `cy.intercept` + `cy.wait('@alias')`. Zakaz `cy.wait(<liczba>)` (reguła ESLint `cypress/no-unnecessary-waiting`).
6. **Prawdziwe API vs stub:** ścieżki szczęśliwe i reguły biznesowe idą na prawdziwym API. Stany trudne do wywołania (500, timeout, pusta lista) są stubowane.
7. **Tagi:** `@smoke` dla max ~5 testów krytycznych; reszta bez tagu = regresja.
8. **Retries:** `runMode: 2`, `openMode: 0`. Każdy test, który przeszedł dopiero przy powtórce, trafia do issue z etykietą `flaky`.

### Custom commands
```ts
cy.getByCy(selector)
cy.resetDb({ now?: string })
cy.seed({ bookings?, desks? })
cy.login(role: 'employee' | 'admin')
cy.bookDeskViaApi(deskCode: string, date: string)
cy.checkA11y()   // z cypress-axe, z wyłączeniem znanych reguł opisanych w README
```

### Scenariusze E2E

**auth/**
- `@smoke` poprawne logowanie → redirect na `/desks`
- błędne hasło → komunikat
- walidacja formularza (puste pola, zły e-mail)
- wejście na chronioną stronę bez logowania → `/login?returnUrl=` → po zalogowaniu powrót na właściwą stronę
- wylogowanie czyści sesję
- wygasły token (stub 401) → redirect na login

**desks/**
- `@smoke` lista biurek dla dzisiejszej daty
- filtry: piętro, monitor, okno, kombinacja; zachowanie po odświeżeniu (query params)
- paginacja
- datepicker: weekend i data > dziś+14 są niedostępne
- pusty stan + „Wyczyść filtry”
- błąd 500 (stub) → komunikat + „Spróbuj ponownie” działa
- nieaktywne biurko niewidoczne dla pracownika

**bookings/**
- `@smoke` rezerwacja wolnego biurka → widoczna w „Moich rezerwacjach”
- konflikt `DESK_TAKEN`: biurko zajęte przez innego użytkownika (`cy.bookDeskViaApi` jako inny user między załadowaniem listy a kliknięciem)
- `USER_HAS_BOOKING`: druga rezerwacja tego samego dnia
- `@smoke` anulowanie rezerwacji
- minione rezerwacje nie mają przycisku „Anuluj”
- API odrzuca datę spoza zakresu, nawet gdy UI zostanie ominięte (test przez `cy.request`)

**admin/**
- `@smoke` pracownik nie ma dostępu do `/admin/*` (UI + 403 z API przez `cy.request`)
- dodanie biurka; duplikat kodu → błąd przy polu
- dezaktywacja biurka z rezerwacjami → dialog z poprawną liczbą → rezerwacje anulowane (widoczne u pracownika)
- anulowanie cudzej rezerwacji przez admina

**a11y/**
- brak naruszeń axe (poziom `serious`/`critical`) na: login, desks, bookings, admin/desks

### Wymagania niefunkcjonalne testów
- Pełna regresja E2E < 5 min w CI (z równoległością).
- Zero `cy.wait(<ms>)`, zero selektorów CSS/klas w specach.
- Każdy spec da się uruchomić osobno (`--spec`).

---

## 8. CI/CD

### `ci.yml`: każdy PR i push do `main`

```
lint ──┐
       ├─► build ──► e2e (matrix: 3 shardy) ──► report
unit ──┘
```

| Job | Kroki |
|---|---|
| `lint` | `npm ci`, ESLint (w tym plugin `cypress`), Prettier check, `tsc --noEmit` |
| `unit` | testy unit API i web + coverage jako artefakt |
| `component` | Cypress Component Testing |
| `build` | build web i api, upload artefaktów buildu (E2E używa gotowego buildu, nie buduje ponownie) |
| `e2e` | `docker compose -f docker-compose.ci.yml up -d` (api z `NODE_ENV=test` + statyczny front), `wait-on`, `cypress-io/github-action` z podziałem specy na 3 shardy (`strategy.matrix`) |
| `report` | scala raporty JUnit/mochawesome z shardów, wrzuca podsumowanie do `$GITHUB_STEP_SUMMARY` |

Dodatkowo:
- Screenshoty i wideo jako artefakty **tylko przy porażce** (`if: failure()`), retencja 7 dni.
- Cache `~/.npm` i binarki Cypressa.
- `concurrency`: nowy push do PR anuluje poprzedni run.
- Branch protection na `main`: wymagane `lint`, `unit`, `component`, `e2e`.

### `deploy.yml`: po merge do `main`
1. Deploy API i frontu.
2. Job `smoke`: `cypress run --env grepTags=@smoke` z `baseUrl` produkcji. Konto testowe z sekretów GitHub. Testy smoke nie używają `/test/*` (tam ich nie ma) i nie zostawiają śmieci (anulują swoje rezerwacje).
3. Porażka smoke = czerwony status deployu (opcjonalnie: rollback).

### `nightly.yml`
- `schedule: cron` raz dziennie + `workflow_dispatch`.
- Pełna regresja na 2 przeglądarkach (matrix: `chrome`, `firefox`).
- Przy porażce automatycznie zakłada issue (np. `actions/github-script`).

---

## 9. README: wymagana zawartość
- Badge'e: CI, nightly, deploy.
- Link do działającej wersji + dane logowania testowego.
- `docker compose up` i `npm run e2e:open`: jak uruchomić lokalnie.
- Diagram pipeline'u (Mermaid).
- Sekcja **„Decyzje testowe”**: punkty z rozdziału 7 z uzasadnieniem.
- Link do **PR-a z celowo wprowadzonym bugiem**, który E2E złapało (czerwony check + artefakty), oraz do PR-a z poprawką.
- Znane ograniczenia.

---

## 10. Kamienie milowe

| # | Zakres | Definicja ukończenia |
|---|---|---|
| M1 | Repo, workspaces, API z modelem, seedem, auth, `/test/reset`, Docker Compose | `docker compose up` działa, unit testy reguł przechodzą |
| M2 | Front: login, biurka, moje rezerwacje | ścieżka „zaloguj → zarezerwuj → anuluj” działa ręcznie |
| M3 | Cypress: konfiguracja, commands, specy `auth`, `desks`, `bookings` | testy zielone lokalnie |
| M4 | CI: `ci.yml` z shardami, artefaktami, raportem; branch protection | PR z zielonym checkiem |
| M5 | Panel admina + specy `admin`, `a11y`, component tests | pełny zestaw zielony w CI |
| M6 | Deploy + smoke, nightly, README, PR z celowym bugiem | wszystko z rozdziału 9 gotowe |

---

## 11. Bonusy (jeśli zostanie czas)
- Graficzny plan piętra (SVG) z klikalnymi biurkami.
- Visual regression (np. `cypress-image-diff`) na 2–3 ekranach.
- Preview deploy dla każdego PR i E2E na preview zamiast na Docker Compose.
- Testy kontraktu API (np. schematy zod współdzielone przez front i API).
